import { ChannelAlignment, ImageChannelData } from '../types/astronomy';

function shifted(c: ImageChannelData, a: ChannelAlignment): Float32Array {
  const { width: w, height: h, data } = c;
  const out = new Float32Array(w * h);
  const rad = ((a.angle || 0) * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const cx = w * 0.5, cy = h * 0.5;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x - cx, py = y - cy;
      const sx = Math.min(w - 1, Math.max(0, px * cos - py * sin + cx - a.dx));
      const sy = Math.min(h - 1, Math.max(0, px * sin + py * cos + cy - a.dy));
      const y0 = Math.floor(sy), y1 = Math.min(h - 1, y0 + 1), fy = sy - y0;
      const x0 = Math.floor(sx), x1 = Math.min(w - 1, x0 + 1), fx = sx - x0;
      out[y * w + x] =
        (data[y0 * w + x0] * (1 - fx) + data[y0 * w + x1] * fx) * (1 - fy) +
        (data[y1 * w + x0] * (1 - fx) + data[y1 * w + x1] * fx) * fy;
    }
  }
  return out;
}

/** Disa aktarilacak hizalanmis dogrusal kanallar (oteleme + donme; renk ayari uygulanmaz) */
export function linearPlanes(
  r: ImageChannelData,
  g: ImageChannelData | null | undefined,
  b: ImageChannelData | null | undefined,
  gAlign: ChannelAlignment,
  bAlign: ChannelAlignment
): Float32Array[] {
  if (!g || !b) return [r.data];
  return [r.data, shifted(g, gAlign), shifted(b, bAlign)];
}
