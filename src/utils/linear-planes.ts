import { ChannelAlignment, ImageChannelData } from '../types/astronomy';

function shifted(c: ImageChannelData, a: ChannelAlignment): Float32Array {
  const { width: w, height: h, data } = c;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(h - 1, Math.max(0, y - a.dy));
    const y0 = Math.floor(sy), y1 = Math.min(h - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - a.dx));
      const x0 = Math.floor(sx), x1 = Math.min(w - 1, x0 + 1), fx = sx - x0;
      out[y * w + x] =
        (data[y0 * w + x0] * (1 - fx) + data[y0 * w + x1] * fx) * (1 - fy) +
        (data[y1 * w + x0] * (1 - fx) + data[y1 * w + x1] * fx) * fy;
    }
  }
  return out;
}

/** Disa aktarilacak hizalanmis dogrusal kanallar (otelemeyle; renk ayari uygulanmaz) */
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
