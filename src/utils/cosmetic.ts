import { ImageChannelData } from '../types/astronomy';

const cache = new WeakMap<Float32Array, ImageChannelData>();

/**
 * Sicak piksel / kisa yatay sensor kusuru temizligi.
 * Yildizlar dikeyde de yayilir; kusurlar yalnizca tek satirdadir.
 */
export function removeSensorDefects(c: ImageChannelData): ImageChannelData {
  const hit = cache.get(c.data);
  if (hit) return hit;
  const { width: w, height: h, data } = c;

  const diffs: number[] = [];
  const step = Math.max(1, Math.floor(data.length / 20000));
  for (let i = 0; i + w < data.length; i += step) diffs.push(Math.abs(data[i + w] - data[i]));
  diffs.sort((a, b) => a - b);
  const noise = Math.max((diffs[diffs.length >> 1] || 0) * 1.05, 1 / 4095);

  const out = new Float32Array(data);
  const around: number[] = [];
  for (let y = 2; y < h - 2; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // iki satir yukari/asagi: yerel zemin
      around.length = 0;
      for (let dx = -1; dx <= 1; dx++) {
        const xx = Math.min(w - 1, Math.max(0, x + dx));
        around.push(data[(y - 2) * w + xx], data[(y + 2) * w + xx]);
      }
      around.sort((a, b) => a - b);
      const floor = (around[2] + around[3]) / 2;
      const excess = data[i] - floor;
      if (excess < 8 * noise) continue;
      const vertical = Math.max(data[i - w], data[i + w]) - floor;
      if (vertical < 0.25 * excess) out[i] = (data[i - w] + data[i + w]) / 2;
    }
  }

  const cleaned = { ...c, id: `${c.id}_clean`, data: out };
  cache.set(c.data, cleaned);
  return cleaned;
}
