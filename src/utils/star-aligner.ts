import { ImageChannelData } from '../types/astronomy';

interface StarCentroid {
  x: number;
  y: number;
  flux: number;
}

export interface StarAlignment {
  dx: number;
  dy: number;
  /** Degrees, rotation about the frame center (same convention as processAstronomicalImage) */
  angle: number;
  matchedStars: number;
}

const NO_ALIGNMENT: StarAlignment = { dx: 0, dy: 0, angle: 0, matchedStars: 0 };

/** 3x3 median: removes single hot pixels and cosmic hits before star detection. */
function median3x3(data: Float32Array, width: number, height: number): Float32Array {
  const out = Float32Array.from(data);
  const w = new Float32Array(9);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const row = (y + dy) * width + x;
        w[k++] = data[row - 1];
        w[k++] = data[row];
        w[k++] = data[row + 1];
      }
      w.sort();
      out[y * width + x] = w[4];
    }
  }
  return out;
}

/**
 * Estimates sky floor and robust sigma from sampled pixels.
 */
function estimateSkyStats(data: Float32Array): { median: number; sigma: number } {
  const step = Math.max(1, Math.floor(data.length / 6000));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.002) samples.push(data[i]);
  }
  if (samples.length < 20) return { median: 0.02, sigma: 0.01 };
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length * 0.5)];
  const p16 = samples[Math.floor(samples.length * 0.16)];
  const sigma = Math.max(0.0006, median - p16);
  return { median, sigma };
}

/**
 * Detects genuine multi-pixel star centroids on a hot-pixel-free copy of the frame.
 */
function findStarCentroids(
  raw: Float32Array,
  width: number,
  height: number,
  maxStars = 80
): StarCentroid[] {
  const data = median3x3(raw, width, height);
  const { median, sigma } = estimateSkyStats(data);
  const threshold = median + Math.max(0.004, 5 * sigma);

  const rawCandidates: StarCentroid[] = [];

  for (let y = 6; y < height - 6; y++) {
    const rowOffset = y * width;
    for (let x = 6; x < width - 6; x++) {
      const idx = rowOffset + x;
      const val = data[idx];
      if (val <= threshold) continue;

      if (
        val < data[idx - 1] ||
        val < data[idx + 1] ||
        val < data[idx - width] ||
        val < data[idx + width] ||
        val < data[idx - width - 1] ||
        val < data[idx - width + 1] ||
        val < data[idx + width - 1] ||
        val < data[idx + width + 1]
      ) {
        continue;
      }

      // Real optical stars span >1px: cardinal neighbors must rise above the sky floor
      const excess = val - median;
      const nFloor = median + Math.min(0.18 * excess, 0.25);
      let supportCount = 0;
      if (data[idx - 1] > nFloor) supportCount++;
      if (data[idx + 1] > nFloor) supportCount++;
      if (data[idx - width] > nFloor) supportCount++;
      if (data[idx + width] > nFloor) supportCount++;
      if (supportCount < 3) continue;

      let m00 = 0;
      let m10 = 0;
      let m01 = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const p = Math.max(0, data[(y + dy) * width + (x + dx)] - median);
          m00 += p;
          m10 += p * (x + dx);
          m01 += p * (y + dy);
        }
      }

      if (m00 > 0) rawCandidates.push({ x: m10 / m00, y: m01 / m00, flux: m00 });
    }
  }

  // Brightest first, >= 6px spacing
  rawCandidates.sort((a, b) => b.flux - a.flux);
  const filtered: StarCentroid[] = [];
  for (const c of rawCandidates) {
    if (filtered.every((kept) => Math.hypot(kept.x - c.x, kept.y - c.y) >= 6)) {
      filtered.push(c);
      if (filtered.length >= maxStars) break;
    }
  }

  return filtered;
}

/** Most common star-to-star offset (target - ref), or null without 3 agreeing stars. */
function voteTranslation(
  refStars: StarCentroid[],
  tgtStars: StarCentroid[],
  searchRadius: number
): { dx: number; dy: number; votes: number } | null {
  const ref = refStars.slice(0, 40);
  const tgt = tgtStars.slice(0, 40);
  const votes: Array<{ dx: number; dy: number }> = [];
  for (const r of ref) {
    for (const t of tgt) {
      const dx = t.x - r.x;
      const dy = t.y - r.y;
      if (Math.abs(dx) <= searchRadius && Math.abs(dy) <= searchRadius) votes.push({ dx, dy });
    }
  }
  let best: Array<{ dx: number; dy: number }> = [];
  for (const c of votes) {
    const cluster = votes.filter((v) => Math.hypot(v.dx - c.dx, v.dy - c.dy) <= 2);
    if (cluster.length > best.length) best = cluster;
  }
  if (best.length < 3) return null;
  const dx = best.reduce((s, v) => s + v.dx, 0) / best.length;
  const dy = best.reduce((s, v) => s + v.dy, 0) / best.length;
  return { dx, dy, votes: best.length };
}

/** Hot-pixel-free, background-subtracted star map at half resolution (only the brightest pixels kept). */
function starMap(raw: Float32Array, width: number, height: number): { data: Float32Array; w: number; h: number } {
  const med = median3x3(raw, width, height);
  const w = Math.floor(width / 2);
  const h = Math.floor(height / 2);
  const small = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * y * width + 2 * x;
      small[y * w + x] = (med[i] + med[i + 1] + med[i + width] + med[i + width + 1]) * 0.25;
    }
  }
  // Local background: box mean over 15x15 via an integral image
  const R = 7;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += small[y * w + x];
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
      const sum =
        integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] - integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0];
      out[y * w + x] = Math.max(0, small[y * w + x] - sum / ((y1 - y0) * (x1 - x0)));
    }
  }
  const sorted = Float32Array.from(out).sort();
  const cut = sorted[Math.floor(sorted.length * 0.99)];
  if (!(cut > 0)) return { data: new Float32Array(w * h), w, h };
  for (let i = 0; i < out.length; i++) out[i] = out[i] > cut ? Math.min(out[i], cut * 6) - cut : 0;
  return { data: out, w, h };
}

/**
 * Fallback when too few stars agree: cross-correlates the star maps of both frames.
 * Returns the target - ref offset in full-resolution pixels, or null if no clear peak.
 */
function crossCorrelate(
  ref: ImageChannelData,
  tgt: ImageChannelData,
  searchRadius: number
): { dx: number; dy: number } | null {
  const a = starMap(ref.data, ref.width, ref.height);
  const b = starMap(tgt.data, tgt.width, tgt.height);
  const { w, h } = a;
  const points: number[] = [];
  for (let i = 0; i < a.data.length; i++) if (a.data[i] > 0) points.push(i);
  if (points.length < 10) return null;

  const R = Math.max(2, Math.round(searchRadius / 2));
  let best = -1;
  let second = -1;
  let bestDx = 0;
  let bestDy = 0;
  const scores = new Float64Array((2 * R + 1) * (2 * R + 1));
  for (let oy = -R; oy <= R; oy++) {
    for (let ox = -R; ox <= R; ox++) {
      let s = 0;
      for (const i of points) {
        const x = (i % w) + ox;
        const y = ((i / w) | 0) + oy;
        if (x >= 0 && y >= 0 && x < w && y < h) s += a.data[i] * b.data[y * w + x];
      }
      scores[(oy + R) * (2 * R + 1) + ox + R] = s;
      if (s > best) {
        best = s;
        bestDx = ox;
        bestDy = oy;
      }
    }
  }
  // Peak must stand out from offsets at least 3 cells away
  for (let oy = -R; oy <= R; oy++) {
    for (let ox = -R; ox <= R; ox++) {
      if (Math.max(Math.abs(ox - bestDx), Math.abs(oy - bestDy)) < 3) continue;
      second = Math.max(second, scores[(oy + R) * (2 * R + 1) + ox + R]);
    }
  }
  if (best <= 0 || second > best * 0.6) return null;
  return { dx: bestDx * 2, dy: bestDy * 2 };
}

type Transform = { dx: number; dy: number; angle: number };

/** Where a reference-frame point lands in the target frame under a pipeline alignment. */
function mapToTarget(t: Transform, cx: number, cy: number, x: number, y: number): [number, number] {
  const a = (t.angle * Math.PI) / 180;
  const px = x - cx;
  const py = y - cy;
  return [px * Math.cos(a) - py * Math.sin(a) + cx - t.dx, px * Math.sin(a) + py * Math.cos(a) + cy - t.dy];
}

/** Least-squares rotation + translation from matched (ref, target) star pairs. */
function fitRigid(
  pairs: Array<[StarCentroid, StarCentroid]>,
  cx: number,
  cy: number,
  allowRotation = true
): Transform {
  let mpx = 0, mpy = 0, mtx = 0, mty = 0;
  for (const [p, t] of pairs) {
    mpx += p.x - cx;
    mpy += p.y - cy;
    mtx += t.x - cx;
    mty += t.y - cy;
  }
  const n = pairs.length;
  mpx /= n; mpy /= n; mtx /= n; mty /= n;
  let sCross = 0;
  let sDot = 0;
  for (const [p, t] of pairs) {
    const px = p.x - cx - mpx, py = p.y - cy - mpy;
    const tx = t.x - cx - mtx, ty = t.y - cy - mty;
    sCross += px * ty - py * tx;
    sDot += px * tx + py * ty;
  }
  // Few stars cannot pin down a rotation reliably
  const theta = allowRotation && n >= 4 ? Math.atan2(sCross, sDot) : 0;
  const c = Math.cos(theta), s = Math.sin(theta);
  return {
    dx: mpx * c - mpy * s - mtx,
    dy: mpx * s + mpy * c - mty,
    angle: (theta * 180) / Math.PI,
  };
}

function matchStars(
  refStars: StarCentroid[],
  tgtStars: StarCentroid[],
  t: Transform,
  cx: number,
  cy: number,
  tolerance: number
): Array<[StarCentroid, StarCentroid]> {
  const pairs: Array<[StarCentroid, StarCentroid]> = [];
  const used = new Set<StarCentroid>();
  for (const r of refStars) {
    const [ex, ey] = mapToTarget(t, cx, cy, r.x, r.y);
    let best: StarCentroid | null = null;
    let bestD = tolerance;
    for (const s of tgtStars) {
      const d = Math.hypot(s.x - ex, s.y - ey);
      if (d < bestD && !used.has(s)) {
        bestD = d;
        best = s;
      }
    }
    if (best) {
      used.add(best);
      pairs.push([r, best]);
    }
  }
  return pairs;
}

/**
 * Finds the shift and small rotation that line the target channel up with the reference.
 * Stars are detected on hot-pixel-free copies; when too few stars agree on a shift,
 * cross-correlation of the star maps gives the starting point. The result is refined by
 * matching individual stars and fitting rotation + translation.
 */
export function autoAlignStars(refChannel: ImageChannelData, targetChannel: ImageChannelData): StarAlignment {
  if (refChannel.width !== targetChannel.width || refChannel.height !== targetChannel.height) {
    return { ...NO_ALIGNMENT };
  }
  const { width, height } = refChannel;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const searchRadius = Math.round(Math.min(width, height) * 0.2);

  const refStars = findStarCentroids(refChannel.data, width, height);
  const tgtStars = findStarCentroids(targetChannel.data, width, height);

  let start: { dx: number; dy: number } | null =
    refStars.length >= 3 && tgtStars.length >= 3 ? voteTranslation(refStars, tgtStars, searchRadius) : null;
  let fromCorrelation = false;
  if (!start) {
    start = crossCorrelate(refChannel, targetChannel, searchRadius);
    fromCorrelation = !!start;
  }
  if (!start) return { ...NO_ALIGNMENT };

  // Pipeline convention: correction = ref - target
  let t: Transform = { dx: -start.dx, dy: -start.dy, angle: 0 };
  let pairs: Array<[StarCentroid, StarCentroid]> = [];
  for (const tolerance of fromCorrelation ? [5, 3, 2] : [3, 2, 1.5]) {
    const next = matchStars(refStars, tgtStars, t, cx, cy, tolerance);
    if (next.length < 3) break;
    pairs = next;
    const fit = fitRigid(pairs, cx, cy);
    // Channel frames come from one tracked session; a large angle means a bad match
    t = Math.abs(fit.angle) <= 3 ? fit : fitRigid(pairs, cx, cy, false);
  }

  if (pairs.length < 3 && !fromCorrelation) return { ...NO_ALIGNMENT };

  return {
    dx: parseFloat(t.dx.toFixed(2)),
    dy: parseFloat(t.dy.toFixed(2)),
    angle: parseFloat(t.angle.toFixed(3)),
    matchedStars: pairs.length,
  };
}
