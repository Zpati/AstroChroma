import { ImageChannelData } from '../types/astronomy';

interface StarCentroid {
  x: number;
  y: number;
  flux: number;
}

/**
 * Estimates sky floor and robust MAD sigma from sampled pixels.
 */
function estimateSkyStats(data: Float32Array): { median: number; sigma: number } {
  const step = Math.max(1, Math.floor(data.length / 4000));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.002) samples.push(data[i]);
  }
  if (samples.length < 20) return { median: 0.02, sigma: 0.01 };
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length * 0.45)];
  const p20 = samples[Math.floor(samples.length * 0.2)];
  const sigma = Math.max(0.003, (median - p20) * 1.48);
  return { median, sigma };
}

/**
 * Detects genuine multi-pixel star centroids (rejecting 1-pixel hot pixels & cosmic spikes).
 */
function findStarCentroids(
  data: Float32Array,
  width: number,
  height: number,
  maxStars: number = 30
): StarCentroid[] {
  const { median, sigma } = estimateSkyStats(data);
  const threshold = median + Math.max(0.04, 6.0 * sigma);

  const rawCandidates: StarCentroid[] = [];

  for (let y = 6; y < height - 6; y++) {
    const rowOffset = y * width;
    for (let x = 6; x < width - 6; x++) {
      const idx = rowOffset + x;
      const val = data[idx];
      if (val <= threshold) continue;

      // Local 3x3 maximum check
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

      // PSF spread check: real optical stars span >1px (cardinal neighbors must rise above sky floor)
      const excess = val - median;
      const nFloor = median + Math.min(0.18 * excess, 0.25);
      let supportCount = 0;
      if (data[idx - 1] > nFloor) supportCount++;
      if (data[idx + 1] > nFloor) supportCount++;
      if (data[idx - width] > nFloor) supportCount++;
      if (data[idx + width] > nFloor) supportCount++;

      // Reject 1-pixel hot pixels / cosmic ray spikes
      if (supportCount < 3) continue;

      // Intensity-weighted centroid over 5x5 aperture above local sky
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

      if (m00 > 0) {
        rawCandidates.push({
          x: m10 / m00,
          y: m01 / m00,
          flux: m00,
        });
      }
    }
  }

  // Sort brightest first and enforce >= 6px spacing (non-maximum suppression)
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

/**
 * Computes optimal translation (dx, dy) between target channel and reference channel
 * using PSF-verified star centroid consensus voting.
 */
export function autoAlignStars(
  refChannel: ImageChannelData,
  targetChannel: ImageChannelData
): { dx: number; dy: number; matchedStars: number } {
  if (refChannel.width !== targetChannel.width || refChannel.height !== targetChannel.height) {
    return { dx: 0, dy: 0, matchedStars: 0 };
  }

  const refStars = findStarCentroids(refChannel.data, refChannel.width, refChannel.height);
  const tgtStars = findStarCentroids(targetChannel.data, targetChannel.width, targetChannel.height);

  if (refStars.length < 3 || tgtStars.length < 3) {
    return { dx: 0, dy: 0, matchedStars: 0 };
  }

  const searchRadius = Math.round(Math.min(refChannel.width, refChannel.height) * 0.2);
  const shiftVotes: Array<{ dx: number; dy: number }> = [];

  for (const ref of refStars) {
    for (const tgt of tgtStars) {
      const dx = tgt.x - ref.x;
      const dy = tgt.y - ref.y;
      if (Math.abs(dx) <= searchRadius && Math.abs(dy) <= searchRadius) {
        shiftVotes.push({ dx, dy });
      }
    }
  }

  if (shiftVotes.length === 0) {
    return { dx: 0, dy: 0, matchedStars: 0 };
  }

  let bestCluster: Array<{ dx: number; dy: number }> = [];
  for (let i = 0; i < shiftVotes.length; i++) {
    const candidate = shiftVotes[i];
    const cluster = shiftVotes.filter(
      (v) => Math.hypot(v.dx - candidate.dx, v.dy - candidate.dy) <= 1.25
    );
    if (cluster.length > bestCluster.length) {
      bestCluster = cluster;
    }
  }

  // Require at least 3 consistent PSF stars to avoid false shifts
  if (bestCluster.length < 3) {
    return { dx: 0, dy: 0, matchedStars: 0 };
  }

  let avgDx = 0;
  let avgDy = 0;
  for (const v of bestCluster) {
    avgDx += v.dx;
    avgDy += v.dy;
  }
  avgDx /= bestCluster.length;
  avgDy /= bestCluster.length;

  return {
    // processAstronomicalImage (x - dx) konumundan ornekliyor: duzeltme = ref - hedef
    dx: parseFloat((-avgDx).toFixed(2)),
    dy: parseFloat((-avgDy).toFixed(2)),
    matchedStars: bestCluster.length,
  };
}
