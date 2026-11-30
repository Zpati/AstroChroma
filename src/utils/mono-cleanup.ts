/**
 * Tek kanal FITS icin ek temizlik.
 */
const BLOCK = 10;

const median = (a: number[]) => {
  a.sort((x, y) => x - y);
  return a.length ? a[a.length >> 1] : 0;
};

/**
 * Kare kenarina yaslanan, sonuk ve genis parlamalari (yansima, isik sizmasi) gokyuzu modeline ekler.
 * En parlak yapi (hedef nesne) hicbir zaman cikarilmaz. Yalnizca kucuk nesneler
 * (galaksi, kume, gezegenimsi) icin cagrilmalidir; genis bulutsularda gercek gazi silebilir.
 * Eklenen parlama sayisini dondurur.
 */
export function removeEdgeGlow(data: Float32Array, model: Float32Array, width: number, height: number): number {
  const w = Math.floor(width / BLOCK);
  const h = Math.floor(height / BLOCK);
  const raw = new Float32Array(w * h);
  const cell: number[] = [];
  for (let by = 0; by < h; by++) {
    for (let bx = 0; bx < w; bx++) {
      cell.length = 0;
      for (let y = by * BLOCK; y < (by + 1) * BLOCK; y++) {
        for (let x = bx * BLOCK; x < (bx + 1) * BLOCK; x++) {
          const i = y * width + x;
          if (data[i] > 0.001) cell.push(data[i] - model[i]);
        }
      }
      raw[by * w + bx] = median(cell);
    }
  }

  const smooth = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      cell.length = 0;
      for (let yy = Math.max(0, y - 2); yy <= Math.min(h - 1, y + 2); yy++) {
        for (let xx = Math.max(0, x - 2); xx <= Math.min(w - 1, x + 2); xx++) cell.push(raw[yy * w + xx]);
      }
      smooth[y * w + x] = median(cell);
    }
  }

  const all = Array.from(smooth);
  const mid = median(all.slice());
  const sigma = Math.max(1e-7, 1.4826 * median(all.map((v) => Math.abs(v - mid))));
  // En parlak yapinin sonuk kuyrugu ile parlama birlesmesin
  const top = all.reduce((m, v) => Math.max(m, v), mid) - mid;
  const threshold = mid + Math.max(1.5 * sigma, 0.05 * top);

  const label = new Int32Array(w * h);
  const parts: { cells: number[]; peak: number; edge: boolean }[] = [];
  for (let start = 0; start < w * h; start++) {
    if (label[start] || smooth[start] <= threshold) continue;
    const part = { cells: [] as number[], peak: 0, edge: false };
    const stack = [start];
    label[start] = parts.length + 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      part.cells.push(i);
      part.peak = Math.max(part.peak, smooth[i] - mid);
      // kenar bandi: bozuk kenar bloklari yuzunden 2 blok pay birakilir
      if (x <= 2 || y <= 2 || x >= w - 3 || y >= h - 3) part.edge = true;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n >= 0 && n < w * h && !label[n] && smooth[n] > threshold) {
          label[n] = parts.length + 1;
          stack.push(n);
        }
      }
    }
    parts.push(part);
  }

  const brightest = Math.max(0, ...parts.map((p) => p.peak));
  const glows = parts.filter((p) => p.edge && p.peak < 0.35 * brightest);
  if (!glows.length) return 0;

  // Parlama ve cevresi (3 blok) icin duzeltme haritasi
  const add = new Float32Array(w * h);
  for (const glow of glows) {
    for (const i of glow.cells) {
      const x = i % w;
      const y = (i - x) / w;
      for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) {
        for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) {
          const j = yy * w + xx;
          const other = label[j] && !glows.includes(parts[label[j] - 1]);
          if (!other) add[j] = Math.max(0, smooth[j] - mid);
        }
      }
    }
  }

  for (let y = 0; y < height; y++) {
    const fy = Math.max(0, Math.min(h - 1, (y + 0.5) / BLOCK - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.max(0, Math.min(w - 1, (x + 0.5) / BLOCK - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      model[y * width + x] +=
        (add[y0 * w + x0] * (1 - tx) + add[y0 * w + x1] * tx) * (1 - ty) +
        (add[y1 * w + x0] * (1 - tx) + add[y1 * w + x1] * tx) * ty;
    }
  }
  return glows.length;
}

/**
 * Gokyuzu cikarilmis veride yalnizca sonuk bolgeleri yumusatir (3x3 Gauss, iki gecis).
 * Yildizlar ve parlak yapi oldugu gibi kalir.
 */
export function denoiseFaint(data: Float32Array, model: Float32Array, width: number, height: number, sigma: number): Float32Array {
  const signal = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) signal[i] = data[i] - model[i];
  let blur = signal;
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(data.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.min(height - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.min(width - 1, Math.max(0, x + dx));
            sum += blur[yy * width + xx] * (2 - Math.abs(dx)) * (2 - Math.abs(dy));
          }
        }
        next[y * width + x] = sum / 16;
      }
    }
    blur = next;
  }
  const out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const t = Math.min(1, Math.max(0, (signal[i] / sigma - 3) / 7));
    const keep = t * t * (3 - 2 * t);
    out[i] = Math.max(0, blur[i] + (signal[i] - blur[i]) * keep);
  }
  return out;
}
