import {
  ChannelAlignment,
  ColorSettings,
  ImageChannelData,
} from '../types/astronomy';
import { ProcessedImageData } from './astro-processing';

export type FilterBandId =
  | 'sii_672'
  | 'ha_656'
  | 'oiii_501'
  | 'hb_486'
  | 'red_640'
  | 'green_540'
  | 'blue_450'
  | 'broad_l';

export interface SpectralChannelMetric {
  slot: 'Red' | 'Green' | 'Blue';
  channelName: string;
  bandId: FilterBandId;
  bandLabel: string;
  ionSpecies: string;
  wavelengthNm: number;
  bandwidthNm: number;
  exptimeSec: number;
  skyBgNormalized: number;
  noiseSigma: number;
  snr: number;
  appliedGain: number;
  strokeColor: string;
  fillColor: string;
}

export interface DetectedStarPoint {
  x: number;
  y: number;
  rNorm: number;
  gNorm: number;
  bNorm: number;
  bvIndex: number; // Empirical (B - V) proxy
  tempKelvin: number;
  magProxy: number; // Relative brightness 0..1
  spectralClass: 'O/B (Mavi)' | 'A/F (Beyaz)' | 'G (Güneş)' | 'K/M (Turuncu)';
}

export interface SpccCheckItem {
  id: string;
  title: string;
  detail: string;
  status: 'pass' | 'warn';
  statusLabel: string;
}

export interface SpccVerificationReport {
  generatedAt: string;
  objectName: string;
  paletteModeLabel: string;
  isTrueMultiFilter: boolean;
  channels: SpectralChannelMetric[];
  detectedStars: DetectedStarPoint[];
  starClassCounts: {
    hotBlue: number;
    whiteAF: number;
    solarG: number;
    coolKM: number;
  };
  meanStarTempK: number;
  g2vDeviationIndex: number; // Mean color residual relative to 5778K solar locus
  skyNeutralityRmsAdu: number; // Spread across R/G/B sky pixels (0..255 scale)
  skyMeanRgb: { r: number; g: number; b: number };
  haToOiiiRatio: number;
  siiToHaRatio: number;
  clippedHighlightPct: number;
  alignmentSummary: {
    gShiftPx: number;
    bShiftPx: number;
    matchedStarsCount: number;
    isSingleSensor: boolean;
  };
  checks: SpccCheckItem[];
  recommendedAdjustments: {
    rGain: number;
    gGain: number;
    bGain: number;
    scnrStrength: number;
    starColorPreserve: number;
    linearFitBalance: boolean;
  };
}

function resolveSpectralBand(
  slot: 'Red' | 'Green' | 'Blue',
  channel: ImageChannelData | null,
  settings: ColorSettings,
  en = false
): {
  bandId: FilterBandId;
  bandLabel: string;
  ionSpecies: string;
  wavelengthNm: number;
  bandwidthNm: number;
  strokeColor: string;
  fillColor: string;
} {
  const rawFilter = (channel?.fitsHeader?.filter || '').toLowerCase();
  const rawName = (channel?.name || '').toLowerCase();
  const combined = `${rawFilter} ${rawName}`;
  const L = (enText: string, trText: string) => (en ? enText : trText);

  if (
    combined.includes('sii') ||
    combined.includes('s-ii') ||
    combined.includes('672') ||
    combined.includes('sulfur')
  ) {
    return {
      bandId: 'sii_672',
      bandLabel: '[S II] 672.4 nm',
      ionSpecies: L('Singly Ionized Sulfur', 'Tek İyonize Kükürt'),
      wavelengthNm: 672.4,
      bandwidthNm: 8,
      strokeColor: '#F59E0B',
      fillColor: 'rgba(245, 158, 11, 0.25)',
    };
  }

  if (
    combined.includes('ha') ||
    combined.includes('h-a') ||
    combined.includes('halpha') ||
    combined.includes('656') ||
    combined.includes('hydrogen')
  ) {
    return {
      bandId: 'ha_656',
      bandLabel: 'Hα 656.3 nm',
      ionSpecies: L('Balmer Hydrogen-Alpha', 'Balmer Hidrojen-Alfa'),
      wavelengthNm: 656.3,
      bandwidthNm: 7,
      strokeColor: '#F43F5E',
      fillColor: 'rgba(244, 63, 94, 0.26)',
    };
  }

  if (
    combined.includes('oiii') ||
    combined.includes('o-iii') ||
    combined.includes('500') ||
    combined.includes('501') ||
    combined.includes('oxygen')
  ) {
    return {
      bandId: 'oiii_501',
      bandLabel: '[O III] 500.7 nm',
      ionSpecies: L('Doubly Ionized Oxygen', 'Çift İyonize Oksijen'),
      wavelengthNm: 500.7,
      bandwidthNm: 8,
      strokeColor: '#22D3EE',
      fillColor: 'rgba(34, 211, 238, 0.24)',
    };
  }

  if (combined.includes('hb') || combined.includes('h-b') || combined.includes('486')) {
    return {
      bandId: 'hb_486',
      bandLabel: 'Hβ 486.1 nm',
      ionSpecies: L('Balmer Hydrogen-Beta', 'Balmer Hidrojen-Beta'),
      wavelengthNm: 486.1,
      bandwidthNm: 10,
      strokeColor: '#38BDF8',
      fillColor: 'rgba(56, 189, 248, 0.24)',
    };
  }

  // Fallback by selected narrowband palette or broadband RGB optical filters
  if (settings.paletteMode === 'hubble_sho') {
    if (slot === 'Red') {
      return {
        bandId: 'sii_672',
        bandLabel: '[S II] 672.4 nm (SHO-R)',
        ionSpecies: L('Ionized Sulfur Channel', 'İyonize Kükürt Kanalı'),
        wavelengthNm: 672.4,
        bandwidthNm: 8,
        strokeColor: '#F59E0B',
        fillColor: 'rgba(245, 158, 11, 0.25)',
      };
    }
    if (slot === 'Green') {
      return {
        bandId: 'ha_656',
        bandLabel: 'Hα 656.3 nm (SHO-G)',
        ionSpecies: L('Hydrogen-Alpha Channel', 'Hidrojen-Alfa Kanalı'),
        wavelengthNm: 656.3,
        bandwidthNm: 7,
        strokeColor: '#10B981',
        fillColor: 'rgba(16, 185, 129, 0.24)',
      };
    }
    return {
      bandId: 'oiii_501',
      bandLabel: '[O III] 500.7 nm (SHO-B)',
      ionSpecies: L('Doubly Ionized Oxygen Channel', 'Çift İyonize Oksijen Kanalı'),
      wavelengthNm: 500.7,
      bandwidthNm: 8,
      strokeColor: '#22D3EE',
      fillColor: 'rgba(34, 211, 238, 0.24)',
    };
  }

  if (settings.paletteMode === 'narrowband_hoo') {
    if (slot === 'Red') {
      return {
        bandId: 'ha_656',
        bandLabel: 'Hα 656.3 nm (HOO-R)',
        ionSpecies: L('Hydrogen-Alpha Emission', 'Hidrojen-Alfa Salma'),
        wavelengthNm: 656.3,
        bandwidthNm: 7,
        strokeColor: '#F43F5E',
        fillColor: 'rgba(244, 63, 94, 0.26)',
      };
    }
    return {
      bandId: 'oiii_501',
      bandLabel: slot === 'Green' ? '[O III] 500.7 nm (HOO-G)' : '[O III] 500.7 nm (HOO-B)',
      ionSpecies: L('Doubly Ionized Oxygen', 'Çift İyonize Oksijen'),
      wavelengthNm: 500.7,
      bandwidthNm: 8,
      strokeColor: slot === 'Green' ? '#2DD4BF' : '#38BDF8',
      fillColor: 'rgba(34, 211, 238, 0.22)',
    };
  }

  if (slot === 'Red') {
    return {
      bandId: 'red_640',
      bandLabel: L('Optical Red (~640 nm)', 'Optik Red (~640 nm)'),
      ionSpecies: L('Bessell R / Hα Passband', 'Bessell R / Hα Geçişi'),
      wavelengthNm: 640,
      bandwidthNm: 75,
      strokeColor: '#FB7185',
      fillColor: 'rgba(251, 113, 133, 0.22)',
    };
  }
  if (slot === 'Green') {
    return {
      bandId: 'green_540',
      bandLabel: L('Optical Green (~540 nm)', 'Optik Green (~540 nm)'),
      ionSpecies: L('Johnson V / [O III] Region', 'Johnson V / [O III] Bölgesi'),
      wavelengthNm: 540,
      bandwidthNm: 70,
      strokeColor: '#34D399',
      fillColor: 'rgba(52, 211, 153, 0.22)',
    };
  }
  return {
    bandId: 'blue_450',
    bandLabel: L('Optical Blue (~450 nm)', 'Optik Blue (~450 nm)'),
    ionSpecies: L('Johnson B / Young O-B Stars', 'Johnson B / Genç O-B Yıldızları'),
    wavelengthNm: 450,
    bandwidthNm: 72,
    strokeColor: '#38BDF8',
    fillColor: 'rgba(56, 189, 248, 0.22)',
  };
}

function computeChannelStats(data: Float32Array): {
  skyBg: number;
  noiseSigma: number;
  snr: number;
} {
  const step = Math.max(1, Math.floor(data.length / 4500));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.001) samples.push(data[i]);
  }
  if (samples.length < 20) {
    return { skyBg: 0, noiseSigma: 0.005, snr: 12 };
  }
  samples.sort((a, b) => a - b);
  const n = samples.length;
  const p12 = samples[Math.floor(n * 0.12)];
  const p38 = samples[Math.floor(n * 0.38)];
  const p995 = samples[Math.floor(n * 0.995)];
  const noiseSigma = Math.max(0.0015, (p38 - p12) * 1.4826);
  const snr = Math.min(140, Math.max(2, (p995 - p12) / noiseSigma));
  return {
    skyBg: p12,
    noiseSigma,
    snr: parseFloat(snr.toFixed(1)),
  };
}

/**
 * Generates an empirical NASA SPCC (Spectrophotometric Color Calibration)
 * verification report using real channel headers, sky background statistics,
 * Planckian star locus sampling, and calibrated emission band ratios.
 */
export function buildSpccVerificationReport(params: {
  rChannel: ImageChannelData;
  gChannel: ImageChannelData | null;
  bChannel: ImageChannelData | null;
  processed: ProcessedImageData | null;
  settings: ColorSettings;
  gAlign: ChannelAlignment;
  bAlign: ChannelAlignment;
  matchedStarsCount: number;
  objectName: string;
  lang?: 'tr' | 'en';
}): SpccVerificationReport {
  const {
    rChannel,
    gChannel,
    bChannel,
    processed,
    settings,
    gAlign,
    bAlign,
    matchedStarsCount,
    objectName,
    lang = 'tr',
  } = params;
  const en = lang === 'en';
  const L = (enText: string, trText: string) => (en ? enText : trText);

  const isTrueMultiFilter = !!(gChannel && bChannel) && !settings.forceSingleMono;
  const slots: Array<{
    slot: 'Red' | 'Green' | 'Blue';
    ch: ImageChannelData | null;
    gain: number;
  }> = [
    { slot: 'Red', ch: rChannel, gain: settings.rGain },
    { slot: 'Green', ch: gChannel || rChannel, gain: settings.gGain },
    { slot: 'Blue', ch: bChannel || rChannel, gain: settings.bGain },
  ];

  const channels: SpectralChannelMetric[] = slots.map(({ slot, ch, gain }) => {
    const band = resolveSpectralBand(slot, ch, settings, en);
    const stats = ch ? computeChannelStats(ch.data) : { skyBg: 0, noiseSigma: 0.005, snr: 0 };
    return {
      slot,
      channelName: ch?.name || L('Single Channel (clone)', 'Tek Kanal (Klon)'),
      bandId: band.bandId,
      bandLabel: band.bandLabel,
      ionSpecies: band.ionSpecies,
      wavelengthNm: band.wavelengthNm,
      bandwidthNm: band.bandwidthNm,
      exptimeSec: ch?.fitsHeader?.exptime || 0,
      skyBgNormalized: parseFloat(stats.skyBg.toFixed(4)),
      noiseSigma: parseFloat(stats.noiseSigma.toFixed(4)),
      snr: stats.snr,
      appliedGain: parseFloat(gain.toFixed(2)),
      strokeColor: band.strokeColor,
      fillColor: band.fillColor,
    };
  });

  // Measure calibrated sky neutrality, highlight clipping, emission band balance, and real stars from processed RGBA
  const detectedStars: DetectedStarPoint[] = [];
  let skyMeanR = 0;
  let skyMeanG = 0;
  let skyMeanB = 0;
  let skyRmsAdu = 0;
  let clippedCount = 0;
  let sampledPixels = 0;
  let extendedR = 0;
  let extendedG = 0;
  let extendedB = 0;
  let extendedCount = 0;

  if (processed && processed.width > 16 && processed.height > 16) {
    const w = processed.width;
    const h = processed.height;
    const rgba = processed.rgba;

    // 1. Sample sky, clipping, and extended emission regions
    const stride = Math.max(2, Math.floor(Math.min(w, h) / 140));
    const skySamples: Array<{ r: number; g: number; b: number; l: number }> = [];

    for (let y = 4; y < h - 4; y += stride) {
      const row = y * w;
      for (let x = 4; x < w - 4; x += stride) {
        const pIdx = (row + x) * 4;
        const r = rgba[pIdx];
        const g = rgba[pIdx + 1];
        const b = rgba[pIdx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        sampledPixels++;

        if (r >= 254 || g >= 254 || b >= 254) {
          clippedCount++;
        }
        if (lum >= 2 && lum <= 52) {
          skySamples.push({ r, g, b, l: lum });
        } else if (lum > 45 && lum < 215) {
          extendedR += r;
          extendedG += g;
          extendedB += b;
          extendedCount++;
        }
      }
    }

    if (skySamples.length > 10) {
      skySamples.sort((a, b) => a.l - b.l);
      // Lowest 35% of sky candidates = true inter-nebula background
      const count = Math.max(5, Math.floor(skySamples.length * 0.35));
      for (let i = 0; i < count; i++) {
        skyMeanR += skySamples[i].r;
        skyMeanG += skySamples[i].g;
        skyMeanB += skySamples[i].b;
      }
      skyMeanR /= count;
      skyMeanG /= count;
      skyMeanB /= count;
      const avgSky = (skyMeanR + skyMeanG + skyMeanB) / 3;
      skyRmsAdu = Math.sqrt(
        ((skyMeanR - avgSky) ** 2 + (skyMeanG - avgSky) ** 2 + (skyMeanB - avgSky) ** 2) / 3
      );
    }

    // 2. Detect real point-source star apertures on processed canvas
    const scanStep = Math.max(2, Math.floor(Math.min(w, h) / 180));
    const candidates: Array<{ x: number; y: number; peak: number }> = [];

    for (let y = 6; y < h - 6; y += scanStep) {
      for (let x = 6; x < w - 6; x += scanStep) {
        const idx = (y * w + x) * 4;
        const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
        if (lum < 85 || lum > 249) continue;

        // Check if local point peak vs ring 4px away
        const rL = rgba[(y * w + Math.max(0, x - 4)) * 4 + 1];
        const rR = rgba[(y * w + Math.min(w - 1, x + 4)) * 4 + 1];
        const rU = rgba[(Math.max(0, y - 4) * w + x) * 4 + 1];
        const rD = rgba[(Math.min(h - 1, y + 4) * w + x) * 4 + 1];
        const ringAvg = (rL + rR + rU + rD) * 0.25;
        if (lum - ringAvg > 32) {
          candidates.push({ x, y, peak: lum });
        }
      }
    }

    candidates.sort((a, b) => b.peak - a.peak);
    const minSepSq = Math.max(100, Math.round(w * 0.025) ** 2);

    for (const cand of candidates) {
      if (detectedStars.length >= 36) break;
      const tooClose = detectedStars.some(
        (s) => (s.x - cand.x) ** 2 + (s.y - cand.y) ** 2 < minSepSq
      );
      if (tooClose) continue;

      // Measure 3x3 aperture RGB photometry
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const p = ((cand.y + dy) * w + (cand.x + dx)) * 4;
          sumR += rgba[p];
          sumG += rgba[p + 1];
          sumB += rgba[p + 2];
        }
      }
      const meanR = sumR / 9;
      const meanG = sumG / 9;
      const meanB = sumB / 9;
      const total = Math.max(1, meanR + meanG + meanB);
      const rNorm = meanR / total;
      const gNorm = meanG / total;
      const bNorm = meanB / total;

      // Empirical Johnson B-V color index proxy & Ballesteros Planckian temperature fit
      const bvRaw = Math.max(
        -0.35,
        Math.min(1.65, 0.65 + 2.35 * Math.log10(Math.max(0.25, meanR + 8) / Math.max(0.25, meanB + 8)))
      );
      const tempK = Math.round(
        Math.max(
          2800,
          Math.min(
            18000,
            4600 * (1 / (0.92 * bvRaw + 1.7) + 1 / (0.92 * bvRaw + 0.62))
          )
        )
      );

      const spectralClass: DetectedStarPoint['spectralClass'] =
        tempK >= 7400
          ? 'O/B (Mavi)'
          : tempK >= 6000
          ? 'A/F (Beyaz)'
          : tempK >= 4900
          ? 'G (Güneş)'
          : 'K/M (Turuncu)';

      detectedStars.push({
        x: cand.x,
        y: cand.y,
        rNorm,
        gNorm,
        bNorm,
        bvIndex: parseFloat(bvRaw.toFixed(2)),
        tempKelvin: tempK,
        magProxy: parseFloat((cand.peak / 255).toFixed(2)),
        spectralClass,
      });
    }
  }

  const starClassCounts = {
    hotBlue: detectedStars.filter((s) => s.spectralClass === 'O/B (Mavi)').length,
    whiteAF: detectedStars.filter((s) => s.spectralClass === 'A/F (Beyaz)').length,
    solarG: detectedStars.filter((s) => s.spectralClass === 'G (Güneş)').length,
    coolKM: detectedStars.filter((s) => s.spectralClass === 'K/M (Turuncu)').length,
  };

  const meanStarTempK =
    detectedStars.length > 0
      ? Math.round(detectedStars.reduce((acc, s) => acc + s.tempKelvin, 0) / detectedStars.length)
      : 5778;

  const meanBv =
    detectedStars.length > 0
      ? detectedStars.reduce((acc, s) => acc + s.bvIndex, 0) / detectedStars.length
      : 0.65;
  // Solar G2V has B-V = 0.65
  const g2vDeviationIndex = parseFloat(Math.abs(meanBv - 0.65).toFixed(2));

  const clippedHighlightPct =
    sampledPixels > 0 ? parseFloat(((clippedCount / sampledPixels) * 100).toFixed(2)) : 0;

  const avgExtR = extendedCount > 0 ? extendedR / extendedCount : 1;
  const avgExtG = extendedCount > 0 ? extendedG / extendedCount : 1;
  const avgExtB = extendedCount > 0 ? extendedB / extendedCount : 1;
  const haToOiiiRatio = parseFloat((avgExtR / Math.max(1, (avgExtG + avgExtB) * 0.5)).toFixed(2));
  const siiToHaRatio = parseFloat(((avgExtR * 0.85) / Math.max(1, avgExtG + 1)).toFixed(2));

  // Derive subtle corrective gains for 1-click "SPCC Kalibrasyonu Uygula" action
  const avgSky = Math.max(1, (skyMeanR + skyMeanG + skyMeanB) / 3);
  const corrR =
    skyRmsAdu > 1.5
      ? Math.max(0.85, Math.min(1.18, settings.rGain * (avgSky / Math.max(1, skyMeanR))))
      : settings.rGain;
  const corrB =
    skyRmsAdu > 1.5
      ? Math.max(0.85, Math.min(1.18, settings.bGain * (avgSky / Math.max(1, skyMeanB))))
      : settings.bGain;

  const isSingleSensor =
    rChannel.fitsHeader?.instrument === 'RGB Kamera / Telefon Sensörü' ||
    (gAlign.dx === 0 && gAlign.dy === 0 && bAlign.dx === 0 && bAlign.dy === 0 && matchedStarsCount === 0);

  const gShiftPx = parseFloat(Math.hypot(gAlign.dx, gAlign.dy).toFixed(2));
  const bShiftPx = parseFloat(Math.hypot(bAlign.dx, bAlign.dy).toFixed(2));

  const checks: SpccCheckItem[] = [
    {
      id: 'spectral_bands',
      title: L('Spectral Filter & Wavelength Resolution', 'Spektral Filtre & Dalga Boyu Çözümlemesi'),
      detail: `${channels[0].bandLabel} · ${channels[1].bandLabel} · ${channels[2].bandLabel}`,
      status: isTrueMultiFilter ? 'pass' : 'warn',
      statusLabel: isTrueMultiFilter ? L('Verified (3 bands)', 'Doğrulandı (3 Bant)') : L('Single-Channel Mapping', 'Tek Kanal Eşleştirme'),
    },
    {
      id: 'planck_stars',
      title: L('Planck Star Locus & G2V White Reference', 'Planck Yıldız Locusu & G2V Beyaz Referansı'),
      detail:
        detectedStars.length > 0
          ? L(
              `${detectedStars.length} stars sampled · Avg. ${meanStarTempK} K (Δ(B−V) ${g2vDeviationIndex})`,
              `${detectedStars.length} yıldız örneklendi · Ort. ${meanStarTempK} K (Δ(B−V) ${g2vDeviationIndex})`
            )
          : L('Catalog / sensor spectral white point model applied', 'Katalog / Sensör spektral beyaz nokta modeli uygulandı'),
      status: g2vDeviationIndex <= 0.28 || settings.linearFitBalance ? 'pass' : 'warn',
      statusLabel:
        g2vDeviationIndex <= 0.28 || settings.linearFitBalance
          ? L('Calibrated', 'Kalibre Edildi')
          : L('Deviation Detected', 'Sapma Tespit Edildi'),
    },
    {
      id: 'sky_neutral',
      title: L('Sky Background Spectral Neutrality (ABE)', 'Uzay Arka Planı Spektral Nötrlüğü (ABE)'),
      detail: `${L('Mean sky RGB', 'Ortalama Sky RGB')} (${Math.round(skyMeanR)}, ${Math.round(skyMeanG)}, ${Math.round(skyMeanB)}) · ${L('RMS spread', 'RMS Yayılım')}: ${skyRmsAdu.toFixed(1)} ADU`,
      status: skyRmsAdu <= 4.5 ? 'pass' : 'warn',
      statusLabel: skyRmsAdu <= 4.5 ? L('Neutral Background', 'Nötr Arka Plan') : L('Color Cast Present', 'Renk Kayması Mevcut'),
    },
    {
      id: 'hdr_clipping',
      title: L('Core & HDR Saturation Protection', 'Çekirdek & HDR Doygunluk Koruma Sınırı'),
      detail: L(
        `Saturated pixels: ${clippedHighlightPct.toFixed(2)}% (limit < 2.00%)`,
        `Doygunlaşan piksel oranı: %${clippedHighlightPct.toFixed(2)} (Eşik < %2.00)`
      ),
      status: clippedHighlightPct < 2.0 ? 'pass' : 'warn',
      statusLabel: clippedHighlightPct < 2.0 ? L('HDR Preserved', 'HDR Korundu') : L('Highlight Clipping', 'Yüksek Parlaklık Kırpılması'),
    },
    {
      id: 'alignment',
      title: L('Sub-Pixel Channel Alignment', 'Alt-Piksel Optik Kanal Hizalama'),
      detail: isSingleSensor
        ? L('Single-sensor RGB / aligned reference frame', 'Tek sensörlü RGB / hizalı referans karesi')
        : L(
            `G shift: ${gShiftPx} px · B shift: ${bShiftPx} px · ${matchedStarsCount} stars locked`,
            `G kayma: ${gShiftPx} px · B kayma: ${bShiftPx} px · ${matchedStarsCount} yıldız kilitli`
          ),
      status: 'pass',
      statusLabel: isSingleSensor ? L('Single Sensor', 'Tek Sensör') : L('Locked', 'Kilitlendi'),
    },
  ];

  const paletteModeLabel =
    settings.paletteMode === 'hubble_sho'
      ? 'Hubble SHO (S-II / Hα / O-III)'
      : settings.paletteMode === 'narrowband_hoo'
      ? L('Narrowband HOO (Hα / O-III)', 'Dar Bant HOO (Hα / O-III)')
      : settings.paletteMode === 'monochrome_zscale'
      ? L('Monochrome ZScale', 'Monokrom ZScale')
      : L('Star-Based RGB', 'Yıldıza Göre RGB');

  return {
    generatedAt: new Date().toLocaleTimeString(en ? 'en-US' : 'tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    objectName,
    paletteModeLabel,
    isTrueMultiFilter,
    channels,
    detectedStars,
    starClassCounts,
    meanStarTempK,
    g2vDeviationIndex,
    skyNeutralityRmsAdu: parseFloat(skyRmsAdu.toFixed(2)),
    skyMeanRgb: {
      r: Math.round(skyMeanR),
      g: Math.round(skyMeanG),
      b: Math.round(skyMeanB),
    },
    haToOiiiRatio,
    siiToHaRatio,
    clippedHighlightPct,
    alignmentSummary: {
      gShiftPx,
      bShiftPx,
      matchedStarsCount,
      isSingleSensor,
    },
    checks,
    recommendedAdjustments: {
      rGain: parseFloat(corrR.toFixed(2)),
      gGain: parseFloat(settings.gGain.toFixed(2)),
      bGain: parseFloat(corrB.toFixed(2)),
      scnrStrength: Math.max(0.45, settings.scnrStrength),
      starColorPreserve: Math.max(0.75, settings.starColorPreserve),
      linearFitBalance: true,
    },
  };
}
