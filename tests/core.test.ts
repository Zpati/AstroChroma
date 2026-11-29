import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFITS, detectFilter } from '../src/utils/fits-parser';
import { autoAlignStars } from '../src/utils/star-aligner';
import { assignNarrowband } from '../src/utils/channel-assign';
import { calibrate, sigmaClipMean, stackFrames } from '../src/utils/calibration-stack';
import { removeSensorDefects } from '../src/utils/cosmetic';
import { buildFaintMap, sampleFaint } from '../src/utils/faint-signal';
import { encodeFITS32, encodeTIFF16 } from '../src/utils/export-linear';

const W = 200, H = 150;
const STARS = [[40, 50], [90, 30], [150, 70], [60, 110], [120, 100], [100, 75], [165, 40], [75, 65]];

function frame(dx: number, dy: number, id: string): any {
  const data = new Float32Array(W * H).fill(0.05);
  STARS.forEach(([sx, sy], n) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d2 = (x - sx - dx) ** 2 + (y - sy - dy) ** 2;
        if (d2 < 36) data[y * W + x] += (0.8 - n * 0.06) * Math.exp(-d2 / 4);
      }
  });
  return { id, name: id, filter: 'Red', width: W, height: H, data, rawMin: 0, rawMax: 4095, fitsHeader: { exptime: 60 } };
}

test('dosya adındaki saat filtreyi değiştirmez', () => {
  assert.equal(detectFilter('Blue', 'X261128095000.FITS'), 'Blue');
  assert.equal(detectFilter('Green', 'X261128096560.FITS'), 'Green');
  assert.equal(detectFilter('', 'm42_r.fits'), 'Red');
});

test('SHO ve HOO kanal dağıtımı', () => {
  const c = (n: string): any => ({ id: n, name: `${n}.fits`, fitsHeader: {} });
  const sho = assignNarrowband([c('m16_sii'), c('m16_ha'), c('m16_oiii')])!;
  assert.deepEqual([sho.r.name, sho.g.name, sho.b.name], ['m16_sii.fits', 'm16_ha.fits', 'm16_oiii.fits']);
  assert.equal(assignNarrowband([c('x_ha'), c('x_oiii')])!.palette, 'narrowband_hoo');
});

test('hizalayıcı büyük kaymada düzeltme yönünü verir', () => {
  const res = autoAlignStars(frame(0, 0, 'a'), frame(4, 25, 'b'));
  assert.ok(Math.abs(res.dx + 4) < 0.3 && Math.abs(res.dy + 25) < 0.3, JSON.stringify(res));
});

test('dark, bias ve flat kalibrasyonu', () => {
  const out = calibrate(new Float32Array([170, 230]), 120, {
    bias: new Float32Array([10, 10]),
    dark: new Float32Array([40, 40]),
    darkExptime: 60,
    flat: new Float32Array([60, 160]),
  });
  assert.ok(Math.abs(out[0] - 200) < 1e-3 && Math.abs(out[1] - 160 / 1.5) < 1e-3, String(out));
});

test('sigma kırpma aykırı değeri atar', () => {
  assert.ok(Math.abs(sigmaClipMean([10, 11, 9, 10, 500]) - 10) < 0.01);
});

test('birleştirme kaymış kareleri üst üste getirir', () => {
  const res = stackFrames([frame(0, 0, 'a'), frame(3, -12, 'b'), frame(-6, 18, 'c')]);
  assert.equal(res.used, 3);
  const raw = (x: number, y: number) => res.channel.data[y * W + x] * 4095 + res.channel.rawMin;
  assert.ok(Math.abs(raw(40, 50) / 4095 - 0.85) < 0.03, String(raw(40, 50) / 4095));
});

test('sensör kusuru silinir, yıldız korunur', () => {
  const f = frame(0, 0, 'k');
  f.data[20 * W + 20] = 0.9;
  f.data[20 * W + 21] = 0.7;
  const out = removeSensorDefects(f).data;
  assert.ok(out[20 * W + 20] < 0.1 && out[20 * W + 21] < 0.1);
  assert.ok(Math.abs(out[50 * W + 40] - f.data[50 * W + 40]) < 1e-6);
});

test('sönük gaz haritası yayılı sinyali korur, yıldızı eler', () => {
  const lin = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 100; x < W; x++) lin[y * W + x] = 0.02;
  for (let y = 40; y < 43; y++) for (let x = 40; x < 43; x++) lin[y * W + x] = 1;
  const map = buildFaintMap(lin, W, H, new Uint8Array(W * H));
  assert.ok(sampleFaint(map, 0.75, 0.5) > 0.015);
  assert.ok(sampleFaint(map, 41 / W, 41 / H) < 0.005);
});

test('FITS RGB küp yazılıp geri okunur', () => {
  const planes = [0, 1, 2].map((p) => Float32Array.from({ length: 6 }, (_, i) => (p * 6 + i) / 17));
  const bytes = encodeFITS32(planes, 3, 2);
  assert.equal(bytes.length % 2880, 0);
  planes.forEach((plane, p) => {
    const back = parseFITS(bytes.buffer as ArrayBuffer, 'k.fits', p);
    plane.forEach((v, i) => assert.ok(Math.abs(back.data[i] - v) < 1e-5));
  });
});

test('16 bit TIFF boyutu ve başlığı', () => {
  const t = encodeTIFF16([new Float32Array([0, 1]), new Float32Array([0, 1]), new Float32Array([0, 1])], 2, 1);
  assert.deepEqual([t[0], t[1], t[2]], [0x49, 0x49, 42]);
  assert.deepEqual(Array.from(t.slice(-6)), [255, 255, 255, 255, 255, 255]);
});
