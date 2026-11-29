import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { autoAlignStars } from '../src/utils/star-aligner';
import { parseFITS } from '../src/utils/fits-parser';
import { processAstronomicalImage } from '../src/utils/astro-processing';
import { AstroFilter, ColorSettings, ImageChannelData, ObjectCategory } from '../src/types/astronomy';

function rng(seed: number) {
  let s = seed >>> 0;
  const uni = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(uni() + 1e-12)) * Math.cos(2 * Math.PI * uni());
  return { uni, gauss };
}

const channel = (id: string, w: number, h: number, data: Float32Array, filter: AstroFilter = 'Red'): ImageChannelData => ({
  id,
  name: `${id}.fits`,
  filter,
  width: w,
  height: h,
  data,
  rawMin: 0,
  rawMax: 4095,
});

function addStar(data: Float32Array, w: number, h: number, sx: number, sy: number, peak: number) {
  for (let y = Math.max(0, Math.floor(sy - 6)); y <= Math.min(h - 1, sy + 6); y++)
    for (let x = Math.max(0, Math.floor(sx - 6)); x <= Math.min(w - 1, sx + 6); x++)
      data[y * w + x] += peak * Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / 4);
}

// Stars at p in the reference land at R(angle)(p - c) + c - d in the target, the pipeline's sampling convention
function alignPair(n: number, angle: number, dx: number, dy: number, hotPixels: number) {
  const W = 320, H = 240, cx = W / 2, cy = H / 2;
  const r = rng(7);
  const stars = Array.from({ length: n }, () => [12 + r.uni() * (W - 24), 12 + r.uni() * (H - 24), 0.2 + r.uni() * 0.7]);
  const hot = Array.from({ length: hotPixels }, () => Math.floor(r.uni() * W * H));
  const rad = (angle * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  const make = (id: string, moved: boolean) => {
    const data = new Float32Array(W * H);
    for (let i = 0; i < data.length; i++) data[i] = 0.05 + 0.004 * r.gauss();
    for (const [px, py, peak] of stars) {
      const qx = moved ? (px - cx) * cos - (py - cy) * sin + cx - dx : px;
      const qy = moved ? (px - cx) * sin + (py - cy) * cos + cy - dy : py;
      addStar(data, W, H, qx, qy, peak);
    }
    for (const i of hot) data[i] = 1;
    return channel(id, W, H, data);
  };
  return [make('ref', false), make('target', true)];
}

test('hizalayıcı dönmeyi ve kaymayı birlikte bulur', () => {
  const [ref, target] = alignPair(40, 1.2, 6.5, -3.2, 0);
  const res = autoAlignStars(ref, target);
  assert.ok(Math.abs(res.angle - 1.2) < 0.05, JSON.stringify(res));
  assert.ok(Math.abs(res.dx - 6.5) < 0.3 && Math.abs(res.dy + 3.2) < 0.3, JSON.stringify(res));
  assert.ok(res.matchedStars >= 20, JSON.stringify(res));
});

test('çok az yıldızda ve sıcak piksellerde de hizalar', () => {
  const [ref, target] = alignPair(2, 0, -12, 30, 200);
  const res = autoAlignStars(ref, target);
  assert.ok(Math.abs(res.dx + 12) < 0.5 && Math.abs(res.dy - 30) < 0.5, JSON.stringify(res));
});

const SETTINGS: ColorSettings = {
  preset: 'nebula_emission',
  paletteMode: 'natural_rgb',
  rGain: 1,
  gGain: 1,
  bGain: 1,
  rBgOffset: 0,
  gBgOffset: 0,
  bBgOffset: 0,
  autoSkyNeutralize: true,
  abeEnabled: false,
  abeStrength: 0.95,
  zscaleEnabled: true,
  zscaleContrast: 0.28,
  midtoneBalance: 0.38,
  stretchAlgorithm: 'arcsinh',
  blackPoint: 0,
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
  faintBoost: 0.55,
  monoCoreTint: 0,
  monoOuterTint: 0,
  forceSingleMono: false,
  deconvIterations: 0,
  deconvPsfSigma: 1.25,
  noiseGateSigma: 2.3,
  hotPixelFilter: true,
  detailBoost: 0.38,
  unsharpAmount: 0.2,
  noiseSmooth: 0.42,
  medianDenoise: false,
  upscaleFactor: 1,
  recoverDetail: 0.45,
  edgeDenoise: 0.45,
  deartifactStrength: 0.35,
};

const W = 240, H = 180;
const STARS = [[30, 30, 0.6], [200, 40, 0.5], [60, 150, 0.7], [180, 140, 0.55], [120, 25, 0.4], [215, 95, 0.45]];

// Flat sky + white stars + an optional diffuse blob; `scale` mimics a filter that collects fewer photons at the same read noise
function skyFrame(id: string, seed: number, scale: number, blob: number, filter: AstroFilter) {
  const r = rng(seed);
  const data = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d2 = (x - 120) ** 2 + (y - 90) ** 2;
      data[y * W + x] = 0.1 + 0.003 * r.gauss() + scale * blob * Math.exp(-d2 / (2 * 22 * 22));
    }
  for (const [sx, sy, peak] of STARS) addStar(data, W, H, sx, sy, peak * scale);
  return channel(id, W, H, data, filter);
}

function regionStats(rgba: Uint8ClampedArray, inside: (x: number, y: number) => boolean) {
  const rb: number[] = [], spread: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      const i = (y * W + x) * 4, r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      rb.push(r - b);
      spread.push(Math.max(r, g, b) - Math.min(r, g, b));
    }
  const med = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
  return { rb: med(rb), spread: med(spread) };
}

const zero = { dx: 0, dy: 0, angle: 0 };
const isSky = (x: number, y: number) => (x - 120) ** 2 + (y - 90) ** 2 > 85 ** 2 && x > 12 && y > 12 && x < W - 12 && y < H - 12;
const isCore = (x: number, y: number) => (x - 120) ** 2 + (y - 90) ** 2 < 12 ** 2;

test('güçlü mavi kazancında gökyüzü nötr kalır, gerçek sönük sinyal renklenir', () => {
  const res = processAstronomicalImage(
    skyFrame('r', 1, 1, 0.012, 'Red'),
    skyFrame('g', 2, 1, 0, 'Green'),
    skyFrame('b', 3, 0.33, 0, 'Blue'),
    null,
    zero,
    zero,
    SETTINGS
  );
  const sky = regionStats(res.rgba, isSky);
  const core = regionStats(res.rgba, isCore);
  assert.ok(Math.abs(sky.rb) <= 3, `gökyüzü R-B ${sky.rb}`);
  assert.ok(core.rb >= sky.rb + 8, `bulut R-B ${core.rb}, gökyüzü ${sky.rb}`);
});

function monoRender(profile: ObjectCategory) {
  const mono = skyFrame('l', 4, 1, 0.03, 'Luminance');
  return processAstronomicalImage(mono, mono, mono, null, zero, zero, {
    ...SETTINGS,
    forceSingleMono: true,
    faintBoost: 0.3,
    monoProfile: profile,
  });
}

test('siyah-beyaz renklendirmede boş gökyüzü gri kalır', () => {
  const res = monoRender('galaxy');
  const sky = regionStats(res.rgba, isSky);
  const core = regionStats(res.rgba, isCore);
  assert.ok(sky.spread <= 2, `gökyüzü renk farkı ${sky.spread}`);
  assert.ok(core.spread >= 6, `nesne renk farkı ${core.spread}`);
});

test('nesne türü siyah-beyaz renk tonunu değiştirir', () => {
  const ring = (x: number, y: number) => {
    const d = Math.hypot(x - 120, y - 90);
    return d > 25 && d < 40;
  };
  const galaxy = regionStats(monoRender('galaxy').rgba, ring);
  const nebula = regionStats(monoRender('nebula').rgba, ring);
  assert.ok(nebula.rb > galaxy.rb + 6, `bulutsu R-B ${nebula.rb}, galaksi R-B ${galaxy.rb}`);
});

test('siyah-beyaz FITS gradyanı silinir, çekirdek sıcak, yıldızlar beyaz kalır', () => {
  const r = rng(9);
  const data = new Float32Array(W * H);
  // Gradyan galaksiden guclu: soldan saga 0.02, galaksi tepe 0.012
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d2 = ((x - 120) / 1.8) ** 2 + (y - 90) ** 2;
      data[y * W + x] = 0.15 + 0.02 * (x / W) + 0.001 * r.gauss() + 0.012 * Math.exp(-d2 / (2 * 14 * 14));
    }
  for (const [sx, sy, peak] of STARS) addStar(data, W, H, sx, sy, peak * 0.1);
  const mono = channel('grad', W, H, data, 'Luminance');
  const res = processAstronomicalImage(mono, mono, mono, null, zero, zero, {
    ...SETTINGS,
    abeEnabled: true,
    forceSingleMono: true,
    faintBoost: 0.3,
    blackPoint: 0,
    monoProfile: 'galaxy',
  });
  const lum = (inside: (x: number, y: number) => boolean) => {
    const v: number[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (inside(x, y)) v.push(res.rgba[(y * W + x) * 4 + 1]);
    return v.sort((a, b) => a - b)[v.length >> 1];
  };
  const left = lum((x, y) => isSky(x, y) && x < 50);
  const right = lum((x, y) => isSky(x, y) && x > W - 50);
  assert.ok(left <= 12 && right <= 12, `gökyüzü sol ${left}, sağ ${right}`);
  const core = regionStats(res.rgba, isCore);
  const disk = regionStats(res.rgba, (x, y) => Math.abs(y - 90) < 4 && Math.abs(x - 120) > 30 && Math.abs(x - 120) < 40);
  assert.ok(core.rb >= 10, `çekirdek R-B ${core.rb}`);
  assert.ok(disk.rb < core.rb - 10, `disk R-B ${disk.rb}, çekirdek ${core.rb}`);
  const star = regionStats(res.rgba, (x, y) => STARS.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 3));
  assert.ok(star.spread <= 4, `yıldız renk farkı ${star.spread}`);
});

// Gercek kareler depoda yok; ASTROCHROMA_FITS_DIR icinde Red/Green/Blue FITS varsa calisir
const fitsDir = process.env.ASTROCHROMA_FITS_DIR;
test('gerçek R/G/B kareleri yıldızlarla hizalanır', { skip: !fitsDir && 'ASTROCHROMA_FITS_DIR yok' }, () => {
  const frames = fs
    .readdirSync(fitsDir!, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.fits?$/i.test(f))
    .map((f) => {
      const buf = fs.readFileSync(path.join(fitsDir!, f));
      return parseFITS(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), path.basename(f));
    });
  const pick = (filter: string) => frames.find((c) => c.filter === filter);
  const [r, g, b] = [pick('Red'), pick('Green'), pick('Blue')];
  assert.ok(r && g && b, 'Red, Green ve Blue kareleri bulunamadı');
  for (const t of [g, b]) {
    const res = autoAlignStars(r, t);
    assert.ok(res.matchedStars >= 6 && Math.abs(res.angle) < 0.5, JSON.stringify(res));
  }
});
