import { ImageChannelData } from '../types/astronomy';
import { autoAlignStars } from './star-aligner';

/** Ham sayim (ADU) birimine geri donus */
export function toRaw(c: ImageChannelData): Float32Array {
  const out = new Float32Array(c.data.length);
  const span = c.rawMax - c.rawMin || 1;
  for (let i = 0; i < out.length; i++) out[i] = c.data[i] * span + c.rawMin;
  return out;
}

function assertSameSize(frames: ImageChannelData[]) {
  const { width, height } = frames[0];
  const bad = frames.find((f) => f.width !== width || f.height !== height);
  if (bad) throw new Error(`Boyut uyuşmuyor: ${bad.name} (${bad.width}×${bad.height}, beklenen ${width}×${height})`);
}

function median(values: number[]): number {
  values.sort((a, b) => a - b);
  const m = values.length >> 1;
  return values.length % 2 ? values[m] : (values[m - 1] + values[m]) / 2;
}

/** Piksel bazinda medyan ana kare (dark / flat / bias) */
export function masterFrame(frames: ImageChannelData[]): Float32Array | null {
  if (!frames.length) return null;
  assertSameSize(frames);
  const raws = frames.map(toRaw);
  const out = new Float32Array(raws[0].length);
  const column = new Array<number>(raws.length);
  for (let i = 0; i < out.length; i++) {
    for (let k = 0; k < raws.length; k++) column[k] = raws[k][i];
    out[i] = median(column);
  }
  return out;
}

export interface CalibrationMasters {
  bias?: Float32Array | null;
  dark?: Float32Array | null;
  darkExptime?: number;
  flat?: Float32Array | null;
}

/**
 * (isik - dark) / flat
 * Bias varsa dark pozlama suresine gore olceklenir.
 * Flat'ten bias (yoksa dark) cikarilip ortalamasi 1 yapilir.
 */
export function calibrate(raw: Float32Array, exptime: number, m: CalibrationMasters): Float32Array {
  for (const f of [m.bias, m.dark, m.flat]) {
    if (f && f.length !== raw.length) throw new Error('Kalibrasyon karesinin boyutu ışık karesiyle aynı olmalı.');
  }
  const out = new Float32Array(raw.length);
  const k = m.bias && m.dark && m.darkExptime && exptime ? exptime / m.darkExptime : 1;

  let flatNorm: Float32Array | null = null;
  if (m.flat) {
    const base = m.bias ?? m.dark ?? null;
    flatNorm = new Float32Array(raw.length);
    let sum = 0;
    for (let i = 0; i < raw.length; i++) {
      flatNorm[i] = m.flat[i] - (base ? base[i] : 0);
      sum += flatNorm[i];
    }
    const mean = sum / raw.length;
    if (!(mean > 0)) throw new Error('Flat karesi geçersiz (ortalaması sıfır veya negatif).');
    for (let i = 0; i < raw.length; i++) flatNorm[i] /= mean;
  }

  for (let i = 0; i < raw.length; i++) {
    let dark = 0;
    if (m.dark) dark = m.bias ? m.bias[i] + (m.dark[i] - m.bias[i]) * k : m.dark[i];
    else if (m.bias) dark = m.bias[i];
    const v = raw[i] - dark;
    out[i] = flatNorm ? v / Math.max(0.1, flatNorm[i]) : v;
  }
  return out;
}

function skyLevel(data: Float32Array): number {
  const step = Math.max(1, Math.floor(data.length / 5000));
  const s: number[] = [];
  for (let i = 0; i < data.length; i += step) if (Number.isFinite(data[i])) s.push(data[i]);
  return s.length ? median(s) : 0;
}

/** Bilineer ornekleme; kare disi NaN */
function shiftFrame(src: Float32Array, w: number, h: number, dx: number, dy: number): Float32Array {
  const out = new Float32Array(src.length).fill(NaN);
  for (let y = 0; y < h; y++) {
    const sy = y - dy;
    if (sy < 0 || sy > h - 1) continue;
    const y0 = Math.floor(sy), y1 = Math.min(h - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = x - dx;
      if (sx < 0 || sx > w - 1) continue;
      const x0 = Math.floor(sx), x1 = Math.min(w - 1, x0 + 1), fx = sx - x0;
      out[y * w + x] =
        (src[y0 * w + x0] * (1 - fx) + src[y0 * w + x1] * fx) * (1 - fy) +
        (src[y1 * w + x0] * (1 - fx) + src[y1 * w + x1] * fx) * fy;
    }
  }
  return out;
}

/**
 * Medyan/MAD tabanli kirpma sonrasi ortalama.
 * 3'ten az karede kirpma yapilmaz.
 */
export function sigmaClipMean(values: number[], sigma = 2.5): number {
  const n = values.length;
  if (!n) return NaN;
  if (n < 3) return values.reduce((a, b) => a + b, 0) / n;
  const med = median(values.slice());
  const mad = median(values.map((v) => Math.abs(v - med))) * 1.4826;
  const limit = sigma * mad;
  let sum = 0, count = 0;
  for (const v of values) {
    if (Math.abs(v - med) <= limit) { sum += v; count++; }
  }
  return count ? sum / count : med;
}

export interface StackResult {
  channel: ImageChannelData;
  used: number;
  rejected: string[];
}

/**
 * Ayni filtreden kareleri kalibre eder, yildizlara gore oteleyip birlestirir.
 * Yalnizca oteleme duzeltilir (donme / olcek farki duzeltilmez).
 */
export function stackFrames(lights: ImageChannelData[], masters: CalibrationMasters = {}): StackResult {
  if (!lights.length) throw new Error('Birleştirilecek ışık karesi yok.');
  assertSameSize(lights);
  const ref = lights[0];
  const { width: w, height: h } = ref;
  const aligned: Float32Array[] = [];
  const rejected: string[] = [];
  let refSky = 0;

  lights.forEach((light, n) => {
    let cal = calibrate(toRaw(light), light.fitsHeader?.exptime || 0, masters);
    let shift = { dx: 0, dy: 0 };
    if (n > 0) {
      const res = autoAlignStars(ref, light);
      if (res.matchedStars < 3) { rejected.push(light.name); return; }
      shift = res;
    }
    const sky = skyLevel(cal);
    if (n === 0) refSky = sky;
    else cal = cal.map((v) => v - sky + refSky); // gokyuzu seviyesini esitle
    aligned.push(n === 0 ? cal : shiftFrame(cal, w, h, shift.dx, shift.dy));
  });

  const stacked = new Float32Array(w * h);
  const column: number[] = [];
  for (let i = 0; i < stacked.length; i++) {
    column.length = 0;
    for (const frame of aligned) if (Number.isFinite(frame[i])) column.push(frame[i]);
    stacked[i] = sigmaClipMean(column);
  }

  // Tum filtrelerde ayni ADU araligi kullanilir; kucuk pay, gokyuzunun 0'a kirpilmasini onler
  let lo = Infinity;
  for (const v of stacked) if (v < lo) lo = v;
  const range = ref.rawMax - ref.rawMin || 1;
  lo -= range * 0.002;
  const data = new Float32Array(stacked.length);
  for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(1, (stacked[i] - lo) / range));

  return {
    used: aligned.length,
    rejected,
    channel: {
      ...ref,
      id: `stack_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      data,
      rawMin: lo,
      rawMax: lo + range,
      previewUrl: undefined,
      fitsHeader: ref.fitsHeader && {
        ...ref.fitsHeader,
        exptime: (ref.fitsHeader.exptime || 0) * aligned.length,
      },
    },
  };
}
