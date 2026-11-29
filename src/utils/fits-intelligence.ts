import {
  ImageChannelData,
  CalibrationPresetId,
  StretchAlgorithm,
  ColorSettings,
  ObjectCategory,
} from '../types/astronomy';

export interface AutoCalibrationResult {
  detectedObject: string;
  category: ObjectCategory;
  categoryLabelTr: string;
  categoryLabelEn: string;
  preset: CalibrationPresetId;
  stretchAlgorithm: StretchAlgorithm;
  rGain: number;
  gGain: number;
  bGain: number;
  blackPoint: number;
  whitePoint: number;
  gamma: number;
  arcsinhQ: number;
  saturation: number;
  autoSkyNeutralize: boolean;
  abeEnabled: boolean;
  abeStrength: number;
  zscaleEnabled: boolean;
  zscaleContrast: number;
  midtoneBalance: number;
  scnrStrength: number;
  detailBoost: number;
  noiseSmooth: number;
  starColorPreserve: number;
  linearFitBalance: boolean;
  deconvIterations: number;
  deconvPsfSigma: number;
  noiseGateSigma: number;
  upscaleFactor: 1 | 2 | 4;
  recoverDetail: number;
  edgeDenoise: number;
  deartifactStrength: number;
  monoCoreTint: number;
  monoOuterTint: number;
  hdrDustContrast: number;
  faintBoost: number;
  exptimeSummary: {
    r: number;
    g: number;
    b: number;
    isNormalized: boolean;
  };
  actionsApplied: string[];
}

interface CatalogTarget {
  names: string[];
  displayNameTr: string;
  displayNameEn: string;
  category: 'nebula' | 'planetary_nebula' | 'galaxy' | 'cluster' | 'planet' | 'moon';
  categoryLabelTr: string;
  categoryLabelEn: string;
  preset: CalibrationPresetId;
  stretch: StretchAlgorithm;
  arcsinhQ: number;
  saturation: number;
  gamma: number;
}

const CELESTIAL_CATALOG: CatalogTarget[] = [
  // Emission Nebulae
  {
    names: ['m42', 'm 42', 'ngc 1976', 'orion', 'avci', 'avcı', 'trapezium'],
    displayNameTr: 'Messier 42 (Büyük Avcı Bulutsusu)',
    displayNameEn: 'Messier 42 (The Great Orion Nebula)',
    category: 'nebula',
    categoryLabelTr: 'Salma & Yansıma Bulutsusu (Hα + OIII)',
    categoryLabelEn: 'Emission Nebula (Hα + OIII)',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 14,
    saturation: 1.5,
    gamma: 1.1,
  },
  {
    names: ['m8', 'lagoon', 'denizkulağı'],
    displayNameTr: 'Messier 8 (Denizkulağı Bulutsusu)',
    displayNameEn: 'Messier 8 (Lagoon Nebula)',
    category: 'nebula',
    categoryLabelTr: 'Parlak Salma Bulutsusu (Hα)',
    categoryLabelEn: 'Bright Emission Nebula (Hα)',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 12,
    saturation: 1.45,
    gamma: 1.05,
  },
  {
    names: ['m16', 'eagle', 'kartal', 'pillars'],
    displayNameTr: 'Messier 16 (Kartal Bulutsusu / Yaratılış Sütunları)',
    displayNameEn: 'Messier 16 (Eagle Nebula)',
    category: 'nebula',
    categoryLabelTr: 'H-II Yıldız Doğumevi',
    categoryLabelEn: 'H-II Starburst Region',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 12,
    saturation: 1.4,
    gamma: 1.05,
  },
  {
    names: ['m20', 'trifid', 'üçparçalı'],
    displayNameTr: 'Messier 20 (Üç Parçalı Bulutsu)',
    displayNameEn: 'Messier 20 (Trifid Nebula)',
    category: 'nebula',
    categoryLabelTr: 'Salma & Mavi Yansıma Bulutsusu',
    categoryLabelEn: 'Emission & Reflection Nebula',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 10,
    saturation: 1.5,
    gamma: 1.0,
  },
  {
    names: ['m1', 'crab', 'yengec', 'yengeç'],
    displayNameTr: 'Messier 1 (Yengeç Süpernova Kalıntısı)',
    displayNameEn: 'Messier 1 (Crab Nebula Supernova Remnant)',
    category: 'nebula',
    categoryLabelTr: 'Süpernova Kalıntısı ve Gaz Flamentleri',
    categoryLabelEn: 'Supernova Remnant',
    preset: 'nebula_emission',
    stretch: 'logarithmic',
    arcsinhQ: 10,
    saturation: 1.35,
    gamma: 1.0,
  },
  {
    names: ['veil', 'ngc 6992', 'ngc 6960', 'peçe'],
    displayNameTr: 'Peçe Bulutsusu (Veil Nebula Süpernova Kalıntısı)',
    displayNameEn: 'Veil Nebula (Cygnus Loop)',
    category: 'nebula',
    categoryLabelTr: 'Süpernova Şok Dalgası (OIII + Hα)',
    categoryLabelEn: 'Supernova Shockwave Filament',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 16,
    saturation: 1.5,
    gamma: 1.08,
  },
  {
    names: ['rosette', 'ngc 2237', 'rozet', 'gül'],
    displayNameTr: 'Rozet Bulutsusu (NGC 2237)',
    displayNameEn: 'Rosette Nebula (NGC 2237)',
    category: 'nebula',
    categoryLabelTr: 'Geniş H-II Salma Bulutsusu',
    categoryLabelEn: 'H-II Emission Nebula',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 14,
    saturation: 1.45,
    gamma: 1.05,
  },

  // Planetary Nebulae
  {
    names: ['m57', 'm 57', 'ring', 'halka', 'ngc 6720'],
    displayNameTr: 'Messier 57 (Lir Halka Bulutsusu)',
    displayNameEn: 'Messier 57 (The Ring Nebula)',
    category: 'planetary_nebula',
    categoryLabelTr: 'Gezegenimsi Bulutsu ([O III] + [N II])',
    categoryLabelEn: 'Planetary Nebula ([O III] + [N II])',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 18,
    saturation: 1.7,
    gamma: 1.15,
  },
  {
    names: ['m27', 'dumbbell', 'halter', 'ngc 6853'],
    displayNameTr: 'Messier 27 (Halter Bulutsusu)',
    displayNameEn: 'Messier 27 (Dumbbell Nebula)',
    category: 'planetary_nebula',
    categoryLabelTr: 'Büyük Gezegenimsi Bulutsu',
    categoryLabelEn: 'Large Planetary Nebula',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 15,
    saturation: 1.6,
    gamma: 1.1,
  },
  {
    names: ['helix', 'ngc 7293', 'ngc7293', 'sarmal bulutsu'],
    displayNameTr: 'Helix Bulutsusu (Tanrı’nın Gözü · NGC 7293)',
    displayNameEn: 'Helix Nebula (NGC 7293)',
    category: 'planetary_nebula',
    categoryLabelTr: 'Dev Gezegenimsi Bulutsu ([O III] + Hα)',
    categoryLabelEn: 'Giant Planetary Nebula',
    preset: 'nebula_emission',
    stretch: 'arcsinh',
    arcsinhQ: 16,
    saturation: 1.6,
    gamma: 1.12,
  },

  // Galaxies
  {
    names: ['m51', 'm 51', 'whirlpool', 'girdap', 'ngc 5194'],
    displayNameTr: 'Messier 51 (Girdap Galaksisi)',
    displayNameEn: 'Messier 51 (Whirlpool Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Sarmal Galaksi (G2V Çekirdek & Mavi Kollar)',
    categoryLabelEn: 'Spiral Galaxy (G2V Core & Blue Arms)',
    preset: 'g2v_solar',
    stretch: 'logarithmic',
    arcsinhQ: 8,
    saturation: 1.25,
    gamma: 0.95,
  },
  {
    names: ['m31', 'm 31', 'andromeda', 'ngc 224'],
    displayNameTr: 'Messier 31 (Andromeda Dev Sarmal Galaksisi)',
    displayNameEn: 'Messier 31 (Andromeda Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Dev Spiral Galaksi',
    categoryLabelEn: 'Giant Spiral Galaxy',
    preset: 'g2v_solar',
    stretch: 'logarithmic',
    arcsinhQ: 7,
    saturation: 1.15,
    gamma: 0.9,
  },
  {
    names: ['ngc 253', 'ngc253', 'sculptor', 'heykeltıraş', 'silver coin'],
    displayNameTr: 'NGC 253 (Heykeltıraş Sarmal Galaksisi)',
    displayNameEn: 'NGC 253 (Sculptor Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Parlak Çubuklu Sarmal Galaksi (No Filter / L)',
    categoryLabelEn: 'Starburst Spiral Galaxy',
    preset: 'g2v_solar',
    stretch: 'arcsinh',
    arcsinhQ: 11,
    saturation: 1.25,
    gamma: 1.0,
  },
  {
    names: ['m33', 'm 33', 'ngc 598', 'ngc598', 'triangulum', 'üçgen', 'ucgen'],
    displayNameTr: 'Messier 33 (Üçgen Galaksisi · NGC 598)',
    displayNameEn: 'Messier 33 (Triangulum Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Yüzü Dönük Sarmal Galaksi',
    categoryLabelEn: 'Face-On Spiral Galaxy',
    preset: 'g2v_solar',
    stretch: 'logarithmic',
    arcsinhQ: 9,
    saturation: 1.25,
    gamma: 0.96,
  },
  {
    names: ['m101', 'm 101', 'ngc 5457', 'ngc5457', 'pinwheel', 'fırıldak', 'firildak'],
    displayNameTr: 'Messier 101 (Fırıldak Galaksisi · NGC 5457)',
    displayNameEn: 'Messier 101 (Pinwheel Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Dev Yüzü Dönük Sarmal Galaksi',
    categoryLabelEn: 'Giant Face-On Spiral Galaxy',
    preset: 'g2v_solar',
    stretch: 'arcsinh',
    arcsinhQ: 11,
    saturation: 1.25,
    gamma: 1.0,
  },
  {
    names: ['m81', 'm82', 'bode', 'cigar', 'puro'],
    displayNameTr: 'Messier 81 / 82 (Bode & Puro Galaksileri)',
    displayNameEn: 'Messier 81 / 82 (Bode & Cigar Galaxies)',
    category: 'galaxy',
    categoryLabelTr: 'Yıldız Patlamalı Galaksi Grubu',
    categoryLabelEn: 'Starburst Galaxy Group',
    preset: 'g2v_solar',
    stretch: 'logarithmic',
    arcsinhQ: 9,
    saturation: 1.3,
    gamma: 0.95,
  },
  {
    names: ['m104', 'sombrero', 'ngc 4594', 'ngc4594'],
    displayNameTr: 'Messier 104 (Sombrero Galaksisi)',
    displayNameEn: 'Messier 104 (Sombrero Galaxy)',
    category: 'galaxy',
    categoryLabelTr: 'Yandan Görünüm Sarmal Galaksi (Toz Kuşağı)',
    categoryLabelEn: 'Edge-On Spiral Galaxy (Dust Lane)',
    preset: 'g2v_solar',
    stretch: 'arcsinh',
    arcsinhQ: 11,
    saturation: 1.15,
    gamma: 1.02,
  },
  {
    names: ['ngc 891', 'ngc891', 'ngc 4013', 'ngc4013', 'm87', 'messier 87', 'm74', 'messier 74', 'm58', 'm95', 'ngc 2543', 'ngc 4124', 'ngc 4550'],
    displayNameTr: 'Derin Uzay Galaksisi (Virgo / NGC Kataloğu)',
    displayNameEn: 'Deep-Sky Galaxy (NGC / Messier)',
    category: 'galaxy',
    categoryLabelTr: 'Sarmal / Eliptik Galaksi (Derin Pozlama)',
    categoryLabelEn: 'Deep-Sky Galaxy',
    preset: 'g2v_solar',
    stretch: 'arcsinh',
    arcsinhQ: 12,
    saturation: 1.25,
    gamma: 1.0,
  },

  // Star Clusters & Reflection Dust
  {
    names: ['m45', 'm 45', 'pleiades', 'ulker', 'ülker', 'subat', 'yedi kiz'],
    displayNameTr: 'Messier 45 (Ülker Açık Yıldız Kümesi)',
    displayNameEn: 'Messier 45 (The Pleiades Cluster)',
    category: 'cluster',
    categoryLabelTr: 'Genç Yıldız Kümesi & Mavi Yansıma Tozu',
    categoryLabelEn: 'Open Cluster & Blue Reflection Dust',
    preset: 'microobservatory_standard',
    stretch: 'arcsinh',
    arcsinhQ: 9,
    saturation: 1.3,
    gamma: 1.0,
  },
  {
    names: ['m13', 'hercules', 'herkul', 'herkül', 'm15', 'messier 15', 'm46', 'messier 46', 'beehive', 'm44'],
    displayNameTr: 'Yıldız Kümesi (Messier Kataloğu)',
    displayNameEn: 'Messier Star Cluster',
    category: 'cluster',
    categoryLabelTr: 'Küresel / Açık Yıldız Kümesi',
    categoryLabelEn: 'Globular / Open Star Cluster',
    preset: 'g2v_solar',
    stretch: 'arcsinh',
    arcsinhQ: 14,
    saturation: 1.15,
    gamma: 1.0,
  },

  // Solar System
  {
    names: ['jupiter', 'jüpiter', 'jovian'],
    displayNameTr: 'Jüpiter ve Galilei Uyduları',
    displayNameEn: 'Jupiter & Galilean Moons',
    category: 'planet',
    categoryLabelTr: 'Gaz Devi Gezegen (Yüksek Albedo)',
    categoryLabelEn: 'Gas Giant (High Albedo)',
    preset: 'planetary_high_albedo',
    stretch: 'linear',
    arcsinhQ: 4,
    saturation: 1.15,
    gamma: 1.0,
  },
  {
    names: ['saturn', 'satürn'],
    displayNameTr: 'Satürn ve Halkaları',
    displayNameEn: 'Saturn & Ring System',
    category: 'planet',
    categoryLabelTr: 'Halkalı Gezegen',
    categoryLabelEn: 'Ringed Planet',
    preset: 'planetary_high_albedo',
    stretch: 'linear',
    arcsinhQ: 5,
    saturation: 1.2,
    gamma: 1.0,
  },
  {
    names: ['mars', 'venus', 'venüs'],
    displayNameTr: 'Karasal Gezegen (Mars / Venüs)',
    displayNameEn: 'Terrestrial Planet (Mars / Venus)',
    category: 'planet',
    categoryLabelTr: 'Parlak Gezegen Diski',
    categoryLabelEn: 'Bright Planetary Disk',
    preset: 'planetary_high_albedo',
    stretch: 'linear',
    arcsinhQ: 4,
    saturation: 1.15,
    gamma: 1.0,
  },
  {
    names: ['moon', 'ay', 'lunar', 'tycho', 'copernicus'],
    displayNameTr: 'Ay Yüzeyi ve Kraterler',
    displayNameEn: 'Lunar Surface & Craters',
    category: 'moon',
    categoryLabelTr: 'Ay Yüzeyi ve Bazalt Denizleri',
    categoryLabelEn: 'Lunar Regolith & Basalt Maria',
    preset: 'planetary_high_albedo',
    stretch: 'linear',
    arcsinhQ: 4,
    saturation: 1.05,
    gamma: 1.0,
  },
];

/**
 * Normalizes strings for robust astronomical keyword comparison, stripping Own.pl 12-digit YYMMDDHHMMSS timestamps.
 */
function cleanTargetString(str: string): string {
  const withoutOwnTimestamp = str.replace(
    /(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{6})(?=\.[a-z0-9]+|\s|$)/gi,
    ' '
  );
  return withoutOwnTimestamp.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
}

const SORTED_CATALOG_ENTRIES: Array<{
  target: CatalogTarget;
  cleaned: string;
  compact: string;
}> = CELESTIAL_CATALOG.flatMap((target) =>
  target.names.map((name) => {
    const cleaned = cleanTargetString(name);
    return {
      target,
      cleaned,
      compact: cleaned.replace(/\s+/g, ''),
    };
  })
).sort((a, b) => b.compact.length - a.compact.length);

/**
 * Searches astronomical catalogs for a target specified in FITS headers or filenames.
 */
export function identifyCelestialObject(rawTarget: string, filename: string): CatalogTarget | null {
  const combined = cleanTargetString(`${rawTarget} ${filename}`);
  const combinedCompact = combined.replace(/\s+/g, '');

  for (const entry of SORTED_CATALOG_ENTRIES) {
    // 1. Word-boundary spaced match (e.g., "m 42", "ngc 5457", "m101")
    const spacedRegex = new RegExp(`(^|\\s)${entry.cleaned}(?![0-9])(\\s|$)`, 'i');
    if (spacedRegex.test(combined)) {
      return entry.target;
    }

    // 2. Concatenated token match for Own.pl filenames like "NGC5457M101" or "M42Orion"
    // Guarded with (?![0-9]) so "m1" can NEVER match "m101", "m104", "m13", "m15", "m16".
    const endsWithDigit = /\d$/.test(entry.compact);
    const prefixBoundary = /^(?:m|ngc|ic)\d+$/i.test(entry.compact) ? '(?:^|[^a-z])' : '';
    const compactRegex = new RegExp(
      `${prefixBoundary}${entry.compact}${endsWithDigit ? '(?![0-9])' : ''}`,
      'i'
    );
    if (compactRegex.test(combinedCompact)) {
      return entry.target;
    }
  }

  // Generic heuristic detection
  if (combined.includes('nebula') || combined.includes('bulutsu')) {
    return {
      names: ['generic_nebula'],
      displayNameTr: 'Astronomik Gaz Bulutsusu',
      displayNameEn: 'Astronomical Nebula',
      category: 'nebula',
      categoryLabelTr: 'Salma / Yansıma Bulutsusu',
      categoryLabelEn: 'Emission / Reflection Nebula',
      preset: 'nebula_emission',
      stretch: 'arcsinh',
      arcsinhQ: 12,
      saturation: 1.4,
      gamma: 1.05,
    };
  }

  if (combined.includes('galaxy') || combined.includes('galaksi')) {
    return {
      names: ['generic_galaxy'],
      displayNameTr: 'Sarmal Galaksi',
      displayNameEn: 'Spiral Galaxy',
      category: 'galaxy',
      categoryLabelTr: 'Yıldız Nüfusu & Galaktik Disk',
      categoryLabelEn: 'Stellar Population & Disk',
      preset: 'g2v_solar',
      stretch: 'logarithmic',
      arcsinhQ: 8,
      saturation: 1.2,
      gamma: 0.95,
    };
  }

  return null;
}

/**
 * Computes statistical percentiles on Float32Array channel data.
 */
function computePercentile(data: Float32Array, p: number): number {
  const step = Math.max(1, Math.floor(data.length / 8000));
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    if (data[i] > 0.002) samples.push(data[i]);
  }
  if (samples.length === 0) return 0;
  samples.sort((a, b) => a - b);
  const idx = Math.min(samples.length - 1, Math.max(0, Math.floor(samples.length * p)));
  return samples[idx] || 0;
}

/**
 * Main FITS Smart Intelligence engine:
 * Evaluates FITS headers, matches catalog target, balances EXPTIME photon flux,
 * and calculates optimal Arcsinh / statistical stretch parameters.
 */
export function computeAutoFITSConfiguration(
  rChannel: ImageChannelData,
  gChannel: ImageChannelData | null,
  bChannel: ImageChannelData | null
): AutoCalibrationResult {
  const actions: string[] = [];

  // 1. Identify celestial target from FITS headers or filenames
  const rawObject =
    rChannel.fitsHeader?.object ||
    gChannel?.fitsHeader?.object ||
    bChannel?.fitsHeader?.object ||
    '';
  const combinedNames = `${rChannel.name} ${gChannel?.name || ''} ${bChannel?.name || ''}`;
  const catalogHit = identifyCelestialObject(rawObject, combinedNames);

  const isCameraRgb =
    rChannel.fitsHeader?.instrument === 'RGB Kamera / Telefon Sensörü' &&
    !!gChannel &&
    !!bChannel;
  const isAlreadyHighRes = rChannel.width >= 900 || rChannel.height >= 900;

  let detectedName =
    isCameraRgb && !catalogHit
      ? `Gece Gökyüzü Fotoğrafı (${rChannel.name})`
      : rawObject || 'Bilinmeyen Gök Cismi (MicroObservatory)';
  let category: AutoCalibrationResult['category'] = 'generic';
  let categoryTr = isCameraRgb ? 'Geniş Açı Gece Gökyüzü (RGB Kamera)' : 'Genel Derin Uzay';
  let categoryEn = isCameraRgb ? 'Night-Sky Camera RGB' : 'General Deep Sky';
  let preset: CalibrationPresetId = isCameraRgb ? 'neutral_linear' : 'microobservatory_standard';
  let stretch: StretchAlgorithm = 'arcsinh';
  let arcsinhQ = isCameraRgb ? 6 : 10;
  let saturation = isCameraRgb ? 1.15 : 1.25;
  let gamma = 1.0;

  if (catalogHit) {
    detectedName = catalogHit.displayNameTr;
    category = catalogHit.category;
    categoryTr = catalogHit.categoryLabelTr;
    categoryEn = catalogHit.categoryLabelEn;
    preset = catalogHit.preset;
    stretch = catalogHit.stretch;
    arcsinhQ = catalogHit.arcsinhQ;
    saturation = catalogHit.saturation;
    gamma = catalogHit.gamma;
    actions.push(`Hedef nesne tespit edildi: ${catalogHit.displayNameTr} (${categoryTr})`);
  } else {
    actions.push(`MicroObservatory FITS başlığı analiz edildi (${detectedName})`);
  }

  // 2. Neutral starting channel gains (LinearFit Star White Balance measures empirical R/G/B weights)
  let rGain = 1.0;
  let gGain = 1.0;
  let bGain = 1.0;

  if (preset === 'nebula_emission') {
    rGain = 1.08;
    gGain = 1.0;
    bGain = 1.02;
  } else if (preset === 'planetary_high_albedo') {
    rGain = 1.0;
    gGain = 0.98;
    bGain = 1.02;
  }

  // 3. EXPTIME Photometric Flux Normalization:
  const rExp = rChannel.fitsHeader?.exptime || 0;
  const gExp = gChannel?.fitsHeader?.exptime || 0;
  const bExp = bChannel?.fitsHeader?.exptime || 0;

  let isNormalized = false;

  if (rExp > 0 && gExp > 0 && bExp > 0) {
    const maxExp = Math.max(rExp, gExp, bExp);

    const rFactor = maxExp / rExp;
    const gFactor = maxExp / gExp;
    const bFactor = maxExp / bExp;

    rGain = parseFloat((rGain * rFactor).toFixed(2));
    gGain = parseFloat((gGain * gFactor).toFixed(2));
    bGain = parseFloat((bGain * bFactor).toFixed(2));

    const minGain = Math.min(rGain, gGain, bGain);
    if (minGain > 0) {
      rGain = parseFloat((rGain / minGain).toFixed(2));
      gGain = parseFloat((gGain / minGain).toFixed(2));
      bGain = parseFloat((bGain / minGain).toFixed(2));
    }

    isNormalized = true;
    actions.push(
      `Pozlama sürelerine göre foton akısı dengelendi (R:${rExp}s, G:${gExp}s, B:${bExp}s)`
    );
  }

  // 4. Statistical Histogram Analysis (Background noise and dynamic range)
  const bgR = computePercentile(rChannel.data, 0.1);
  const p99 = computePercentile(rChannel.data, 0.998);

  const isPlanetary = category === 'planet' || category === 'moon';
  // Gercek teleskop FITS verisi: sinyal cok sonuk olabilir
  const isDeepFits = !!rChannel.fitsHeader?.rawCards && !isPlanetary;
  // Gokyuzu zaten cikariliyor; ustune siyah noktasi koymak ayni seviyeyi iki kez duser
  const blackPoint = isDeepFits ? 0 : parseFloat(Math.max(0, Math.min(0.16, bgR * 0.45)).toFixed(3));
  const whitePoint = parseFloat(Math.max(0.75, Math.min(1.0, p99 * 1.05)).toFixed(3));

  // Izgara tabanli arka plan cikarma, kareyi kaplayan bulutsuyu da siler;
  // galaksi ve kume genelde kareden kucuk, gradyan ise renklendirmeyi bozar
  const abeEnabled = !isPlanetary && (!isDeepFits || category === 'galaxy' || category === 'cluster');
  const abeStrength = isPlanetary ? 0 : isCameraRgb ? 0.72 : 0.95;
  const zscaleEnabled = !isPlanetary;
  const zscaleContrast = category === 'galaxy' ? 0.34 : isCameraRgb ? 0.36 : 0.28;
  const midtoneBalance = isPlanetary
    ? 0.48
    : isCameraRgb
    ? 0.44
    : category === 'galaxy'
    ? 0.35
    : 0.38;
  const scnrStrength = isPlanetary ? 0.15 : isCameraRgb ? 0.35 : 0.55;
  const detailBoost = isPlanetary ? 0.55 : isCameraRgb ? 0.28 : 0.38;
  const noiseSmooth = isPlanetary ? 0.15 : isCameraRgb ? 0.52 : 0.42;
  const starColorPreserve = isPlanetary ? 0.2 : 0.7;
  const linearFitBalance = !isPlanetary;
  const deconvIterations = isPlanetary ? 5 : isCameraRgb ? 2 : 4;
  const deconvPsfSigma = isPlanetary ? 1.1 : 1.25;
  const noiseGateSigma = isPlanetary ? 1.5 : isCameraRgb ? 2.6 : 2.3;

  actions.push(
    abeEnabled
      ? 'LinearFit Yıldız Beyaz Dengesi, 2B ABE ve Richardson-Lucy PSF Deconvolution uygulandı'
      : 'Gezegen/Ay yüksek dinamik aralık ve PSF netleştirmesi uygulandı'
  );

  return {
    detectedObject: detectedName,
    category,
    categoryLabelTr: categoryTr,
    categoryLabelEn: categoryEn,
    preset,
    stretchAlgorithm: stretch,
    rGain,
    gGain,
    bGain,
    blackPoint,
    whitePoint,
    gamma,
    arcsinhQ,
    saturation,
    autoSkyNeutralize: true,
    abeEnabled,
    abeStrength,
    zscaleEnabled,
    zscaleContrast,
    midtoneBalance,
    scnrStrength,
    detailBoost,
    noiseSmooth,
    starColorPreserve,
    linearFitBalance,
    deconvIterations,
    deconvPsfSigma,
    noiseGateSigma,
    upscaleFactor: isAlreadyHighRes ? 1 : 2,
    recoverDetail: isPlanetary ? 0.6 : isCameraRgb ? 0.32 : 0.45,
    edgeDenoise: isPlanetary ? 0.25 : isCameraRgb ? 0.55 : 0.45,
    deartifactStrength: isCameraRgb ? 0.45 : 0.35,
    monoCoreTint: 0,
    monoOuterTint: 0,
    hdrDustContrast: isPlanetary ? 0.25 : category === 'galaxy' || category === 'nebula' ? 0.52 : isCameraRgb ? 0.36 : 0.48,
    faintBoost: isDeepFits ? (category === 'nebula' ? 0.55 : 0.3) : 0,
    exptimeSummary: {
      r: rExp,
      g: gExp,
      b: bExp,
      isNormalized,
    },
    actionsApplied: actions,
  };
}
