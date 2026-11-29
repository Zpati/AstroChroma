import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFITS } from '../src/utils/fits-parser';
import { binLargeFrame } from '../src/utils/image-loader';
import { effectiveUpscale, processAstronomicalImage } from '../src/utils/astro-processing';
import { ColorSettings, ImageChannelData } from '../src/types/astronomy';

const kv = (k: string, v: string) => `${k.padEnd(8)}= ${v}`;

function hdu(cards: string[], pixels: number[] = [], bitpix = 16): Uint8Array {
  const hdr = [...cards, 'END'].map((c) => c.padEnd(80)).join('');
  const hlen = Math.ceil(hdr.length / 2880) * 2880;
  const bpp = Math.abs(bitpix) / 8;
  const dlen = Math.ceil((pixels.length * bpp) / 2880) * 2880;
  const out = new Uint8Array(hlen + dlen).fill(32, 0, hlen);
  for (let i = 0; i < hdr.length; i++) out[i] = hdr.charCodeAt(i);
  const dv = new DataView(out.buffer);
  pixels.forEach((p, i) =>
    bitpix === -32 ? dv.setFloat32(hlen + i * 4, p, false) : dv.setInt16(hlen + i * 2, p, false)
  );
  return out;
}

function fitsFile(...parts: Uint8Array[]): ArrayBuffer {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out.buffer;
}

const image2D = (bitpix: number, w: number, h: number, extra: string[] = []) => [
  kv('SIMPLE', 'T'),
  kv('BITPIX', String(bitpix)),
  kv('NAXIS', '2'),
  kv('NAXIS1', String(w)),
  kv('NAXIS2', String(h)),
  ...extra,
];

test('tırnak içindeki eğik çizgi başlık değerini kesmez', () => {
  const ch = parseFITS(
    fitsFile(hdu(image2D(16, 2, 1, [kv('OBJECT', "'M42/Orion' / hedef"), kv('OBSERVER', "'O''Neil'")]), [1, 2])),
    'a.fits'
  );
  assert.equal(ch.fitsHeader?.object, 'M42/Orion');
  assert.equal(ch.fitsHeader?.observer, "O'Neil");
});

test('float NaN pikseli siyah noktaya çekilir', () => {
  const ch = parseFITS(fitsFile(hdu(image2D(-32, 3, 1), [0, NaN, 1], -32)), 'b.fits');
  assert.deepEqual(Array.from(ch.data), [0, 0, 1]);
});

test('BLANK pikseli ölçeği bozmaz', () => {
  const ch = parseFITS(fitsFile(hdu(image2D(16, 3, 1, [kv('BLANK', '-32768')]), [0, -32768, 100])), 'c.fits');
  assert.equal(ch.rawMin, 0);
  assert.equal(ch.rawMax, 100);
  assert.deepEqual(Array.from(ch.data), [0, 0, 1]);
});

test('görüntü IMAGE uzantısında olunca da okunur', () => {
  const primary = hdu([kv('SIMPLE', 'T'), kv('BITPIX', '8'), kv('NAXIS', '0'), kv('EXTEND', 'T'), kv('OBJECT', "'M8'")]);
  const ext = hdu(
    [kv('XTENSION', "'IMAGE   '"), kv('BITPIX', '16'), kv('NAXIS', '2'), kv('NAXIS1', '2'), kv('NAXIS2', '1'), kv('PCOUNT', '0'), kv('GCOUNT', '1')],
    [10, 20]
  );
  const ch = parseFITS(fitsFile(primary, ext), 'd.fits');
  assert.equal(ch.width, 2);
  assert.equal(ch.height, 1);
  assert.deepEqual(Array.from(ch.data), [0, 1]);
  assert.equal(ch.fitsHeader?.object, 'M8');
});

test('sıkıştırılmış FITS anlaşılır hata verir', () => {
  const primary = hdu([kv('SIMPLE', 'T'), kv('BITPIX', '8'), kv('NAXIS', '0'), kv('EXTEND', 'T')]);
  const table = hdu([
    kv('XTENSION', "'BINTABLE'"),
    kv('BITPIX', '8'),
    kv('NAXIS', '2'),
    kv('NAXIS1', '8'),
    kv('NAXIS2', '0'),
    kv('PCOUNT', '0'),
    kv('GCOUNT', '1'),
    kv('ZIMAGE', 'T'),
  ]);
  assert.throws(() => parseFITS(fitsFile(primary, table), 'e.fits.fz'), /funpack/);
});

test('büyük kare 2x2 ortalama ile küçültülür', () => {
  const ch: ImageChannelData = {
    id: 'big',
    name: 'big.fits',
    filter: 'Red',
    width: 4,
    height: 2,
    data: Float32Array.from([0, 1, 2, 3, 1, 0, 3, 2]),
    rawMin: 0,
    rawMax: 1,
    fitsHeader: { rawCards: [] },
  };
  const out = binLargeFrame(ch, 4);
  assert.equal(out.width, 2);
  assert.equal(out.height, 1);
  assert.deepEqual(Array.from(out.data), [0.5, 2.5]);
  assert.match(out.fitsHeader?.rawCards?.at(-1)?.comment ?? '', /4x2 -> 2x1/);
  assert.equal(binLargeFrame(ch, 100), ch);
});

test('büyütme oranı bellek sınırında düşürülür', () => {
  assert.equal(effectiveUpscale(700, 512, 4), 4);
  assert.equal(effectiveUpscale(2000, 2000, 4), 2);
  assert.equal(effectiveUpscale(4000, 4000, 4), 1);
  assert.equal(effectiveUpscale(700, 512, 1), 1);
});

const SETTINGS: ColorSettings = {
  preset: 'nebula_emission',
  paletteMode: 'natural_rgb',
  rGain: 1.08,
  gGain: 1.0,
  bGain: 1.02,
  rBgOffset: 0,
  gBgOffset: 0,
  bBgOffset: 0,
  autoSkyNeutralize: true,
  abeEnabled: true,
  abeStrength: 0.95,
  zscaleEnabled: true,
  zscaleContrast: 0.28,
  midtoneBalance: 0.38,
  stretchAlgorithm: 'arcsinh',
  blackPoint: 0.02,
  whitePoint: 0.92,
  gamma: 1.05,
  arcsinhQ: 12,
  linearFitBalance: true,
  saturation: 1.35,
  temperature: 0,
  tint: 0,
  scnrStrength: 0.55,
  starColorPreserve: 0.7,
  hdrDustContrast: 0.52,
  monoCoreTint: 0,
  monoOuterTint: 0,
  forceSingleMono: false,
  deconvIterations: 4,
  deconvPsfSigma: 1.25,
  noiseGateSigma: 2.3,
  hotPixelFilter: true,
  detailBoost: 0.38,
  unsharpAmount: 0.2,
  noiseSmooth: 0.42,
  medianDenoise: false,
  upscaleFactor: 2,
  recoverDetail: 0.45,
  edgeDenoise: 0.45,
  deartifactStrength: 0.35,
};

function starField(id: string, gain: number): ImageChannelData {
  const W = 96, H = 64;
  const data = new Float32Array(W * H);
  for (let i = 0; i < data.length; i++) data[i] = 0.05 + ((i * 7919) % 13) / 1000;
  for (const [sx, sy] of [[20, 20], [60, 15], [45, 40], [80, 50]]) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d2 = (x - sx) ** 2 + (y - sy) ** 2;
        if (d2 < 30) data[y * W + x] += 0.8 * gain * Math.exp(-d2 / 3);
      }
  }
  return { id, name: `${id}.fits`, filter: 'Red', width: W, height: H, data, rawMin: 0, rawMax: 4095 };
}

test('işlem hattı doğru boyutta, boş olmayan görüntü üretir', () => {
  const zero = { dx: 0, dy: 0, angle: 0 };
  const res = processAstronomicalImage(
    starField('r', 1),
    starField('g', 0.9),
    starField('b', 0.8),
    null,
    zero,
    zero,
    SETTINGS
  );
  assert.equal(res.width, 192);
  assert.equal(res.height, 128);
  assert.equal(res.rgba.length, 192 * 128 * 4);
  let maxByte = 0;
  for (let i = 0; i < res.rgba.length; i += 4) maxByte = Math.max(maxByte, res.rgba[i], res.rgba[i + 1], res.rgba[i + 2]);
  assert.ok(maxByte > 100, `en parlak piksel ${maxByte}`);
  assert.ok(Number.isFinite(res.snrEstimate));
});
