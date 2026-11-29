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

export interface SkySurface {
  model: Float32Array;
  /** Robust per-pixel noise of the data around the model */
  sigma: number;
}

const SKY_BLOCK = 10;
const SKY_DEGREE = 4;

function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
    if (Math.abs(m[p][i]) < 1e-12) return null;
    [m[i], m[p]] = [m[p], m[i]];
    for (let k = i + 1; k < n; k++) {
      const f = m[k][i] / m[i][i];
      for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = m[i][n];
    for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j];
    x[i] = s / m[i][i];
  }
  return x;
}

/**
 * Gokyuzu yuzeyi: 10x10 blok medyanlarina sigma kirpmali 4. derece polinom.
 * Galaksi gibi kareden kucuk nesneler kirpmayla disarida kalir, gradyan ve kaide tamamen cikar.
 */
export function fitSkySurface(data: Float32Array, width: number, height: number, margin: number): SkySurface | null {
  const bw = Math.floor(width / SKY_BLOCK);
  const bh = Math.floor(height / SKY_BLOCK);
  const px: number[] = [];
  const py: number[] = [];
  const pv: number[] = [];
  const cell: number[] = [];
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      cell.length = 0;
      for (let y = by * SKY_BLOCK; y < (by + 1) * SKY_BLOCK; y++) {
        if (y < margin || y >= height - margin) continue;
        for (let x = bx * SKY_BLOCK; x < (bx + 1) * SKY_BLOCK; x++) {
          const v = data[y * width + x];
          if (x >= margin && x < width - margin && v > 0.001) cell.push(v);
        }
      }
      if (cell.length < (SKY_BLOCK * SKY_BLOCK) / 2) continue;
      cell.sort((a, b) => a - b);
      px.push((((bx + 0.5) * SKY_BLOCK) / width) * 2 - 1);
      py.push((((by + 0.5) * SKY_BLOCK) / height) * 2 - 1);
      pv.push(cell[cell.length >> 1]);
    }
  }

  const terms: [number, number][] = [];
  for (let d = 0; d <= SKY_DEGREE; d++) for (let i = 0; i <= d; i++) terms.push([d - i, i]);
  const nt = terms.length;
  if (pv.length < nt * 4) return null;
  const basis = (x: number, y: number, out: number[]) => {
    for (let t = 0; t < nt; t++) out[t] = x ** terms[t][0] * y ** terms[t][1];
  };

  const f = new Array(nt).fill(0);
  const keep = new Uint8Array(pv.length).fill(1);
  const res = new Float32Array(pv.length);
  let coef: number[] | null = null;
  for (let iter = 0; iter < 8; iter++) {
    const a = Array.from({ length: nt }, () => new Array(nt).fill(0));
    const b = new Array(nt).fill(0);
    for (let i = 0; i < pv.length; i++) {
      if (!keep[i]) continue;
      basis(px[i], py[i], f);
      for (let r = 0; r < nt; r++) {
        b[r] += f[r] * pv[i];
        for (let c = 0; c < nt; c++) a[r][c] += f[r] * f[c];
      }
    }
    const next = solveLinear(a, b);
    if (!next) break;
    coef = next;
    const dev: number[] = [];
    for (let i = 0; i < pv.length; i++) {
      basis(px[i], py[i], f);
      let m = 0;
      for (let t = 0; t < nt; t++) m += f[t] * coef[t];
      res[i] = pv[i] - m;
      if (keep[i]) dev.push(Math.abs(res[i]));
    }
    dev.sort((x, y) => x - y);
    const sig = Math.max(1e-7, 1.4826 * dev[dev.length >> 1]);
    // Nesneler yalnizca gokyuzunun ustunde kalir; kirpma asimetrik
    for (let i = 0; i < pv.length; i++) keep[i] = res[i] < 2.5 * sig && res[i] > -4 * sig ? 1 : 0;
  }
  if (!coef) return null;

  const model = new Float32Array(width * height);
  const rowTerms = new Float32Array(width * nt);
  for (let x = 0; x < width; x++) {
    const u = ((x + 0.5) / width) * 2 - 1;
    for (let t = 0; t < nt; t++) rowTerms[x * nt + t] = u ** terms[t][0] * coef[t];
  }
  const yPow = new Float32Array(nt);
  const resid: number[] = [];
  for (let y = 0; y < height; y++) {
    const v = ((y + 0.5) / height) * 2 - 1;
    for (let t = 0; t < nt; t++) yPow[t] = v ** terms[t][1];
    for (let x = 0; x < width; x++) {
      let m = 0;
      for (let t = 0; t < nt; t++) m += rowTerms[x * nt + t] * yPow[t];
      const i = y * width + x;
      model[i] = m;
      if ((x + y) % 3 === 0 && data[i] > 0.001) resid.push(data[i] - m);
    }
  }
  resid.sort((x, y) => x - y);
  const mid = resid[resid.length >> 1] ?? 0;
  const dev = resid.map((r) => Math.abs(r - mid)).sort((x, y) => x - y);
  return { model, sigma: Math.max(1e-6, 1.4826 * (dev[dev.length >> 1] ?? 0)) };
}
