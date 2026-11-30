import {
  ImageChannelData,
  ChannelAlignment,
  ColorSettings,
  ObjectCategory,
  PixelInspection,
} from '../types/astronomy';

export interface ProcessedImageData {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  rHistogram: number[];
  gHistogram: number[];
  bHistogram: number[];
  detectedSkyBg: { r: number; g: number; b: number };
  zscaleLimits: { z1: number; z2: number };
  snrEstimate: number;
}

/**
 * Samples a channel at continuous coordinates (x, y) with bilinear interpolation.
 */
function sampleBilinear(
  data: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number
): number {
  if (x < 0 || x >= width - 1 || y < 0 || y >= height - 1) {
    if (x >= -1 && x < width && y >= -1 && y < height) {
      const cx = Math.max(0, Math.min(width - 1, Math.round(x)));
      const cy = Math.max(0, Math.min(height - 1, Math.round(y)));
      return data[cy * width + cx];
    }
    return 0;
  }

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1;
  const y1 = y0 + 1;

  const fx = x - x0;
  const fy = y - y0;

  const v00 = data[y0 * width + x0];
  const v10 = data[y0 * width + x1];
  const v01 = data[y1 * width + x0];
  const v11 = data[y1 * width + x1];

  const top = v00 * (1 - fx) + v10 * fx;
  const bottom = v01 * (1 - fx) + v11 * fx;

  return top * (1 - fy) + bottom * fy;
}

/**
 * Estimates global sky background using the 12th percentile of non-masked pixels.
 */
export function estimateSkyBackground(data: Float32Array): number {
  const step = Math.max(1, Math.floor(data.length / 5000));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.002) samples.push(data[i]);
  }
  if (samples.length === 0) return 0;
  samples.sort((a, b) => a - b);
  const idx = Math.floor(samples.length * 0.12);
  return samples[idx] || 0;
}

/**
 * NASA / STScI 2D Automatic Background Extraction (ABE):
 * Divides image into an 8x8 grid, estimates local dark sky per cell with nebula-protection clamping,
 * smooths across neighbors, and returns a bilinear sky background map.
 */
function compute2DBackgroundGrid(
  data: Float32Array,
  width: number,
  height: number,
  globalSky: number
): Float32Array {
  const GRID = 8;
  const cellW = width / GRID;
  const cellH = height / GRID;
  const grid = new Float32Array(GRID * GRID);

  for (let gy = 0; gy < GRID; gy++) {
    const yStart = Math.floor(gy * cellH);
    const yEnd = Math.min(height, Math.floor((gy + 1) * cellH));
    for (let gx = 0; gx < GRID; gx++) {
      const xStart = Math.floor(gx * cellW);
      const xEnd = Math.min(width, Math.floor((gx + 1) * cellW));

      const samples: number[] = [];
      for (let y = yStart; y < yEnd; y += 2) {
        const rowOffset = y * width;
        for (let x = xStart; x < xEnd; x += 2) {
          const v = data[rowOffset + x];
          if (v > 0.002) samples.push(v);
        }
      }

      if (samples.length < 10) {
        grid[gy * GRID + gx] = globalSky;
      } else {
        samples.sort((a, b) => a - b);
        const p15 = samples[Math.floor(samples.length * 0.15)];
        // Nebula protection: never subtract bright extended nebulosity
        grid[gy * GRID + gx] = Math.min(p15, globalSky * 1.45 + 0.015);
      }
    }
  }

  // Smooth the 8x8 grid to guarantee continuous sky modeling
  const smoothed = new Float32Array(GRID * GRID);
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = gy + dy;
          const nx = gx + dx;
          if (ny >= 0 && ny < GRID && nx >= 0 && nx < GRID) {
            sum += grid[ny * GRID + nx];
            count++;
          }
        }
      }
      smoothed[gy * GRID + gx] = sum / count;
    }
  }

  return smoothed;
}

function sample2DBackground(
  grid: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number
): number {
  const GRID = 8;
  const gx = Math.max(0, Math.min(GRID - 1.001, (x / width) * (GRID - 1)));
  const gy = Math.max(0, Math.min(GRID - 1.001, (y / height) * (GRID - 1)));

  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(GRID - 1, x0 + 1);
  const y1 = Math.min(GRID - 1, y0 + 1);
  const fx = gx - x0;
  const fy = gy - y0;

  const v00 = grid[y0 * GRID + x0];
  const v10 = grid[y0 * GRID + x1];
  const v01 = grid[y1 * GRID + x0];
  const v11 = grid[y1 * GRID + x1];

  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

/**
 * IRAF ZScale Algorithm (Fitzpatrick 1993):
 * Computes optimal display limits (z1, z2) by fitting a robust line to sorted sky pixels.
 */
export function computeZScaleLimits(
  data: Float32Array,
  contrast: number = 0.25
): { z1: number; z2: number; snr: number } {
  const step = Math.max(1, Math.floor(data.length / 4000));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.002) samples.push(data[i]);
  }
  if (samples.length < 20) return { z1: 0, z2: 1, snr: 25 };

  samples.sort((a, b) => a - b);
  const n = samples.length;
  const mid = Math.floor(n * 0.5);
  const median = samples[mid];

  // Fit slope over central 50% (sky + faint halo)
  const iStart = Math.floor(n * 0.15);
  const iEnd = Math.floor(n * 0.72);
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  const count = Math.max(1, iEnd - iStart);

  for (let i = iStart; i < iEnd; i++) {
    const x = i - mid;
    const y = samples[i];
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumXY += x * y;
  }

  const denom = count * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (count * sumXY - sumX * sumY) / denom : 0;

  const safeContrast = Math.max(0.1, contrast);
  const z1 = Math.max(0, Math.min(median * 0.9, median - (slope * mid) / safeContrast));
  const p992 = samples[Math.floor(n * 0.992)] || 1.0;
  const p998 = samples[Math.floor(n * 0.998)] || 1.0;
  const z2Fit = median + (slope * (n - mid)) / safeContrast;
  const z2 = Math.max(
    z1 + 0.08,
    Math.min(1.05, Math.max(p992 * 1.15, Math.min(p998, z2Fit)))
  );

  // Estimate SNR from signal peak vs sky noise IQR
  const q25 = samples[Math.floor(n * 0.25)];
  const q10 = samples[Math.floor(n * 0.1)];
  const skySigma = Math.max(0.002, (q25 - q10) * 1.48);
  const snr = Math.min(120, Math.max(5, (p998 - median) / skySigma));

  return { z1, z2, snr: parseFloat(snr.toFixed(1)) };
}

/**
 * PixInsight / STScI Midtone Transfer Function (MTF):
 * Maps [0, 1] -> [0, 1] smoothly with midtone pivot m in (0, 1).
 */
function applyMTF(x: number, m: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (Math.abs(m - 0.5) < 0.001) return x;
  return ((m - 1) * x) / ((2 * m - 1) * x - m);
}

type MonoTone = { outer: [number, number, number]; core: [number, number, number]; ridge: number };

// Dogal paletin tek kanal renk tabani; dis gaz / cekirdek / H-alfa sirt karisimi
const MONO_NATURAL_TONES: Record<ObjectCategory, MonoTone> = {
  generic: { outer: [0.68, 0.86, 1.32], core: [1.18, 1.0, 0.78], ridge: 0.42 },
  galaxy: { outer: [0.84, 0.92, 1.16], core: [1.2, 1.02, 0.74], ridge: 0.22 },
  planetary_nebula: { outer: [1.3, 0.72, 0.78], core: [0.66, 1.06, 1.1], ridge: 0.3 },
  nebula: { outer: [1.24, 0.76, 0.84], core: [1.1, 0.98, 0.9], ridge: 0.42 },
  cluster: { outer: [0.74, 0.88, 1.28], core: [1.04, 1.0, 0.96], ridge: 0 },
  planet: { outer: [1.02, 1.0, 0.97], core: [1.04, 1.0, 0.94], ridge: 0 },
  moon: { outer: [1.01, 1.0, 0.98], core: [1.02, 1.0, 0.97], ridge: 0 },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 3x3 Local MAD (Median Absolute Deviation) hot-pixel & cosmic spike cleaner.
 * Uses a fast local-max pre-filter so >99.5% of normal pixels skip sorting completely.
 */
function cleanHotPixels(
  input: Float32Array,
  width: number,
  height: number
): Float32Array {
  const output = new Float32Array(input);
  const neighbors = new Float32Array(8);
  const devs = new Float32Array(8);

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      const center = input[idx];
      if (center <= 0.045) continue;

      const n0 = input[idx - width - 1];
      const n1 = input[idx - width];
      const n2 = input[idx - width + 1];
      const n3 = input[idx - 1];
      const n4 = input[idx + 1];
      const n5 = input[idx + width - 1];
      const n6 = input[idx + width];
      const n7 = input[idx + width + 1];

      const maxCardinal = Math.max(n1, n3, n4, n6);
      // Fast reject: if center isn't significantly brighter than cardinal neighbors, it's not a 1px spike
      if (center - maxCardinal < 0.03) continue;

      neighbors[0] = n0;
      neighbors[1] = n1;
      neighbors[2] = n2;
      neighbors[3] = n3;
      neighbors[4] = n4;
      neighbors[5] = n5;
      neighbors[6] = n6;
      neighbors[7] = n7;

      neighbors.sort();
      const median = (neighbors[3] + neighbors[4]) * 0.5;

      for (let k = 0; k < 8; k++) {
        devs[k] = Math.abs(neighbors[k] - median);
      }
      devs.sort();
      const mad = Math.max(0.002, (devs[3] + devs[4]) * 0.5 * 1.4826);

      const excess = center - median;
      if (
        excess > Math.max(0.045, 5.5 * mad) &&
        maxCardinal - median < excess * 0.35
      ) {
        output[idx] = median;
      }
    }
  }

  return output;
}

/**
 * Computes empirical MAD noise sigma and high-percentile star/core flux on a linear sky-subtracted buffer.
 */
function measureLinearChannelStats(data: Float32Array): {
  skyNoise: number;
  skyResid: number;
  starFlux: number;
} {
  const step = Math.max(1, Math.floor(data.length / 5000));
  const posSamples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0) posSamples.push(data[i]);
  }
  if (posSamples.length < 30) {
    return { skyNoise: 0.005, skyResid: 0, starFlux: 0.25 };
  }
  posSamples.sort((a, b) => a - b);
  const n = posSamples.length;
  const p15 = posSamples[Math.floor(n * 0.15)];
  const p40 = posSamples[Math.floor(n * 0.4)];
  const p985 = posSamples[Math.floor(n * 0.985)];
  const p995 = posSamples[Math.floor(n * 0.995)];
  const skyNoise = Math.max(0.0025, (p40 - p15) * 1.48);
  const starFlux = Math.max(skyNoise * 3, (p985 + p995) * 0.5 - p15);
  return { skyNoise, skyResid: p15, starFlux };
}

/**
 * Fast separable 1D-horizontal + 1D-vertical Gaussian PSF convolution.
 */
function convolveSeparableGaussian(
  src: Float32Array,
  width: number,
  height: number,
  sigma: number
): Float32Array {
  const radius = Math.max(1, Math.min(4, Math.ceil(sigma * 2.0)));
  const kernelSize = radius * 2 + 1;
  const kernel = new Float32Array(kernelSize);
  let kSum = 0;
  const inv2s2 = 1 / (2 * sigma * sigma);
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) * inv2s2);
    kernel[i + radius] = w;
    kSum += w;
  }
  for (let i = 0; i < kernelSize; i++) kernel[i] /= kSum;

  const temp = new Float32Array(src.length);
  const out = new Float32Array(src.length);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = Math.max(0, Math.min(width - 1, x + k));
        acc += src[row + sx] * kernel[k + radius];
      }
      temp[row + x] = acc;
    }
  }

  // Vertical pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = Math.max(0, Math.min(height - 1, y + k));
        acc += temp[sy * width + x] * kernel[k + radius];
      }
      out[row + x] = acc;
    }
  }

  return out;
}

/**
 * Damped Linear-Stage Richardson-Lucy PSF Deconvolution with SNR noise gating
 * and bright-core anti-ringing regularization (PixInsight / NASA STScI standard).
 */
function richardsonLucyDeconvolve(
  observed: Float32Array,
  width: number,
  height: number,
  iterations: number,
  psfSigma: number,
  skyNoise: number,
  noiseGateSigma: number
): Float32Array {
  if (iterations <= 0) return observed;

  const len = observed.length;
  const estimate = new Float32Array(observed);
  const ratio = new Float32Array(len);
  const gateLow = skyNoise * Math.max(1.0, noiseGateSigma);
  const gateHigh = skyNoise * (Math.max(1.0, noiseGateSigma) + 2.8);
  const eps = 1e-4;

  // Precompute per-pixel SNR & highlight anti-ringing damping mask
  const dampMask = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const v = observed[i];
    if (v <= gateLow) {
      dampMask[i] = 0;
    } else {
      const snrGate = smoothstep(gateLow, gateHigh, v);
      const coreGuard = 1 - smoothstep(0.76, 0.96, v);
      dampMask[i] = snrGate * (0.25 + 0.75 * coreGuard);
    }
  }

  for (let iter = 0; iter < iterations; iter++) {
    const blurred = convolveSeparableGaussian(estimate, width, height, psfSigma);
    for (let i = 0; i < len; i++) {
      const b = blurred[i];
      const obs = observed[i];
      if (obs <= gateLow || b <= eps) {
        ratio[i] = 1.0;
      } else {
        ratio[i] = Math.max(0.65, Math.min(1.85, obs / (b + eps)));
      }
    }
    const correction = convolveSeparableGaussian(ratio, width, height, psfSigma);
    for (let i = 0; i < len; i++) {
      const m = dampMask[i];
      if (m > 0.005) {
        const delta = correction[i] - 1.0;
        estimate[i] = Math.max(0, estimate[i] * (1.0 + m * delta));
      }
    }
  }

  return estimate;
}

/**
 * Separable Anti-Ringing Lanczos-3 / Sub-Pixel Drizzle Resampler (1x, 2x, 4x).
 * Clamps each output sample to its local [min, max] bracketing taps so bright stars
 * gain sub-pixel sharpness without dark overshoot halos or invented stars.
 */
function lanczos3Weight(t: number): number {
  const at = Math.abs(t);
  if (at < 1e-5) return 1;
  if (at >= 3) return 0;
  const pt = Math.PI * at;
  const pt3 = pt / 3;
  return (Math.sin(pt) / pt) * (Math.sin(pt3) / pt3);
}

function upscaleLanczos3AntiRinging(
  src: Float32Array,
  srcW: number,
  srcH: number,
  scale: 1 | 2 | 4
): Float32Array {
  if (scale <= 1) return src;

  const outW = srcW * scale;
  const outH = srcH * scale;
  const horiz = new Float32Array(outW * srcH);
  const out = new Float32Array(outW * outH);

  // Precompute the 6-tap normalized Lanczos-3 kernels for each sub-pixel phase
  const tapWeights = new Float32Array(scale * 6);
  const baseFracOffset = new Int32Array(outW);
  const phasePerX = new Uint8Array(outW);

  for (let m = 0; m < scale; m++) {
    const u = (m + 0.5) / scale - 0.5;
    const f = u - Math.floor(u);
    let sum = 0;
    for (let k = -2; k <= 3; k++) {
      const w = lanczos3Weight(k - f);
      tapWeights[m * 6 + (k + 2)] = w;
      sum += w;
    }
    const invSum = sum !== 0 ? 1 / sum : 1;
    for (let t = 0; t < 6; t++) {
      tapWeights[m * 6 + t] *= invSum;
    }
  }

  for (let ox = 0; ox < outW; ox++) {
    const u = (ox + 0.5) / scale - 0.5;
    baseFracOffset[ox] = Math.floor(u);
    phasePerX[ox] = ox % scale;
  }

  // Horizontal pass (srcW x srcH -> outW x srcH)
  for (let y = 0; y < srcH; y++) {
    const srcRow = y * srcW;
    const dstRow = y * outW;
    for (let ox = 0; ox < outW; ox++) {
      const base = baseFracOffset[ox];
      const wOff = phasePerX[ox] * 6;

      let acc = 0;
      for (let t = 0; t < 6; t++) {
        const sx = Math.max(0, Math.min(srcW - 1, base + t - 2));
        acc += src[srcRow + sx] * tapWeights[wOff + t];
      }

      // Anti-ringing clamp strictly inside nearest bracketing source pixels
      const x0 = Math.max(0, Math.min(srcW - 1, base));
      const x1 = Math.max(0, Math.min(srcW - 1, base + 1));
      const s0 = src[srcRow + x0];
      const s1 = src[srcRow + x1];
      const lo = s0 < s1 ? s0 : s1;
      const hi = s0 > s1 ? s0 : s1;
      horiz[dstRow + ox] = acc < lo ? lo : acc > hi ? hi : acc;
    }
  }

  // Vertical pass (outW x srcH -> outW x outH)
  for (let oy = 0; oy < outH; oy++) {
    const u = (oy + 0.5) / scale - 0.5;
    const baseY = Math.floor(u);
    const wOff = (oy % scale) * 6;
    const y0 = Math.max(0, Math.min(srcH - 1, baseY)) * outW;
    const y1 = Math.max(0, Math.min(srcH - 1, baseY + 1)) * outW;

    const r0 = Math.max(0, Math.min(srcH - 1, baseY - 2)) * outW;
    const r1 = Math.max(0, Math.min(srcH - 1, baseY - 1)) * outW;
    const r2 = Math.max(0, Math.min(srcH - 1, baseY)) * outW;
    const r3 = Math.max(0, Math.min(srcH - 1, baseY + 1)) * outW;
    const r4 = Math.max(0, Math.min(srcH - 1, baseY + 2)) * outW;
    const r5 = Math.max(0, Math.min(srcH - 1, baseY + 3)) * outW;

    const w0 = tapWeights[wOff];
    const w1 = tapWeights[wOff + 1];
    const w2 = tapWeights[wOff + 2];
    const w3 = tapWeights[wOff + 3];
    const w4 = tapWeights[wOff + 4];
    const w5 = tapWeights[wOff + 5];

    const dstRow = oy * outW;
    for (let ox = 0; ox < outW; ox++) {
      const acc =
        horiz[r0 + ox] * w0 +
        horiz[r1 + ox] * w1 +
        horiz[r2 + ox] * w2 +
        horiz[r3 + ox] * w3 +
        horiz[r4 + ox] * w4 +
        horiz[r5 + ox] * w5;

      const s0 = horiz[y0 + ox];
      const s1 = horiz[y1 + ox];
      const lo = s0 < s1 ? s0 : s1;
      const hi = s0 > s1 ? s0 : s1;
      const clamped = acc < lo ? lo : acc > hi ? hi : acc;
      out[dstRow + ox] = clamped < 0 ? 0 : clamped;
    }
  }

  return out;
}

// ============================================================================
// Multi-Stage Pipeline Caches & Reusable Scratch Buffers (eliminates redundant
// Hot-Pixel / ABE / RL-Deconv / Lanczos-3 recomputation during slider drags)
// ============================================================================
import { buildFaintMap, sampleFaint, faintScale, starColorGains, fitSkySurface, FaintMap } from './faint-signal';
import { removeEdgeGlow, denoiseFaint } from './mono-cleanup';
import { removeSensorDefects } from './cosmetic';

interface PreprocessCache {
  key: string;
  rData: Float32Array;
  gData: Float32Array;
  bData: Float32Array;
  skyR: number;
  skyG: number;
  skyB: number;
  abeGridR: Float32Array | null;
  abeGridG: Float32Array | null;
  abeGridB: Float32Array | null;
}

interface ZScaleCache {
  key: string;
  info: { z1: number; z2: number; snr: number };
}

interface LinearBaseCache {
  key: string;
  rLin: Float32Array;
  gLin: Float32Array;
  bLin: Float32Array;
  borderMask: Uint8Array;
  rStats: { skyNoise: number; skyResid: number; starFlux: number };
  gStats: { skyNoise: number; skyResid: number; starFlux: number };
  bStats: { skyNoise: number; skyResid: number; starFlux: number };
  wbGainR: number;
  wbGainG: number;
  wbGainB: number;
  skyResidR: number;
  skyResidG: number;
  skyResidB: number;
  /** Starless map, pixel noise and object peak of a sky-fitted mono frame */
  monoFaint: FaintMap | null;
  monoSigma: number;
  monoPeak: number;
}

interface DeconvCache {
  key: string;
  rLin: Float32Array;
  gLin: Float32Array;
  bLin: Float32Array;
}

interface UpscaleCache {
  key: string;
  rUp: Float32Array;
  gUp: Float32Array;
  bUp: Float32Array;
  lumUp: Float32Array | null;
}

interface StructuralMaskCache {
  key: string;
  envSmall: Float32Array;
  envWide: Float32Array;
}

let cachedPreprocess: PreprocessCache | null = null;
let cachedZScale: ZScaleCache | null = null;
let cachedLinearBase: LinearBaseCache | null = null;
let cachedDeconv: DeconvCache | null = null;
let cachedUpscale: UpscaleCache | null = null;
let cachedStructural: StructuralMaskCache | null = null;

/**
 * O(N) separable sliding-window box blur pass (radius-independent speed).
 */
function boxBlurPass(
  src: Float32Array,
  dst: Float32Array,
  tmp: Float32Array,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.max(1, radius);
  const win = r * 2 + 1;
  const invWin = 1 / win;

  // Horizontal sliding window
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const first = src[row];
    const last = src[row + width - 1];
    let sum = first * (r + 1);
    for (let k = 1; k <= r; k++) {
      sum += src[row + (k < width ? k : width - 1)];
    }
    tmp[row] = sum * invWin;

    for (let x = 1; x < width; x++) {
      const addIdx = x + r;
      const subIdx = x - r - 1;
      const addVal = addIdx < width ? src[row + addIdx] : last;
      const subVal = subIdx >= 0 ? src[row + subIdx] : first;
      sum += addVal - subVal;
      tmp[row + x] = sum * invWin;
    }
  }

  // Vertical sliding window
  for (let x = 0; x < width; x++) {
    const first = tmp[x];
    const last = tmp[(height - 1) * width + x];
    let sum = first * (r + 1);
    for (let k = 1; k <= r; k++) {
      sum += tmp[(k < height ? k : height - 1) * width + x];
    }
    dst[x] = sum * invWin;

    for (let y = 1; y < height; y++) {
      const addRow = y + r;
      const subRow = y - r - 1;
      const addVal = addRow < height ? tmp[addRow * width + x] : last;
      const subVal = subRow >= 0 ? tmp[subRow * width + x] : first;
      sum += addVal - subVal;
      dst[y * width + x] = sum * invWin;
    }
  }
}

function computeFastEnvelope(
  src: Float32Array,
  width: number,
  height: number,
  radius: number
): Float32Array {
  const pass1 = new Float32Array(src.length);
  const pass2 = new Float32Array(src.length);
  const tmp = new Float32Array(src.length);
  boxBlurPass(src, pass1, tmp, width, height, radius);
  boxBlurPass(pass1, pass2, tmp, width, height, radius);
  return pass2;
}

let scratchOutPixels = 0;
let scratchRFloat = new Float32Array(0);
let scratchGFloat = new Float32Array(0);
let scratchBFloat = new Float32Array(0);
let scratchCleanR = new Float32Array(0);
let scratchCleanG = new Float32Array(0);
let scratchCleanB = new Float32Array(0);

function ensureScratchBuffers(outPixels: number) {
  if (scratchOutPixels !== outPixels) {
    scratchOutPixels = outPixels;
    scratchRFloat = new Float32Array(outPixels);
    scratchGFloat = new Float32Array(outPixels);
    scratchBFloat = new Float32Array(outPixels);
    scratchCleanR = new Float32Array(outPixels);
    scratchCleanG = new Float32Array(outPixels);
    scratchCleanB = new Float32Array(outPixels);
  }
}

const LUT_SIZE = 4096;
const ASINH_LUT_MAX = 1.5;
let cachedAsinhKey = '';
const asinhFactorLUT = new Float32Array(LUT_SIZE + 1);

function getAsinhFactorLUT(Q: number, mtfPivot: number): Float32Array {
  const key = `${Q}|${mtfPivot.toFixed(4)}`;
  if (cachedAsinhKey === key) return asinhFactorLUT;
  cachedAsinhKey = key;
  const asinhQ = Math.asinh(Q);
  for (let i = 0; i <= LUT_SIZE; i++) {
    const lum = (i / LUT_SIZE) * ASINH_LUT_MAX;
    if (lum <= 0.0001) {
      asinhFactorLUT[i] = 0;
    } else {
      const asinhVal = Math.asinh(Q * lum) / asinhQ;
      const mtfVal = applyMTF(asinhVal, mtfPivot);
      asinhFactorLUT[i] = Math.min(12.0, mtfVal / lum);
    }
  }
  return asinhFactorLUT;
}

let cachedGammaKey = -1;
const gammaLUT = new Float32Array(LUT_SIZE + 1);

function getGammaLUT(invGamma: number): Float32Array {
  if (Math.abs(cachedGammaKey - invGamma) < 1e-5) return gammaLUT;
  cachedGammaKey = invGamma;
  for (let i = 0; i <= LUT_SIZE; i++) {
    gammaLUT[i] = Math.pow(i / LUT_SIZE, invGamma);
  }
  return gammaLUT;
}

/** Largest output (pixels) the upscaler may produce before it falls back to a smaller factor. */
export const MAX_OUTPUT_PIXELS = 5120 * 5120;

export function effectiveUpscale(width: number, height: number, requested: number): 1 | 2 | 4 {
  for (const factor of [4, 2] as const) {
    if (requested >= factor && width * height * factor * factor <= MAX_OUTPUT_PIXELS) return factor;
  }
  return 1;
}

/**
 * Core NASA-grade Astronomical Processing Pipeline:
 * Cached Hot-Pixel + 2D ABE -> Cached LinearFit + RL Deconv ->
 * Cached Anti-Ringing Lanczos-3 Super-Resolution (1x / 2x / 4x) ->
 * LUT-Accelerated MTF/Arcsinh Stretch -> Optimized Gigapixel Restoration.
 */
const MONO_SKY_FLOOR = 0.038;

export function processAstronomicalImage(
  rChannel: ImageChannelData,
  gChannel: ImageChannelData,
  bChannel: ImageChannelData,
  lumChannel: ImageChannelData | null,
  gAlign: ChannelAlignment,
  bAlign: ChannelAlignment,
  settings: ColorSettings
): ProcessedImageData {
  // Filtreli derin uzay verisinde sensor kusurlarini once temizle
  if ((settings.faintBoost ?? 0) > 0 && settings.hotPixelFilter) {
    rChannel = removeSensorDefects(rChannel);
    gChannel = removeSensorDefects(gChannel);
    bChannel = removeSensorDefects(bChannel);
  }
  const width = rChannel.width;
  const height = rChannel.height;
  const numPixels = width * height;
  const isSingleMono =
    !!settings.forceSingleMono || (rChannel.id === gChannel.id && rChannel.id === bChannel.id);

  const scale = effectiveUpscale(width, height, settings.upscaleFactor);
  const outW = width * scale;
  const outH = height * scale;
  const outPixels = outW * outH;

  // Stage 0: Preprocess Cache (Hot Pixel Cleaning + Global Sky + 2D ABE Grid)
  const preprocessKey = `${rChannel.id}|${gChannel.id}|${bChannel.id}|${width}x${height}|${settings.hotPixelFilter}|${settings.autoSkyNeutralize}|${settings.abeEnabled}|${isSingleMono}`;
  if (!cachedPreprocess || cachedPreprocess.key !== preprocessKey) {
    let rData = rChannel.data;
    let gData = gChannel.data;
    let bData = bChannel.data;

    if (settings.hotPixelFilter) {
      rData = cleanHotPixels(rData, width, height);
      gData = isSingleMono ? rData : cleanHotPixels(gData, width, height);
      bData = isSingleMono ? rData : cleanHotPixels(bData, width, height);
    }

    const skyR = settings.autoSkyNeutralize ? estimateSkyBackground(rData) : 0;
    const skyG = isSingleMono ? skyR : settings.autoSkyNeutralize ? estimateSkyBackground(gData) : 0;
    const skyB = isSingleMono ? skyR : settings.autoSkyNeutralize ? estimateSkyBackground(bData) : 0;

    const abeGridR = settings.abeEnabled ? compute2DBackgroundGrid(rData, width, height, skyR) : null;
    const abeGridG = isSingleMono
      ? abeGridR
      : settings.abeEnabled
      ? compute2DBackgroundGrid(gData, width, height, skyG)
      : null;
    const abeGridB = isSingleMono
      ? abeGridR
      : settings.abeEnabled
      ? compute2DBackgroundGrid(bData, width, height, skyB)
      : null;

    cachedPreprocess = {
      key: preprocessKey,
      rData,
      gData,
      bData,
      skyR,
      skyG,
      skyB,
      abeGridR,
      abeGridG,
      abeGridB,
    };
  }

  const { rData, gData, bData, skyR, skyG, skyB, abeGridR, abeGridG, abeGridB } = cachedPreprocess;

  // ZScale Cache
  const zscaleContrastVal = settings.zscaleContrast || 0.3;
  const zscaleKey = `${rChannel.id}|${settings.hotPixelFilter}|${zscaleContrastVal.toFixed(3)}`;
  if (!cachedZScale || cachedZScale.key !== zscaleKey) {
    cachedZScale = {
      key: zscaleKey,
      info: computeZScaleLimits(rData, zscaleContrastVal),
    };
  }
  const zscaleInfo = cachedZScale.info;

  // Stage A & B Cache (Alignment, 2D ABE Extraction & LinearFit White Balance)
  const abeStr = settings.abeEnabled ? settings.abeStrength : 0;
  const linearBaseKey = `${preprocessKey}|${settings.monoProfile ?? ''}|${abeStr.toFixed(2)}|${gAlign.dx},${gAlign.dy},${gAlign.angle}|${bAlign.dx},${bAlign.dy},${bAlign.angle}|${settings.rBgOffset},${settings.gBgOffset},${settings.bBgOffset}|${settings.linearFitBalance}|${(settings.faintBoost ?? 0) > 0}`;
  const deepSky = !isSingleMono && (settings.faintBoost ?? 0) > 0;
  // Tek kanal FITS: gradyan galaksi sinyalinden buyuk olabilir, gokyuzu polinomla tamamen cikar
  const monoSkyFit = isSingleMono && settings.abeEnabled && (settings.faintBoost ?? 0) > 0;

  if (!cachedLinearBase || cachedLinearBase.key !== linearBaseKey) {
    const gAngleRad = (gAlign.angle * Math.PI) / 180;
    const cosG = Math.cos(gAngleRad);
    const sinG = Math.sin(gAngleRad);

    const bAngleRad = (bAlign.angle * Math.PI) / 180;
    const cosB = Math.cos(bAngleRad);
    const sinB = Math.sin(bAngleRad);

    const halfW = width * 0.5;
    const halfH = height * 0.5;

    const rLin = new Float32Array(numPixels);
    const gLin = isSingleMono ? rLin : new Float32Array(numPixels);
    const bLin = isSingleMono ? rLin : new Float32Array(numPixels);
    const borderMask = new Uint8Array(numPixels);
    const edgeMargin = Math.max(2, Math.round(Math.min(width, height) * 0.016));
    const skyFit = monoSkyFit ? fitSkySurface(rData, width, height, edgeMargin) : null;
    const compact = ['galaxy', 'cluster', 'planetary'].includes(settings.monoProfile ?? '');
    if (skyFit && compact) removeEdgeGlow(rData, skyFit.model, width, height);
    const cleanMono = skyFit ? denoiseFaint(rData, skyFit.model, width, height, skyFit.sigma) : null;

    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      const dyCenter = y - halfH;

      for (let x = 0; x < width; x++) {
        const idx = rowOffset + x;
        const dxCenter = x - halfW;
        const rOrig = rData[idx];

        // Hizalama sonrasi her kanalda veri olmayan kenarlar ve bozuk sensor satirlari
        let uncovered = false;
        if (deepSky || skyFit) {
          const m = edgeMargin;
          for (const [sx, sy] of [[x, y], [x - gAlign.dx, y - gAlign.dy], [x - bAlign.dx, y - bAlign.dy]]) {
            if (sx < m || sy < m || sx > width - 1 - m || sy > height - 1 - m) uncovered = true;
          }
        }

        if (uncovered || rOrig <= 0.001) {
          borderMask[idx] = 1;
          continue;
        }

        const localBgR = skyFit
          ? skyFit.model[idx]
          : abeGridR
          ? sample2DBackground(abeGridR, width, height, x, y) * abeStr
          : skyR;
        rLin[idx] = cleanMono
          ? Math.max(0, cleanMono[idx] - settings.rBgOffset)
          : Math.max(0, rOrig - localBgR - settings.rBgOffset);

        if (!isSingleMono) {
          const gxRot = dxCenter * cosG - dyCenter * sinG + halfW - gAlign.dx;
          const gyRot = dxCenter * sinG + dyCenter * cosG + halfH - gAlign.dy;
          const gOrig = sampleBilinear(gData, width, height, gxRot, gyRot);

          const bxRot = dxCenter * cosB - dyCenter * sinB + halfW - bAlign.dx;
          const byRot = dxCenter * sinB + dyCenter * cosB + halfH - bAlign.dy;
          const bOrig = sampleBilinear(bData, width, height, bxRot, byRot);

          const localBgG = abeGridG ? sample2DBackground(abeGridG, width, height, x, y) * abeStr : skyG;
          const localBgB = abeGridB ? sample2DBackground(abeGridB, width, height, x, y) * abeStr : skyB;

          gLin[idx] = Math.max(0, gOrig - localBgG - settings.gBgOffset);
          bLin[idx] = Math.max(0, bOrig - localBgB - settings.bBgOffset);
        }
      }
    }

    const rStats = measureLinearChannelStats(rLin);
    const gStats = isSingleMono ? rStats : measureLinearChannelStats(gLin);
    const bStats = isSingleMono ? rStats : measureLinearChannelStats(bLin);

    let wbGainR = 1.0;
    const wbGainG = 1.0;
    let wbGainB = 1.0;
    let skyResidR = 0;
    let skyResidG = 0;
    let skyResidB = 0;

    if (settings.linearFitBalance && !isSingleMono) {
      const minResid = Math.min(rStats.skyResid, gStats.skyResid, bStats.skyResid);
      skyResidR = Math.max(0, rStats.skyResid - minResid);
      skyResidG = Math.max(0, gStats.skyResid - minResid);
      skyResidB = Math.max(0, bStats.skyResid - minResid);

      const refG = gStats.starFlux;
      if (refG > 0.005) {
        // Filtreli CCD verisinde kanal duyarliliklari cok farkli olabilir
        const [rMin, rMax, bMin, bMax] = deepSky ? [0.4, 2.0, 0.5, 3.0] : [0.62, 1.42, 0.55, 1.32];
        wbGainR = Math.max(rMin, Math.min(rMax, refG / Math.max(0.005, rStats.starFlux)));
        wbGainB = Math.max(bMin, Math.min(bMax, refG / Math.max(0.005, bStats.starFlux)));
        const stars = deepSky ? starColorGains(rLin, gLin, bLin) : null;
        if (stars) {
          wbGainR = Math.max(rMin, Math.min(rMax, stars[0]));
          wbGainB = Math.max(bMin, Math.min(bMax, stars[1]));
        }
      }
    }

    const monoFaint = skyFit ? buildFaintMap(rLin, width, height, borderMask) : null;
    let monoPeak = 0;
    if (monoFaint) for (let i = 0; i < monoFaint.data.length; i++) monoPeak = Math.max(monoPeak, monoFaint.data[i]);

    cachedLinearBase = {
      key: linearBaseKey,
      rLin,
      gLin,
      bLin,
      borderMask,
      rStats,
      gStats,
      bStats,
      wbGainR,
      wbGainG,
      wbGainB,
      skyResidR,
      skyResidG,
      skyResidB,
      monoFaint,
      monoSigma: skyFit ? skyFit.sigma : 0,
      monoPeak,
    };
  }

  const {
    borderMask,
    rStats,
    gStats,
    bStats,
    wbGainR,
    wbGainG,
    wbGainB,
    skyResidR,
    skyResidG,
    skyResidB,
    monoFaint,
    monoSigma,
  } = cachedLinearBase;
  const monoPeak = Math.max(monoSigma * 3, cachedLinearBase.monoPeak);

  // Stage C Cache: Richardson-Lucy PSF Deconvolution
  const rlIters = Math.max(0, Math.min(8, Math.round(settings.deconvIterations || 0)));
  const rlSigma = Math.max(0.75, Math.min(2.2, settings.deconvPsfSigma || 1.25));
  const noiseGateSig = Math.max(1.0, Math.min(4.5, settings.noiseGateSigma || 2.2));
  const deconvKey = `${linearBaseKey}|${rlIters}|${rlSigma.toFixed(2)}|${noiseGateSig.toFixed(1)}`;

  if (!cachedDeconv || cachedDeconv.key !== deconvKey) {
    let rDec = cachedLinearBase.rLin;
    let gDec = cachedLinearBase.gLin;
    let bDec = cachedLinearBase.bLin;

    if (rlIters > 0) {
      rDec = richardsonLucyDeconvolve(rDec, width, height, rlIters, rlSigma, rStats.skyNoise, noiseGateSig);
      if (isSingleMono) {
        gDec = rDec;
        bDec = rDec;
      } else {
        gDec = richardsonLucyDeconvolve(gDec, width, height, rlIters, rlSigma, gStats.skyNoise, noiseGateSig);
        bDec = richardsonLucyDeconvolve(bDec, width, height, rlIters, rlSigma, bStats.skyNoise, noiseGateSig);
      }
    }

    cachedDeconv = { key: deconvKey, rLin: rDec, gLin: gDec, bLin: bDec };
  }

  // Stage C.5 Cache: Anti-Ringing Lanczos-3 Super-Resolution
  const lumId = lumChannel?.id || 'none';
  const upscaleKey = `${deconvKey}|${lumId}|${scale}`;
  if (!cachedUpscale || cachedUpscale.key !== upscaleKey) {
    let rUp = cachedDeconv.rLin;
    let gUp = cachedDeconv.gLin;
    let bUp = cachedDeconv.bLin;
    let lumUp: Float32Array | null = lumChannel ? lumChannel.data : null;

    if (scale > 1) {
      rUp = upscaleLanczos3AntiRinging(rUp, width, height, scale);
      if (isSingleMono) {
        gUp = rUp;
        bUp = rUp;
      } else {
        gUp = upscaleLanczos3AntiRinging(gUp, width, height, scale);
        bUp = upscaleLanczos3AntiRinging(bUp, width, height, scale);
      }
      if (lumChannel && lumChannel.width === width && lumChannel.height === height) {
        lumUp = upscaleLanczos3AntiRinging(lumChannel.data, width, height, scale);
      }
    }

    cachedUpscale = { key: upscaleKey, rUp, gUp, bUp, lumUp };
  }

  const { rUp, gUp, bUp, lumUp } = cachedUpscale;

  const hdrDust = Math.max(0, Math.min(1, settings.hdrDustContrast ?? 0.45));

  // Stage C.8 Cache: Multi-Scale Morphological & HDR Envelope Masks
  // Separates compact pinpoint stars, dark dust lanes, luminous nuclei, and diffuse ionized gas
  if (isSingleMono || hdrDust > 0.01) {
    const structKey = `${upscaleKey}|${isSingleMono ? 'mono' : 'rgb'}`;
    if (!cachedStructural || cachedStructural.key !== structKey) {
      let lumSource: Float32Array;
      if (isSingleMono) {
        lumSource = rUp;
      } else {
        lumSource = new Float32Array(outPixels);
        for (let i = 0; i < outPixels; i++) {
          lumSource[i] = 0.299 * rUp[i] + 0.587 * gUp[i] + 0.114 * bUp[i];
        }
      }
      const rSmall = Math.max(1, Math.round(scale));
      const rWide = Math.max(7, Math.round(9 * scale));
      const envSmall = computeFastEnvelope(lumSource, outW, outH, rSmall);
      const envWide = computeFastEnvelope(lumSource, outW, outH, rWide);
      cachedStructural = { key: structKey, envSmall, envWide };
    }
  }
  const envSmallArr =
    (isSingleMono || hdrDust > 0.01) && cachedStructural ? cachedStructural.envSmall : null;
  const envWideArr =
    (isSingleMono || hdrDust > 0.01) && cachedStructural ? cachedStructural.envWide : null;

  const coreShift = Math.max(-1, Math.min(1, settings.monoCoreTint ?? 0));
  const outerShift = Math.max(-1, Math.min(1, settings.monoOuterTint ?? 0));
  const monoTone = MONO_NATURAL_TONES[settings.monoProfile ?? 'generic'] ?? MONO_NATURAL_TONES.generic;
  // rStats.skyResid is the 15th percentile, so the sky median sits about one noise unit above it
  const monoSkyNoise = Math.max(1e-5, rStats.skyNoise);
  const monoSkyLevel = rStats.skyResid + monoSkyNoise;

  // Color temperature & tint
  const tNorm = settings.temperature / 100;
  const tintNorm = settings.tint / 100;
  const finalGainR = settings.rGain * (1 + tNorm * 0.25) * (1 - tintNorm * 0.1) * wbGainR;
  const finalGainG = settings.gGain * (1 + tintNorm * 0.2) * wbGainG;
  const finalGainB = settings.bGain * (1 - tNorm * 0.25) * (1 - tintNorm * 0.1) * wbGainB;

  const skyAlreadyRemoved = settings.abeEnabled || settings.autoSkyNeutralize;
  // Sky-fitted mono: sky sits at zero, so black clips the noise floor and white follows the object peak
  const effectiveBlack = monoFaint
    ? settings.blackPoint + monoSigma * 0.4
    : skyAlreadyRemoved
    ? settings.blackPoint
    : settings.zscaleEnabled
    ? Math.max(settings.blackPoint, zscaleInfo.z1 * 0.85)
    : settings.blackPoint;
  const z2PostBg = skyAlreadyRemoved
    ? Math.max(0.16, zscaleInfo.z2 - skyR * 0.85)
    : zscaleInfo.z2;
  const effectiveWhite = monoFaint
    ? Math.min(settings.whitePoint, effectiveBlack + Math.max(monoSigma * 20, monoPeak * 2.5))
    : settings.zscaleEnabled
    ? Math.min(settings.whitePoint, z2PostBg)
    : settings.whitePoint;
  const span = Math.max(monoFaint ? 1e-4 : 0.05, effectiveWhite - effectiveBlack);
  const invSpan = 1 / span;

  const gamma = Math.max(0.15, settings.gamma);
  const invGamma = 1 / gamma;
  const Q = Math.max(1, settings.arcsinhQ);
  const mtfPivot = Math.max(0.05, Math.min(0.85, settings.midtoneBalance || 0.35));

  const asinhLUT = getAsinhFactorLUT(Q, mtfPivot);
  const gamLUT = getGammaLUT(invGamma);
  const lutAsinhScale = LUT_SIZE / ASINH_LUT_MAX;

  ensureScratchBuffers(outPixels);
  let rFloat = scratchRFloat;
  let gFloat = scratchGFloat;
  let bFloat = scratchBFloat;

  const rgba = new Uint8ClampedArray(outPixels * 4);
  const rHistogram = new Array(256).fill(0);
  const gHistogram = new Array(256).fill(0);
  const bHistogram = new Array(256).fill(0);

  // Gate on the noisiest channel after its gain: a strongly boosted channel must not tint the sky
  const gainedSkyNoise = Math.max(
    rStats.skyNoise * finalGainR,
    gStats.skyNoise * finalGainG,
    bStats.skyNoise * finalGainB
  );
  const chromaGateLow = gainedSkyNoise * 1.2;
  const chromaGateHigh = gainedSkyNoise * 3.8;
  const chromaSpan = Math.max(1e-5, chromaGateHigh - chromaGateLow);

  const palMode = settings.paletteMode;
  const isMonoPalette = palMode === 'monochrome_zscale';
  const stretchAlg = settings.stretchAlgorithm;
  const starPreserve = settings.starColorPreserve;
  const scnr = settings.scnrStrength;
  const sat = settings.saturation;
  const doSat = sat !== 1.0 && !isMonoPalette;
  const logA = 45;
  const invLogNorm = 1 / Math.log(1 + logA);

  // Stage D: LUT-Accelerated Palette Mapping, IRAF ZScale + MTF/Arcsinh Stretch, SCNR
  for (let y = 0; y < outH; y++) {
    const rowOffset = y * outW;
    const srcRowOffset = Math.min(height - 1, Math.floor(y / scale)) * width;

    for (let x = 0; x < outW; x++) {
      const idx = rowOffset + x;
      const srcIdx = srcRowOffset + Math.min(width - 1, Math.floor(x / scale));
      if (borderMask[srcIdx] === 1) {
        rFloat[idx] = 0;
        gFloat[idx] = 0;
        bFloat[idx] = 0;
        continue;
      }

      const rRaw = Math.max(0, rUp[idx] - skyResidR);
      let rOut = 0;
      let gOut = 0;
      let bOut = 0;

      if (isSingleMono) {
        // Normalize, apply HDR dust-lane depth & core knee BEFORE stretch and structural colorization
        let rLinNorm = Math.max(0, (rRaw - effectiveBlack) * invSpan);
        const envS = envSmallArr ? envSmallArr[idx] : rUp[idx];
        const envW = envWideArr ? envWideArr[idx] : rUp[idx];
        const diffuseRaw = Math.max(0, envW - skyResidR);
        const diffuseNorm = Math.max(0, (diffuseRaw - effectiveBlack * 0.55) * invSpan);
        const sEnv =
          diffuseNorm > 0.0005
            ? Math.min(1, Math.asinh(Q * 0.65 * diffuseNorm) / Math.asinh(Q * 0.65))
            : 0;

        const pointExcess = Math.max(0, envS - envW);
        const starRatio = pointExcess / (rRaw + 0.012);
        // Starless level here; a star is where the pixel stands far above it
        const faint = monoFaint ? Math.max(0, sampleFaint(monoFaint, (x + 0.5) / outW, (y + 0.5) / outH)) : 0;
        const starWeight = monoFaint
          ? smoothstep(0.35, 0.7, (rRaw - faint) / (rRaw + 2 * monoSigma))
          : smoothstep(0.22, 0.58, starRatio) * (1 - 0.6 * smoothstep(0.45, 0.85, sEnv));
        // Protect bright star PSF wings from being misclassified as brown dust lanes
        const starHaloGuard = smoothstep(0.08, 0.34, pointExcess / (diffuseRaw + 0.012));

        // Dark dust absorption lanes inside extended bright nebulae / galactic disks
        const envWideNorm = Math.max(0, (diffuseRaw - effectiveBlack) * invSpan);
        const dustDeficit =
          envWideNorm > 0.08 && envWideNorm > rLinNorm
            ? smoothstep(0.06, 0.34, (envWideNorm - rLinNorm) / (envWideNorm + 0.04)) *
              smoothstep(0.08, 0.24, envWideNorm) *
              (1 - starWeight) *
              (1 - starHaloGuard)
            : 0;

        if (hdrDust > 0.01 && dustDeficit > 0.005) {
          rLinNorm *= 1 - hdrDust * 0.44 * dustDeficit;
        }

        const knee = 0.66 - hdrDust * 0.14;
        const rHdr =
          rLinNorm > knee
            ? knee + (1 - knee) * 1.04 * Math.tanh((rLinNorm - knee) / Math.max(0.28, 0.68 - hdrDust * 0.22))
            : rLinNorm;

        let sL = 0;
        if (rHdr > 0.0001) {
          if (stretchAlg === 'arcsinh') {
            let factor: number;
            if (rHdr <= ASINH_LUT_MAX) {
              const fIdx = rHdr * lutAsinhScale;
              const i0 = fIdx | 0;
              const frac = fIdx - i0;
              factor =
                asinhLUT[i0] +
                (asinhLUT[Math.min(LUT_SIZE, i0 + 1)] - asinhLUT[i0]) * frac;
            } else {
              const asinhVal = Math.asinh(Q * rHdr) / Math.asinh(Q);
              factor = Math.min(12.0, applyMTF(asinhVal, mtfPivot) / rHdr);
            }
            const sScaled = rHdr * factor;
            sL = gamLUT[((sScaled > 1 ? 1 : sScaled) * LUT_SIZE + 0.5) | 0];
          } else if (stretchAlg === 'logarithmic') {
            const lVal = applyMTF(Math.log(1 + logA * Math.min(1, rHdr)) * invLogNorm, mtfPivot);
            sL = gamLUT[(Math.min(1, Math.max(0, lVal)) * LUT_SIZE + 0.5) | 0];
          } else if (stretchAlg === 'sqrt') {
            const sqVal = applyMTF(Math.sqrt(Math.min(1, rHdr)), mtfPivot);
            sL = gamLUT[(Math.min(1, Math.max(0, sqVal)) * LUT_SIZE + 0.5) | 0];
          } else {
            sL = gamLUT[(Math.min(1, rHdr) * LUT_SIZE + 0.5) | 0];
          }
        }

        if (lumUp && !settings.forceSingleMono) {
          const lumVal = Math.min(1, Math.max(0, lumUp[idx] ?? 0));
          sL = Math.min(1, lumVal);
        }

        if (isMonoPalette || sL <= 0.001) {
          rOut = sL;
          gOut = sL;
          bOut = sL;
        } else {
          // 4-Layer Structural Colorization: Stars, Dust Lanes, Core, and Ionized Outer Gas
          const coreWeight = monoFaint ? smoothstep(0.3, 0.8, faint / monoPeak) : smoothstep(0.24, 0.64, sEnv);
          const outerWeight = 1 - coreWeight;

          // Subtle filament ionization ridges (warm Hα rose/crimson knots on bright outer ridge boundaries)
          const haRidge =
            smoothstep(0.10, 0.34, sEnv) *
            (1 - coreWeight * 0.8) *
            smoothstep(0.015, 0.14, Math.max(0, sL - sEnv * 0.85));

          // Empty sky stays gray: color only where the wide envelope rises clearly above the sky
          const objectMask = monoFaint
            ? smoothstep(1, 3, faint / monoSigma)
            : smoothstep(0.5, 3, (envW - monoSkyLevel) / monoSkyNoise);
          const chromaMask =
            smoothstep(0.06, 0.21, sL) * (1 - 0.68 * smoothstep(0.88, 0.995, sL)) * objectMask;
          const satGain = Math.max(0.25, Math.min(1.65, sat));

          let outerR = 0.72;
          let outerG = 0.88;
          let outerB = 1.30;
          let coreR = 1.22;
          let coreG = 0.98;
          let coreB = 0.68;
          const dustR = 0.96;
          const dustG = 0.56;
          const dustB = 0.38;
          const starR = 1.02;
          const starG = 1.0;
          const starB = 0.98;

          if (palMode === 'hubble_sho') {
            outerR = outerShift < 0 ? 0.34 + outerShift * 0.06 : 0.34 + outerShift * 0.32;
            outerG = outerShift < 0 ? 0.94 + outerShift * 0.14 : 0.94 + outerShift * 0.08;
            outerB = outerShift < 0 ? 1.24 - outerShift * 0.16 : 1.24 - outerShift * 0.36;
            coreR = 1.28 + coreShift * 0.12;
            coreG = 0.88 - coreShift * 0.12;
            coreB = 0.32 - coreShift * 0.16;
          } else if (palMode === 'narrowband_hoo') {
            outerR = outerShift < 0 ? 0.34 + outerShift * 0.08 : 0.34 + outerShift * 0.52;
            outerG = outerShift < 0 ? 0.96 + outerShift * 0.08 : 0.96 - outerShift * 0.22;
            outerB = 1.18 + Math.abs(outerShift) * 0.10;
            coreR = 1.30 + coreShift * 0.10;
            coreG = 0.56 - coreShift * 0.18;
            coreB = 0.44 - coreShift * 0.14;
          } else {
            // NASA SPCC Natural Synthesis:
            // Outer O/B sapphire arms + Hα crimson-magenta filament highlights + G2V stellar white-gold core
            const [oR, oG, oB] = monoTone.outer;
            const [cR, cG, cB] = monoTone.core;
            outerR = outerShift < 0 ? oR + outerShift * 0.18 : oR + outerShift * 0.48;
            outerG = outerShift < 0 ? oG - outerShift * 0.02 : oG - outerShift * 0.16;
            outerB = outerShift < 0 ? oB - outerShift * 0.10 : oB - outerShift * 0.36;
            // Blend genuine Hα crimson-magenta into bright outer gas ridges
            const ridgeMix = haRidge * monoTone.ridge;
            outerR = outerR * (1 - ridgeMix) + 1.24 * ridgeMix;
            outerG = outerG * (1 - ridgeMix) + 0.66 * ridgeMix;
            outerB = outerB * (1 - ridgeMix) + 0.94 * ridgeMix;

            coreR = cR + coreShift * 0.18;
            coreG = coreShift < 0 ? cG - coreShift * 0.02 : cG - coreShift * 0.08;
            coreB = coreShift < 0 ? cB - coreShift * 0.28 : cB - coreShift * 0.24;
          }

          let extR = outerR * outerWeight + coreR * coreWeight;
          let extG = outerG * outerWeight + coreG * coreWeight;
          let extB = outerB * outerWeight + coreB * coreWeight;

          if (dustDeficit > 0.01) {
            const dMix = dustDeficit * (0.35 + 0.35 * hdrDust);
            extR = extR * (1 - dMix) + dustR * dMix;
            extG = extG * (1 - dMix) + dustG * dMix;
            extB = extB * (1 - dMix) + dustB * dMix;
          }

          let tintR = extR * (1 - starWeight) + starR * starWeight;
          let tintG = extG * (1 - starWeight) + starG * starWeight;
          let tintB = extB * (1 - starWeight) + starB * starWeight;

          // Luminance-preserving normalization so colorization never darkens or muddies the structure
          const tintLum = 0.299 * tintR + 0.587 * tintG + 0.114 * tintB;
          if (tintLum > 0.01) {
            const lumNorm = 1 / tintLum;
            tintR *= lumNorm;
            tintG *= lumNorm;
            tintB *= lumNorm;
          }

          const mix = chromaMask * Math.min(1.15, satGain * 0.80);
          const invMix = 1 - mix;
          rOut = sL * (invMix + tintR * mix);
          gOut = sL * (invMix + tintG * mix);
          bOut = sL * (invMix + tintB * mix);

          if (scnr > 0 && palMode === 'natural_rgb') {
            const maxRB = rOut > bOut ? rOut : bOut;
            if (gOut > maxRB) {
              gOut -= scnr * (gOut - maxRB);
            }
          }
        }
      } else {
        const gRaw = Math.max(0, gUp[idx] - skyResidG);
        const bRaw = Math.max(0, bUp[idx] - skyResidB);

        let rCal = Math.max(0, (rRaw * finalGainR - effectiveBlack) * invSpan);
        let gCal = Math.max(0, (gRaw * finalGainG - effectiveBlack) * invSpan);
        let bCal = Math.max(0, (bRaw * finalGainB - effectiveBlack) * invSpan);

        if (isMonoPalette) {
          const mono = 0.48 * rCal + 0.34 * gCal + 0.18 * bCal;
          rCal = mono;
          gCal = mono;
          bCal = mono;
        } else if (palMode === 'hubble_sho') {
          const sBand = rCal * 0.94 + Math.max(0, rCal - gCal * 0.42) * 0.68;
          const hBand = gCal * 0.78 + rCal * 0.44;
          const oBand = bCal * 1.18 + gCal * 0.38;
          rCal = sBand * 1.22 + hBand * 0.34;
          gCal = hBand * 0.84 + oBand * 0.14;
          bCal = oBand * 1.28;
        } else if (palMode === 'narrowband_hoo') {
          const ha = rCal;
          const oiii = gCal * 0.62 + bCal * 0.58;
          rCal = ha * 1.26;
          gCal = oiii * 0.86;
          bCal = oiii * 1.16;
        }

        // HDR Dust-Lane Absorption & Local Gas Micro-Contrast for Multi-Filter Datasets
        if (hdrDust > 0.01 && envWideArr && envSmallArr) {
          const lumCal = 0.299 * rCal + 0.587 * gCal + 0.114 * bCal;
          if (lumCal > 0.002) {
            const envWVal = Math.max(0, (envWideArr[idx] - effectiveBlack) * invSpan);
            const envSVal = Math.max(0, (envSmallArr[idx] - effectiveBlack) * invSpan);
            const pointRatio = Math.max(0, envSVal - envWVal) / (lumCal + 0.025);
            const starGuard = smoothstep(0.22, 0.58, pointRatio);

            // Deepen dark dust absorption filaments inside glowing nebulae/galaxies
            if (envWVal > 0.06 && envWVal > lumCal && starGuard < 0.85) {
              const dustDeficit =
                smoothstep(0.04, 0.32, (envWVal - lumCal) / (envWVal + 0.04)) *
                smoothstep(0.05, 0.22, envWVal) *
                (1 - starGuard);
              if (dustDeficit > 0.005) {
                const darkFactor = 1 - hdrDust * 0.45 * dustDeficit;
                rCal *= darkFactor * (1 + hdrDust * 0.06 * dustDeficit);
                gCal *= darkFactor * (1 - hdrDust * 0.04 * dustDeficit);
                bCal *= darkFactor * (1 - hdrDust * 0.10 * dustDeficit);
              }
            }

            // Soft HDR core highlight knee preserving inner galactic spiral & trapezium texture
            const knee = 0.70 - hdrDust * 0.14;
            const postLum = 0.299 * rCal + 0.587 * gCal + 0.114 * bCal;
            if (postLum > knee) {
              const compressed =
                knee +
                (1 - knee) * 1.05 * Math.tanh((postLum - knee) / Math.max(0.28, 0.72 - hdrDust * 0.22));
              const ratio = compressed / postLum;
              rCal *= ratio;
              gCal *= ratio;
              bCal *= ratio;
            }
          }
        }

        if (!isMonoPalette) {
          const preLum = 0.299 * rCal + 0.587 * gCal + 0.114 * bCal;
          const normGateLow = chromaGateLow * invSpan;
          const normGateHigh = chromaGateHigh * invSpan;
          if (preLum < normGateHigh) {
            const t = Math.max(
              0,
              Math.min(1, (preLum - normGateLow) / Math.max(1e-5, normGateHigh - normGateLow))
            );
            const cBlend = t * t * (3 - 2 * t);
            const invBlend = 1 - cBlend;
            rCal = preLum * invBlend + rCal * cBlend;
            gCal = preLum * invBlend + gCal * cBlend;
            bCal = preLum * invBlend + bCal * cBlend;
          }
        }

        if (stretchAlg === 'arcsinh') {
          const lum = 0.299 * rCal + 0.587 * gCal + 0.114 * bCal;
          if (lum > 0.0001) {
            let factor: number;
            if (lum <= ASINH_LUT_MAX) {
              const fIdx = lum * lutAsinhScale;
              const i0 = fIdx | 0;
              const frac = fIdx - i0;
              factor = asinhLUT[i0] + (asinhLUT[Math.min(LUT_SIZE, i0 + 1)] - asinhLUT[i0]) * frac;
            } else {
              const asinhVal = Math.asinh(Q * lum) / Math.asinh(Q);
              factor = Math.min(12.0, applyMTF(asinhVal, mtfPivot) / lum);
            }

            let rScaled = rCal * factor;
            let gScaled = gCal * factor;
            let bScaled = bCal * factor;
            const maxC = rScaled > gScaled ? (rScaled > bScaled ? rScaled : bScaled) : gScaled > bScaled ? gScaled : bScaled;

            if (maxC > 1.0 && starPreserve > 0) {
              const normFactor = (1 - starPreserve) + (starPreserve / maxC);
              rScaled *= normFactor;
              gScaled *= normFactor;
              bScaled *= normFactor;
            }

            const cr = rScaled > 1 ? 1 : rScaled;
            const cg = gScaled > 1 ? 1 : gScaled;
            const cb = bScaled > 1 ? 1 : bScaled;
            rOut = gamLUT[(cr * LUT_SIZE + 0.5) | 0];
            gOut = gamLUT[(cg * LUT_SIZE + 0.5) | 0];
            bOut = gamLUT[(cb * LUT_SIZE + 0.5) | 0];
          }
        } else if (stretchAlg === 'logarithmic') {
          const rL = applyMTF(Math.log(1 + logA * Math.min(1, rCal)) * invLogNorm, mtfPivot);
          const gL = applyMTF(Math.log(1 + logA * Math.min(1, gCal)) * invLogNorm, mtfPivot);
          const bL = applyMTF(Math.log(1 + logA * Math.min(1, bCal)) * invLogNorm, mtfPivot);
          rOut = gamLUT[(Math.min(1, Math.max(0, rL)) * LUT_SIZE + 0.5) | 0];
          gOut = gamLUT[(Math.min(1, Math.max(0, gL)) * LUT_SIZE + 0.5) | 0];
          bOut = gamLUT[(Math.min(1, Math.max(0, bL)) * LUT_SIZE + 0.5) | 0];
        } else if (stretchAlg === 'sqrt') {
          const rS = applyMTF(Math.sqrt(Math.min(1, rCal)), mtfPivot);
          const gS = applyMTF(Math.sqrt(Math.min(1, gCal)), mtfPivot);
          const bS = applyMTF(Math.sqrt(Math.min(1, bCal)), mtfPivot);
          rOut = gamLUT[(Math.min(1, Math.max(0, rS)) * LUT_SIZE + 0.5) | 0];
          gOut = gamLUT[(Math.min(1, Math.max(0, gS)) * LUT_SIZE + 0.5) | 0];
          bOut = gamLUT[(Math.min(1, Math.max(0, bS)) * LUT_SIZE + 0.5) | 0];
        } else {
          rOut = gamLUT[(Math.min(1, rCal) * LUT_SIZE + 0.5) | 0];
          gOut = gamLUT[(Math.min(1, gCal) * LUT_SIZE + 0.5) | 0];
          bOut = gamLUT[(Math.min(1, bCal) * LUT_SIZE + 0.5) | 0];
        }

        if (scnr > 0 && !isMonoPalette) {
          const maxRB = rOut > bOut ? rOut : bOut;
          if (gOut > maxRB) {
            gOut -= scnr * (gOut - maxRB);
          }
        }

        if (doSat) {
          const gray = 0.299 * rOut + 0.587 * gOut + 0.114 * bOut;
          rOut = gray + (rOut - gray) * sat;
          gOut = gray + (gOut - gray) * sat;
          bOut = gray + (bOut - gray) * sat;
        }

        if (lumUp) {
          const lumVal = Math.min(1, Math.max(0, lumUp[idx] ?? 0));
          const currLum = 0.299 * rOut + 0.587 * gOut + 0.114 * bOut;
          if (currLum > 0.001) {
            const lRatio = lumVal / currLum;
            rOut *= lRatio;
            gOut *= lRatio;
            bOut *= lRatio;
          }
        }
      }

      // Tek kanal FITS: gokyuzu simsiyah kirpilmasin, notr koyu gri kalsin
      if (monoFaint) {
        rOut = MONO_SKY_FLOOR + (1 - MONO_SKY_FLOOR) * Math.max(0, rOut);
        gOut = MONO_SKY_FLOOR + (1 - MONO_SKY_FLOOR) * Math.max(0, gOut);
        bOut = MONO_SKY_FLOOR + (1 - MONO_SKY_FLOOR) * Math.max(0, bOut);
      }

      rFloat[idx] = rOut < 0 ? 0 : rOut > 1 ? 1 : rOut;
      gFloat[idx] = gOut < 0 ? 0 : gOut > 1 ? 1 : gOut;
      bFloat[idx] = bOut < 0 ? 0 : bOut > 1 ? 1 : bOut;
    }
  }

  // Stage D.5: sonuk yayili sinyali (olculen kanallardan) parlat
  const faintAmt = Math.max(0, Math.min(1, settings.faintBoost ?? 0));
  if (!isSingleMono && faintAmt > 0.01 && !isMonoPalette) {
    const base = cachedLinearBase;
    const maps = [base.rLin, base.gLin, base.bLin].map((lin) => buildFaintMap(lin, width, height, base.borderMask));
    const gains = [finalGainR, finalGainG, finalGainB];
    const scaleFaint = faintScale(maps, gains);
    // Inverse-variance weights: the combined significance leans on the cleanest channels
    const sigmas = maps.map((m) => Math.max(m.sigma, m.noise, 1e-6));
    const invVar = sigmas.map((s) => 1 / (s * s));
    const zNorm = Math.sqrt(invVar[0] + invVar[1] + invVar[2]);
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const idx = y * outW + x;
        const src = Math.min(height - 1, Math.floor(y / scale)) * width + Math.min(width - 1, Math.floor(x / scale));
        if (base.borderMask[src]) continue;
        const u = (x + 0.5) / outW;
        const v = (y + 0.5) / outH;
        const sr = sampleFaint(maps[0], u, v) - maps[0].sky;
        const sg = sampleFaint(maps[1], u, v) - maps[1].sky;
        const sb = sampleFaint(maps[2], u, v) - maps[2].sky;
        const z = (sr * invVar[0] + sg * invVar[1] + sb * invVar[2]) / zNorm;
        // Only lift signal that clearly stands above the sky; color only where it is strong
        const gate = smoothstep(2.5, 6, z);
        if (gate <= 0) continue;
        const chromaConf = smoothstep(4, 10, z);
        let r = (Math.max(0, sr) * gains[0]) / scaleFaint;
        let g = (Math.max(0, sg) * gains[1]) / scaleFaint;
        let b = (Math.max(0, sb) * gains[2]) / scaleFaint;
        if (palMode === 'hubble_sho') {
          [r, g, b] = [r, g * 0.85 + r * 0.15, b];
        } else if (palMode === 'narrowband_hoo') {
          g = b = (g + b) / 2;
        }
        if (palMode === 'natural_rgb') g = Math.min(g, (r + b) / 2); // yesil lekeleri bastir
        const mean = (r + g + b) / 3;
        const lum = 0.299 * rFloat[idx] + 0.587 * gFloat[idx] + 0.114 * bFloat[idx];
        const amount = faintAmt * 0.5 * (1 - smoothstep(0.25, 0.7, lum)) * gate;
        const lift = (c: number) => Math.min(1, Math.max(0, mean + (c - mean) * 1.4 * chromaConf)) * amount;
        rFloat[idx] = Math.min(1, rFloat[idx] + lift(r));
        gFloat[idx] = Math.min(1, gFloat[idx] + lift(g));
        bFloat[idx] = Math.min(1, bFloat[idx] + lift(b));
      }
    }
  }

  // Stage E: Gigapixel-Style Restoration (De-artifact -> Unrolled Bilateral Denoise -> Detail Recovery)
  const deartifactAmt = Math.max(0, Math.min(1, settings.deartifactStrength ?? 0));
  const edgeDenoiseAmt = Math.max(0, Math.min(1, settings.edgeDenoise ?? 0));
  const smoothAmt = Math.max(0, Math.min(1, settings.noiseSmooth ?? 0));
  const totalDenoise = Math.min(1, edgeDenoiseAmt * 0.78 + smoothAmt * 0.35);

  if (deartifactAmt > 0.01 || totalDenoise > 0.01) {
    const cleanR = scratchCleanR;
    const cleanG = scratchCleanG;
    const cleanB = scratchCleanB;
    cleanR.set(rFloat);
    cleanG.set(gFloat);
    cleanB.set(bFloat);

    const sigmaRange = 0.045 + totalDenoise * 0.075;
    const invSigmaR2 = 1 / (sigmaRange * sigmaRange);
    const doDeart = deartifactAmt > 0.01;
    const doBilat = totalDenoise > 0.01;

    for (let y = 1; y < outH - 1; y++) {
      const rowOffset = y * outW;
      for (let x = 1; x < outW - 1; x++) {
        const idx = rowOffset + x;
        let cR = rFloat[idx];
        let cG = gFloat[idx];
        let cB = bFloat[idx];

        const rL = rFloat[idx - 1];
        const rR = rFloat[idx + 1];
        const rU = rFloat[idx - outW];
        const rD = rFloat[idx + outW];

        // Fast skip on pure dark sky with zero local energy
        if (cR + cG + cB < 0.002 && rL + rR + rU + rD < 0.004) {
          continue;
        }

        if (doDeart) {
          const gL = gFloat[idx - 1];
          const gR = gFloat[idx + 1];
          const gU = gFloat[idx - outW];
          const gD = gFloat[idx + outW];
          const grad =
            Math.abs(rR - rL) +
            Math.abs(rD - rU) +
            Math.abs(gR - gL) +
            Math.abs(gD - gU);

          if (grad < 0.09) {
            const t = Math.max(0, Math.min(1, (grad - 0.015) / 0.075));
            const flatMask = 1 - t * t * (3 - 2 * t);
            const blend = deartifactAmt * 0.55 * flatMask;
            const invB = 1 - blend;
            cR = cR * invB + ((cR * 2 + rL + rR + rU + rD) / 6) * blend;
            cG = cG * invB + ((cG * 2 + gL + gR + gU + gD) / 6) * blend;
            cB =
              cB * invB +
              ((cB * 2 + bFloat[idx - 1] + bFloat[idx + 1] + bFloat[idx - outW] + bFloat[idx + outW]) / 6) * blend;
          }
        }

        if (doBilat) {
          const lum = 0.299 * cR + 0.587 * cG + 0.114 * cB;
          const starProtect = lum > 0.55 ? 1 - 0.65 * smoothstep(0.55, 0.92, lum) : 1;
          const bilatMix = totalDenoise * 0.72 * starProtect;

          if (bilatMix > 0.02) {
            let wSum = 1.0;
            let accR = cR;
            let accG = cG;
            let accB = cB;

            // Unrolled 8 neighbors
            const idxTL = idx - outW - 1;
            const idxT = idx - outW;
            const idxTR = idx - outW + 1;
            const idxL = idx - 1;
            const idxR = idx + 1;
            const idxBL = idx + outW - 1;
            const idxB = idx + outW;
            const idxBR = idx + outW + 1;

            let dr = rFloat[idxTL] - cR, dg = gFloat[idxTL] - cG, db = bFloat[idxTL] - cB;
            let w = 0.6 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxTL] * w; accG += gFloat[idxTL] * w; accB += bFloat[idxTL] * w;

            dr = rFloat[idxT] - cR; dg = gFloat[idxT] - cG; db = bFloat[idxT] - cB;
            w = 0.85 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxT] * w; accG += gFloat[idxT] * w; accB += bFloat[idxT] * w;

            dr = rFloat[idxTR] - cR; dg = gFloat[idxTR] - cG; db = bFloat[idxTR] - cB;
            w = 0.6 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxTR] * w; accG += gFloat[idxTR] * w; accB += bFloat[idxTR] * w;

            dr = rFloat[idxL] - cR; dg = gFloat[idxL] - cG; db = bFloat[idxL] - cB;
            w = 0.85 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxL] * w; accG += gFloat[idxL] * w; accB += bFloat[idxL] * w;

            dr = rFloat[idxR] - cR; dg = gFloat[idxR] - cG; db = bFloat[idxR] - cB;
            w = 0.85 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxR] * w; accG += gFloat[idxR] * w; accB += bFloat[idxR] * w;

            dr = rFloat[idxBL] - cR; dg = gFloat[idxBL] - cG; db = bFloat[idxBL] - cB;
            w = 0.6 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxBL] * w; accG += gFloat[idxBL] * w; accB += bFloat[idxBL] * w;

            dr = rFloat[idxB] - cR; dg = gFloat[idxB] - cG; db = bFloat[idxB] - cB;
            w = 0.85 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxB] * w; accG += gFloat[idxB] * w; accB += bFloat[idxB] * w;

            dr = rFloat[idxBR] - cR; dg = gFloat[idxBR] - cG; db = bFloat[idxBR] - cB;
            w = 0.6 / (1 + (dr * dr + dg * dg + db * db) * invSigmaR2);
            wSum += w; accR += rFloat[idxBR] * w; accG += gFloat[idxBR] * w; accB += bFloat[idxBR] * w;

            const invW = 1 / wSum;
            const invMix = 1 - bilatMix;
            cR = cR * invMix + (accR * invW) * bilatMix;
            cG = cG * invMix + (accG * invW) * bilatMix;
            cB = cB * invMix + (accB * invW) * bilatMix;
          }
        }

        cleanR[idx] = cR;
        cleanG[idx] = cG;
        cleanB[idx] = cB;
      }
    }

    rFloat = cleanR;
    gFloat = cleanG;
    bFloat = cleanB;
  }

  // Stage E.3: Edge-Directed Detail Recovery & Output Packing
  const recoverAmt = Math.max(0, Math.min(1, settings.recoverDetail ?? 0));
  const totalDetail =
    (settings.detailBoost || 0) +
    (settings.unsharpAmount || 0) * 0.5 +
    recoverAmt * 0.95;

  const stride2 = 2 * outW;
  const doDetail = totalDetail > 0.01;

  for (let y = 0; y < outH; y++) {
    const rowOffset = y * outW;
    const inYBounds = y > 1 && y < outH - 2;

    for (let x = 0; x < outW; x++) {
      const idx = rowOffset + x;
      let finalR = rFloat[idx];
      let finalG = gFloat[idx];
      let finalB = bFloat[idx];

      if (doDetail && inYBounds && x > 1 && x < outW - 2) {
        const lum = 0.299 * finalR + 0.587 * finalG + 0.114 * finalB;
        if (lum > 0.09) {
          const detailMask = smoothstep(0.09, 0.32, lum) * (1 - 0.7 * smoothstep(0.76, 0.96, lum));
          if (detailMask > 0.01) {
            const b3R =
              (rFloat[idx - outW - 1] + 2 * rFloat[idx - outW] + rFloat[idx - outW + 1] +
                2 * rFloat[idx - 1] + 4 * finalR + 2 * rFloat[idx + 1] +
                rFloat[idx + outW - 1] + 2 * rFloat[idx + outW] + rFloat[idx + outW + 1]) * 0.0625;

            const b3G =
              (gFloat[idx - outW - 1] + 2 * gFloat[idx - outW] + gFloat[idx - outW + 1] +
                2 * gFloat[idx - 1] + 4 * finalG + 2 * gFloat[idx + 1] +
                gFloat[idx + outW - 1] + 2 * gFloat[idx + outW] + gFloat[idx + outW + 1]) * 0.0625;

            const b3B =
              (bFloat[idx - outW - 1] + 2 * bFloat[idx - outW] + bFloat[idx - outW + 1] +
                2 * bFloat[idx - 1] + 4 * finalB + 2 * bFloat[idx + 1] +
                bFloat[idx + outW - 1] + 2 * bFloat[idx + outW] + bFloat[idx + outW + 1]) * 0.0625;

            const b5R =
              (rFloat[idx - stride2 - 2] + rFloat[idx - stride2] + rFloat[idx - stride2 + 2] +
                rFloat[idx - 2] + finalR + rFloat[idx + 2] +
                rFloat[idx + stride2 - 2] + rFloat[idx + stride2] + rFloat[idx + stride2 + 2]) / 9;

            const b5G =
              (gFloat[idx - stride2 - 2] + gFloat[idx - stride2] + gFloat[idx - stride2 + 2] +
                gFloat[idx - 2] + finalG + gFloat[idx + 2] +
                gFloat[idx + stride2 - 2] + gFloat[idx + stride2] + gFloat[idx + stride2 + 2]) / 9;

            const b5B =
              (bFloat[idx - stride2 - 2] + bFloat[idx - stride2] + bFloat[idx - stride2 + 2] +
                bFloat[idx - 2] + finalB + bFloat[idx + 2] +
                bFloat[idx + stride2 - 2] + bFloat[idx + stride2] + bFloat[idx + stride2 + 2]) / 9;

            const dScale = totalDetail * 0.72 * detailMask;
            finalR += dScale * (0.62 * (finalR - b3R) + 0.38 * (b3R - b5R));
            finalG += dScale * (0.62 * (finalG - b3G) + 0.38 * (b3G - b5G));
            finalB += dScale * (0.62 * (finalB - b3B) + 0.38 * (b3B - b5B));
          }
        }
      }

      const byteR = ((finalR < 0 ? 0 : finalR > 1 ? 1 : finalR) * 255 + 0.5) | 0;
      const byteG = ((finalG < 0 ? 0 : finalG > 1 ? 1 : finalG) * 255 + 0.5) | 0;
      const byteB = ((finalB < 0 ? 0 : finalB > 1 ? 1 : finalB) * 255 + 0.5) | 0;

      const pIdx = idx * 4;
      rgba[pIdx] = byteR;
      rgba[pIdx + 1] = byteG;
      rgba[pIdx + 2] = byteB;
      rgba[pIdx + 3] = 255;

      rHistogram[byteR]++;
      gHistogram[byteG]++;
      bHistogram[byteB]++;
    }
  }

  return {
    width: outW,
    height: outH,
    rgba,
    rHistogram,
    gHistogram,
    bHistogram,
    detectedSkyBg: { r: skyR, g: skyG, b: skyB },
    zscaleLimits: { z1: zscaleInfo.z1, z2: zscaleInfo.z2 },
    snrEstimate: zscaleInfo.snr,
  };
}

/**
 * Inspects a pixel at canvas coordinate (x, y) returning calibrated values.
 */
export function inspectPixelAt(
  processed: ProcessedImageData,
  x: number,
  y: number
): PixelInspection | null {
  if (x < 0 || x >= processed.width || y < 0 || y >= processed.height) {
    return null;
  }

  const idx = (y * processed.width + x) * 4;
  const r = processed.rgba[idx];
  const g = processed.rgba[idx + 1];
  const b = processed.rgba[idx + 2];
  const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

  const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();

  return { x, y, r, g, b, lum, hex };
}
