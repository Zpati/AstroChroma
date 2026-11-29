/**
 * Sonuk, genis yayili sinyal (bulutsu gazi) haritasi.
 * Olculen kanal verisi 4x4 medyanla kucultulup yumusatilir; yildizlar buyuk olcude elenir.
 * Renk uydurulmaz, yalnizca zayif sinyal parlatilir.
 */
export interface FaintMap {
  data: Float32Array;
  width: number;
  height: number;
  noise: number;
  /** Sky level and spread of the map, estimated from its lower tail */
  sky: number;
  sigma: number;
}

const CELL = 4;

export function buildFaintMap(lin: Float32Array, width: number, height: number, mask: Uint8Array): FaintMap {
  const w = Math.max(1, Math.floor(width / CELL));
  const h = Math.max(1, Math.floor(height / CELL));
  let map = new Float32Array(w * h);
  const valid = new Uint8Array(w * h);
  const cell: number[] = [];
  const diffs: number[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      cell.length = 0;
      for (let dy = 0; dy < CELL; dy++) {
        for (let dx = 0; dx < CELL; dx++) {
          const i = Math.min(height - 1, y * CELL + dy) * width + Math.min(width - 1, x * CELL + dx);
          if (!mask[i]) cell.push(lin[i]);
        }
      }
      if (!cell.length) continue;
      cell.sort((a, b) => a - b);
      const m = cell.length >> 1;
      map[y * w + x] = cell.length % 2 ? cell[m] : (cell[m - 1] + cell[m]) / 2;
      valid[y * w + x] = 1;
    }
  }

  // Yildizlari ele: kucuk haritada 7x7 medyan (parlak yildiz cevresinde kare hale olusmasin)
  {
    const next = new Float32Array(w * h);
    const win: number[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        win.length = 0;
        for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) {
          for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) {
            if (valid[yy * w + xx]) win.push(map[yy * w + xx]);
          }
        }
        win.sort((a, b) => a - b);
        next[y * w + x] = win.length ? win[win.length >> 1] : 0;
      }
    }
    map = next;
  }

  // Gecerli hucrelerle iki gecisli 5x5 kutu yumusatma
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, n = 0;
        for (let yy = Math.max(0, y - 2); yy <= Math.min(h - 1, y + 2); yy++) {
          for (let xx = Math.max(0, x - 2); xx <= Math.min(w - 1, x + 2); xx++) {
            if (valid[yy * w + xx]) { sum += map[yy * w + xx]; n++; }
          }
        }
        next[y * w + x] = n ? sum / n : 0;
      }
    }
    map = next;
  }

  const values: number[] = [];
  for (let i = 0; i < map.length; i++) {
    if (!valid[i]) continue;
    values.push(map[i]);
    if (i % w && valid[i - 1]) diffs.push(Math.abs(map[i] - map[i - 1]));
  }
  values.sort((a, b) => a - b);
  diffs.sort((a, b) => a - b);
  const pct = (p: number) => (values.length ? values[Math.floor(values.length * p)] : 0);
  const floor = pct(0.05);
  for (let i = 0; i < map.length; i++) map[i] = valid[i] ? Math.max(0, map[i] - floor) : 0;

  // Gaussian lower tail: p20 = sky - 0.84 sigma, p2 = sky - 2.05 sigma. Holds while signal covers < ~60% of the frame
  const sigma = Math.max(0, (pct(0.2) - pct(0.02)) / 1.21);
  const sky = Math.max(0, pct(0.2) + 0.84 * sigma - floor);
  return { data: map, width: w, height: h, noise: diffs.length ? diffs[diffs.length >> 1] : 0, sky, sigma };
}

/** Tam cozunurluk koordinatinda (0..1 oranlari) bilineer ornek */
export function sampleFaint(map: FaintMap, u: number, v: number): number {
  const x = Math.max(0, Math.min(map.width - 1, u * map.width - 0.5));
  const y = Math.max(0, Math.min(map.height - 1, v * map.height - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(map.width - 1, x0 + 1), y1 = Math.min(map.height - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  const d = map.data, w = map.width;
  return (
    (d[y0 * w + x0] * (1 - fx) + d[y0 * w + x1] * fx) * (1 - fy) +
    (d[y1 * w + x0] * (1 - fx) + d[y1 * w + x1] * fx) * fy
  );
}

/**
 * Yildiz beyaz dengesi: yesil kanalda parlak (doymamis) piksellerde G/R ve G/B medyani.
 * Yeterli yildiz yoksa null.
 */
export function starColorGains(r: Float32Array, g: Float32Array, b: Float32Array): [number, number] | null {
  const sample: number[] = [];
  for (let i = 0; i < g.length; i += 7) if (g[i] > 0) sample.push(g[i]);
  if (sample.length < 100) return null;
  sample.sort((x, y) => x - y);
  const threshold = Math.max(0.02, sample[Math.floor(sample.length * 0.99)]);
  const gr: number[] = [];
  const gb: number[] = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] > threshold && g[i] < 0.7 && r[i] > 0.005 && r[i] < 0.85 && b[i] > 0.003 && b[i] < 0.85) {
      gr.push(g[i] / r[i]);
      gb.push(g[i] / b[i]);
    }
  }
  if (gr.length < 40) return null;
  gr.sort((x, y) => x - y);
  gb.sort((x, y) => x - y);
  return [gr[gr.length >> 1], gb[gb.length >> 1]];
}

export function faintScale(maps: FaintMap[], gains: number[]): number {
  const n = maps[0].data.length;
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let c = 0; c < maps.length; c++) s = Math.max(s, maps[c].data[i] * gains[c]);
    lum[i] = s;
  }
  lum.sort();
  const noise = Math.max(...maps.map((m, c) => m.noise * gains[c]));
  return Math.max(lum[Math.floor(n * 0.995)], noise * 6, 1e-6);
}
