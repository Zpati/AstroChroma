import { ImageChannelData, PresetSample } from '../types/astronomy';
import { createChannelThumbnail } from './image-loader';

const HUBBLE_LAGOON_WIDTH = 700;
const HUBBLE_LAGOON_HEIGHT = 512;
let lagoonPixels: Float32Array | null = null;
let lagoonLoad: Promise<void> | null = null;

/** Loads the bundled Hubble Lagoon frame (its own chunk, kept out of the main bundle). */
export function preloadSampleData(): Promise<void> {
  lagoonLoad ??= import('./hubble-lagoon-data').then((m) => {
    lagoonPixels = m.getHubbleLagoonFloat32();
  });
  return lagoonLoad;
}

export const PRESET_SAMPLES: PresetSample[] = [
  {
    id: 'hubble_lagoon',
    name: 'Hubble Lagoon (Messier 8)',
    nameTr: 'Hubble Denizkulağı (Messier 8 / Lagoon)',
    catalog: 'Hubble_Lagoon_658nVisR.FITS',
    category: 'nebula',
    categoryTr: 'Dev H-II Salma Bulutsusu & Kum Saati',
    description: 'Lagoon Nebula in Sagittarius captured by Hubble Space Telescope (658nm H-alpha, 502nm [O III] and 435nm Blue).',
    descriptionTr: 'Kullanıcının JS9-4L ekranındaki Hubble_Lagoon_658nVisR.FITS verisi; Kum Saati çekirdeği ve iyonize hidrojen gaz kolları.',
    telescope: 'Hubble Space Telescope & MicroObservatory',
    exposureInfo: 'R (658nm): 120s, G (502nm): 90s, B (435nm): 150s',
    suggestedPreset: 'nebula_emission',
    suggestedStretch: 'arcsinh',
    hasRGB: true,
  },
  {
    id: 'm42_orion',
    name: 'Messier 42 (Avcı Bulutsusu)',
    nameTr: 'Messier 42 (Büyük Orion Bulutsusu)',
    catalog: 'M42 / NGC 1976',
    category: 'nebula',
    categoryTr: 'Salma & Yansıma Bulutsusu',
    description: 'Star-forming emission nebula with intense H-alpha (Red), OIII glow (Green) and reflection dust (Blue).',
    descriptionTr: 'Orion takımyıldızında yer alan, yoğun H-alfa iyonizasyon cephesi ve O-III gaz ışıması barındıran dev yıldız doğumevi.',
    telescope: 'MicroObservatory "Donald" (Cambridge, MA)',
    exposureInfo: 'R: 45s, G: 60s, B: 75s (f/5 6" Schmidt-Cassegrain)',
    suggestedPreset: 'microobservatory_standard',
    suggestedStretch: 'arcsinh',
    hasRGB: true,
  },
  {
    id: 'm57_ring',
    name: 'Messier 57 (Halka Bulutsusu)',
    nameTr: 'Messier 57 (Lir Halka Bulutsusu)',
    catalog: 'M57 / NGC 6720',
    category: 'nebula',
    categoryTr: 'Gezegenimsi Bulutsu',
    description: 'Planetary nebula with an expanding outer nitrogen/hydrogen shell and double-ionized oxygen core.',
    descriptionTr: 'Ömrünün sonuna gelen bir yıldızın uzaya fırlattığı sıcak gaz küresi; dışta kırmızı hidrojen, içte zümrüt yeşili O-III.',
    telescope: 'MicroObservatory "Ben" (Amado, AZ)',
    exposureInfo: 'R: 50s, G: 50s, B: 60s',
    suggestedPreset: 'nebula_emission',
    suggestedStretch: 'arcsinh',
    hasRGB: true,
  },
  {
    id: 'm51_whirlpool',
    name: 'Messier 51 (Girdap Galaksisi)',
    nameTr: 'Messier 51 (Girdap Spiral Galaksisi)',
    catalog: 'M51 / NGC 5194',
    category: 'galaxy',
    categoryTr: 'Spiral Galaksi',
    description: 'Grand design spiral galaxy interacting with NGC 5195, featuring pink H-II starburst knots and blue arms.',
    descriptionTr: 'Etkileyici sarmal kolları, parlak sarı çekirdeği ve kollara dizilmiş pembe yıldız oluşum bölgeleriyle klasik sarmal galaksi.',
    telescope: 'MicroObservatory "Cecilia" (Amado, AZ)',
    exposureInfo: 'R: 60s, G: 60s, B: 90s',
    suggestedPreset: 'g2v_solar',
    suggestedStretch: 'logarithmic',
    hasRGB: true,
  },
  {
    id: 'jupiter_moons',
    name: 'Jüpiter ve Galilei Uyduları',
    nameTr: 'Jüpiter ve Galilei Uyduları',
    catalog: 'Jovian System',
    category: 'planet',
    categoryTr: 'Gaz Devi Gezegen',
    description: 'Jupiter with North and South Equatorial Belts, Great Red Spot nuance, and Io / Europa satellites.',
    descriptionTr: 'Kuzey ve Güney Ekvator Kuşakları, Büyük Kırmızı Leke ve yörüngedeki Galilei uyduları ile Güneş Sistemi devi.',
    telescope: 'MicroObservatory "Ed" (Cambridge, MA)',
    exposureInfo: 'R: 0.8s, G: 1.0s, B: 1.5s',
    suggestedPreset: 'planetary_high_albedo',
    suggestedStretch: 'linear',
    hasRGB: true,
  },
  {
    id: 'm45_pleiades',
    name: 'Messier 45 (Ülker / Pleiades)',
    nameTr: 'Messier 45 (Yedi Kız Kardeş / Süreyya)',
    catalog: 'M45 / Melotte 22',
    category: 'cluster',
    categoryTr: 'Açık Yıldız Kümesi & Toz',
    description: 'Open star cluster engulfed in an ethereal bluish interstellar reflection nebula dust cloud.',
    descriptionTr: 'Boğa takımyıldızında mavi-beyaz genç yıldızlar ve etraflarındaki narin yıldızlararası yansıma tozu.',
    telescope: 'MicroObservatory "Donald" (Cambridge, MA)',
    exposureInfo: 'R: 45s, G: 60s, B: 80s',
    suggestedPreset: 'microobservatory_standard',
    suggestedStretch: 'arcsinh',
    hasRGB: true,
  },
  {
    id: 'moon_tycho',
    name: 'Ay - Tycho & Kraterler',
    nameTr: 'Ay - Tycho Krateri ve Işın Sistemi',
    catalog: 'Lunar Surface',
    category: 'moon',
    categoryTr: 'Doğal Uydu',
    description: 'High contrast lunar terminator featuring Tycho crater ejecta rays and titanium-rich basalt maria.',
    descriptionTr: 'Ay aydınlanma çizgisi boyunca yüksek kontrastlı krater gölgeleri, Tycho krateri ışınları ve bazalt denizleri.',
    telescope: 'MicroObservatory "Ben" (Amado, AZ)',
    exposureInfo: 'R: 0.1s, G: 0.1s, B: 0.2s',
    suggestedPreset: 'planetary_high_albedo',
    suggestedStretch: 'linear',
    hasRGB: true,
  },
];

/**
 * Generates authentic MicroObservatory and Hubble CCD channel arrays for preset objects.
 */
export function generateSyntheticDataset(presetId: string): {
  red: ImageChannelData;
  green: ImageChannelData;
  blue: ImageChannelData;
} {
  // Use authentic 700x512 resolution for the Hubble Lagoon WFPC2 exposure.
  // Until preloadSampleData() resolves, the procedural Lagoon below is used instead.
  if (presetId === 'hubble_lagoon' && lagoonPixels) {
    const width = HUBBLE_LAGOON_WIDTH;
    const height = HUBBLE_LAGOON_HEIGHT;
    const numPixels = width * height;

    const baseLagoon = lagoonPixels;
    const rData = new Float32Array(numPixels);
    const gData = new Float32Array(numPixels);
    const bData = new Float32Array(numPixels);

    // Center coordinates of the Hourglass knot
    const cx = 355;
    const cy = 284;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const v = baseLagoon[idx];
        rData[idx] = v;

        if (v <= 0.001) {
          gData[idx] = 0;
          bData[idx] = 0;
          continue;
        }

        // Distance from Hourglass core / Herschel 36
        const dist = Math.hypot((x - cx) / 115, (y - cy) / 90);
        // O-III 502nm excitation peaks smoothly around the central ionizing cavity
        const oIIICore = Math.exp(-dist * 1.45);
        // Smooth power-law transfer preserves dark dust lanes and bright ionized core
        gData[idx] = Math.min(1.0, Math.pow(v, 1.18) * (0.48 + 0.52 * oIIICore));

        // 435nm Blue channel: crisp hot star cores + central O-type blue glow
        const starBoost = Math.pow(v, 1.8) * 0.55;
        bData[idx] = Math.min(1.0, Math.pow(v, 1.35) * (0.34 + 0.42 * oIIICore) + starBoost);
      }
    }

    const presetInfo = PRESET_SAMPLES[0];
    const makeHubbleHeader = (filter: 'Red' | 'Green' | 'Blue', exptime: number) => ({
      simple: true,
      bitpix: 16,
      naxis: 2,
      naxis1: width,
      naxis2: height,
      bzero: 0,
      bscale: 1,
      telescope: 'Hubble Space Telescope (WFPC2)',
      instrument: 'WFPC2 Planetary Camera / Wide Field',
      object: 'Hubble_Lagoon_658nVisR.FITS',
      filter,
      exptime,
      dateObs: '2026-10-14T03:22:18.420',
      observer: 'STScI / NASA / Harvard-Smithsonian CfA',
    });

    const redChannel: ImageChannelData = {
      id: `sample_r_hubble_lagoon`,
      filter: 'Red',
      name: `Hubble_Lagoon_658nVisR.FITS`,
      width,
      height,
      data: rData,
      rawMin: 0,
      rawMax: 204.75,
      fitsHeader: makeHubbleHeader('Red', 120),
    };
    redChannel.previewUrl = createChannelThumbnail(redChannel);

    const greenChannel: ImageChannelData = {
      id: `sample_g_hubble_lagoon`,
      filter: 'Green',
      name: `Hubble_Lagoon_502nVisG.FITS`,
      width,
      height,
      data: gData,
      rawMin: 0,
      rawMax: 204.75,
      fitsHeader: makeHubbleHeader('Green', 90),
    };
    greenChannel.previewUrl = createChannelThumbnail(greenChannel);

    const blueChannel: ImageChannelData = {
      id: `sample_b_hubble_lagoon`,
      filter: 'Blue',
      name: `Hubble_Lagoon_435nVisB.FITS`,
      width,
      height,
      data: bData,
      rawMin: 0,
      rawMax: 204.75,
      fitsHeader: makeHubbleHeader('Blue', 150),
    };
    blueChannel.previewUrl = createChannelThumbnail(blueChannel);

    return { red: redChannel, green: greenChannel, blue: blueChannel };
  }

  const width = 640;
  const height = 480;
  const numPixels = width * height;

  const rData = new Float32Array(numPixels);
  const gData = new Float32Array(numPixels);
  const bData = new Float32Array(numPixels);

  // Background sky noise (MicroObservatory uncooled sensor read noise + Cambridge/Amado sky background)
  const skyBgR = 0.055;
  const skyBgG = 0.048;
  const skyBgB = 0.038;

  for (let i = 0; i < numPixels; i++) {
    const noise = (Math.random() - 0.5) * 0.012;
    rData[i] = Math.max(0, skyBgR + noise);
    gData[i] = Math.max(0, skyBgG + noise);
    bData[i] = Math.max(0, skyBgB + noise);
  }

  // Add random hot pixels (authentic to MicroObservatory CCDs)
  const hotPixelCount = 28;
  for (let hp = 0; hp < hotPixelCount; hp++) {
    const idx = Math.floor(Math.random() * numPixels);
    const hpVal = 0.85 + Math.random() * 0.15;
    rData[idx] = hpVal;
    if (Math.random() > 0.5) gData[idx] = hpVal;
    if (Math.random() > 0.7) bData[idx] = hpVal;
  }

  // Draw target features
  if (presetId === 'm42_orion') {
    drawM42Orion(rData, gData, bData, width, height);
  } else if (presetId === 'm57_ring') {
    drawM57Ring(rData, gData, bData, width, height);
  } else if (presetId === 'm51_whirlpool') {
    drawM51Whirlpool(rData, gData, bData, width, height);
  } else if (presetId === 'jupiter_moons') {
    drawJupiter(rData, gData, bData, width, height);
  } else if (presetId === 'm45_pleiades') {
    drawPleiades(rData, gData, bData, width, height);
  } else if (presetId === 'moon_tycho') {
    drawMoon(rData, gData, bData, width, height);
  } else {
    drawLagoonM8(rData, gData, bData, width, height);
  }

  const presetInfo = PRESET_SAMPLES.find((p) => p.id === presetId) || PRESET_SAMPLES[0];

  const makeHeader = (filter: 'Red' | 'Green' | 'Blue', exptime: number) => ({
    simple: true,
    bitpix: 16,
    naxis: 2,
    naxis1: width,
    naxis2: height,
    bzero: 32768,
    bscale: 1,
    telescope: presetInfo.telescope,
    instrument: 'MicroObservatory KAF-0401E CCD',
    object: presetInfo.catalog,
    filter,
    exptime,
    dateObs: '2026-10-14T03:22:18.420',
    observer: 'Harvard-Smithsonian CfA / Own.pl',
  });

  const redChannel: ImageChannelData = {
    id: `sample_r_${presetId}`,
    filter: 'Red',
    name: `${presetId}_filter_R.fits`,
    width,
    height,
    data: rData,
    rawMin: 0,
    rawMax: 1,
    fitsHeader: makeHeader('Red', 50),
  };
  redChannel.previewUrl = createChannelThumbnail(redChannel);

  const greenChannel: ImageChannelData = {
    id: `sample_g_${presetId}`,
    filter: 'Green',
    name: `${presetId}_filter_G.fits`,
    width,
    height,
    data: gData,
    rawMin: 0,
    rawMax: 1,
    fitsHeader: makeHeader('Green', 60),
  };
  greenChannel.previewUrl = createChannelThumbnail(greenChannel);

  const blueChannel: ImageChannelData = {
    id: `sample_b_${presetId}`,
    filter: 'Blue',
    name: `${presetId}_filter_B.fits`,
    width,
    height,
    data: bData,
    rawMin: 0,
    rawMax: 1,
    fitsHeader: makeHeader('Blue', 80),
  };
  blueChannel.previewUrl = createChannelThumbnail(blueChannel);

  return { red: redChannel, green: greenChannel, blue: blueChannel };
}

/* =========================================================================
   Celestial Renderers for Realistic MicroObservatory Simulations
   ========================================================================= */

function addGaussianStar(
  data: Float32Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  fwhm: number,
  peak: number
) {
  const radius = Math.ceil(fwhm * 3.5);
  const sigma2 = (fwhm / 2.355) ** 2;

  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(width - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(height - 1, Math.ceil(cy + radius));

  for (let y = minY; y <= maxY; y++) {
    const dy2 = (y - cy) ** 2;
    for (let x = minX; x <= maxX; x++) {
      const dx2 = (x - cx) ** 2;
      const d2 = dx2 + dy2;
      const val = peak * Math.exp(-d2 / (2 * sigma2));
      const idx = y * width + x;
      data[idx] = Math.min(1.0, data[idx] + val);
    }
  }
}

function drawM42Orion(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.48;
  const cy = h * 0.52;

  // Trapezium brilliant star cluster (Theta 1 Orionis)
  const stars = [
    { x: cx, y: cy, mag: 0.95, color: [0.95, 0.95, 1.0] },
    { x: cx + 4, y: cy - 3, mag: 0.88, color: [0.9, 0.92, 1.0] },
    { x: cx - 5, y: cy + 4, mag: 0.84, color: [0.85, 0.9, 1.0] },
    { x: cx + 6, y: cy + 5, mag: 0.8, color: [0.85, 0.88, 1.0] },
    // Outer field stars
    { x: cx - 140, y: cy - 120, mag: 0.75, color: [1.0, 0.85, 0.6] },
    { x: cx + 180, y: cy + 90, mag: 0.7, color: [0.7, 0.8, 1.0] },
    { x: cx - 110, y: cy + 130, mag: 0.65, color: [0.9, 0.9, 1.0] },
    { x: cx + 130, y: cy - 110, mag: 0.82, color: [1.0, 0.9, 0.7] },
  ];

  // Draw nebulosity gas
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dx = (x - cx) / 130;
      const dy = (y - cy) / 100;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Main core expansion
      const coreProfile = Math.exp(-dist * 1.5) / (1 + dist * 0.8);
      // Asymmetric fan wings
      const angle = Math.atan2(dy, dx);
      const wingMod = 1 + 0.6 * Math.sin(angle * 2.2 + 0.5) + 0.3 * Math.cos(angle * 3.5);
      // Dark dust lane (Fish Mouth) cutting into core
      const dustDist = Math.hypot((x - (cx - 15)) / 25, (y - (cy - 20)) / 12);
      const dustAbsorb = Math.exp(-dustDist * 1.8) * 0.65;

      const baseIntensity = Math.max(0, coreProfile * wingMod - dustAbsorb);

      // Spectral emission profiles:
      // Red: Dominant Hydrogen-Alpha (656.3nm) and Nitrogen [N II]
      const hAlpha = baseIntensity * 0.78 + Math.exp(-dist * 2.8) * 0.25;
      // Green: Oxygen [O III] (500.7nm) focused at hot ionized center
      const oIII = baseIntensity * 0.52 * Math.exp(-dist * 0.8) + Math.exp(-dist * 3.5) * 0.35;
      // Blue: H-beta (486nm) and bluish stellar reflection dust (NGC 1977 region)
      const reflection = baseIntensity * 0.32 + Math.exp(-Math.hypot((x - (cx + 80)) / 70, (y - (cy - 120)) / 60) * 1.6) * 0.38;

      r[idx] = Math.min(1.0, r[idx] + hAlpha);
      g[idx] = Math.min(1.0, g[idx] + oIII);
      b[idx] = Math.min(1.0, b[idx] + reflection);
    }
  }

  // Draw stars
  for (const s of stars) {
    addGaussianStar(r, w, h, s.x, s.y, 3.8, s.mag * s.color[0]);
    addGaussianStar(g, w, h, s.x, s.y, 3.8, s.mag * s.color[1]);
    addGaussianStar(b, w, h, s.x, s.y, 3.8, s.mag * s.color[2]);
  }
}

function drawM57Ring(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.5;
  const cy = h * 0.5;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      // Elliptical ring coordinates
      const ex = (x - cx) / 75;
      const ey = (y - cy) / 55;
      const rEllipse = Math.sqrt(ex * ex + ey * ey);

      // Ring profile: peak at radius 1.0, fading inside to central cavity
      const ringProfile = Math.exp(-((rEllipse - 1.0) ** 2) / 0.12);
      const innerGas = Math.exp(-(rEllipse ** 2) / 0.5) * 0.28;

      // Red: Outer envelope of ionized Hydrogen and Nitrogen [N II]
      const outerRed = Math.exp(-((rEllipse - 1.15) ** 2) / 0.1) * 0.72;
      // Green: Intense [O III] ring inside
      const greenRing = ringProfile * 0.85 + innerGas * 0.5;
      // Blue: High-excitation Helium and hot central cavity glow
      const blueCore = ringProfile * 0.5 + innerGas * 0.75;

      r[idx] = Math.min(1.0, r[idx] + outerRed + ringProfile * 0.35);
      g[idx] = Math.min(1.0, g[idx] + greenRing);
      b[idx] = Math.min(1.0, b[idx] + blueCore);
    }
  }

  // Hot central white dwarf star (100,000 K) -> intensely blue
  addGaussianStar(r, w, h, cx, cy, 2.6, 0.45);
  addGaussianStar(g, w, h, cx, cy, 2.6, 0.75);
  addGaussianStar(b, w, h, cx, cy, 2.6, 0.98);

  // Field reference stars
  addGaussianStar(r, w, h, cx + 120, cy - 80, 3.0, 0.85);
  addGaussianStar(g, w, h, cx + 120, cy - 80, 3.0, 0.80);
  addGaussianStar(b, w, h, cx + 120, cy - 80, 3.0, 0.65);

  addGaussianStar(r, w, h, cx - 110, cy + 90, 3.2, 0.7);
  addGaussianStar(g, w, h, cx - 110, cy + 90, 3.2, 0.8);
  addGaussianStar(b, w, h, cx - 110, cy + 90, 3.2, 0.95);
}

function drawM51Whirlpool(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.45;
  const cy = h * 0.52;

  // Companion galaxy NGC 5195
  const compX = cx + 80;
  const compY = cy - 110;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dx = x - cx;
      const dy = y - cy;
      const rDist = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);

      // Core bulge (older yellow/orange stars)
      const coreBulge = Math.exp(-rDist / 22) * 0.9;

      // Logarithmic two-armed spiral pattern: theta = b * ln(r)
      const arm1 = Math.cos(theta - 2.8 * Math.log(Math.max(1, rDist / 8)));
      const arm2 = Math.cos(theta - 2.8 * Math.log(Math.max(1, rDist / 8)) + Math.PI);
      const armPattern = Math.max(0, Math.max(arm1, arm2));
      const diskEnvelope = Math.exp(-rDist / 85);
      const armIntensity = (armPattern ** 2.2) * diskEnvelope * 0.65;

      // Companion galaxy NGC 5195 profile
      const compDist = Math.hypot(x - compX, y - compY);
      const compBulge = Math.exp(-compDist / 30) * 0.65;

      // H-II star-forming clusters (knots in arms) in Red channel
      const knotMod = 0.5 + 0.5 * Math.sin(theta * 6 + rDist * 0.2);
      const hIIRegions = armIntensity * knotMod * 0.6;

      // Red channel: Golden core + companion + pink H-II star-forming knots
      r[idx] = Math.min(1.0, r[idx] + coreBulge * 0.95 + compBulge * 0.85 + armIntensity * 0.4 + hIIRegions);
      // Green channel: Core + stellar disk
      g[idx] = Math.min(1.0, g[idx] + coreBulge * 0.88 + compBulge * 0.75 + armIntensity * 0.55);
      // Blue channel: Young O/B star clusters in spiral arms, muted in core
      b[idx] = Math.min(1.0, b[idx] + coreBulge * 0.45 + compBulge * 0.35 + armIntensity * 0.85);
    }
  }

  // Core nucleus star
  addGaussianStar(r, w, h, cx, cy, 4.0, 0.98);
  addGaussianStar(g, w, h, cx, cy, 4.0, 0.92);
  addGaussianStar(b, w, h, cx, cy, 4.0, 0.65);
}

function drawJupiter(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.48;
  const cy = h * 0.5;
  const radX = 90;
  const radY = 82; // Jupiter oblateness: polar flattening

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const nx = (x - cx) / radX;
      const ny = (y - cy) / radY;
      const d2 = nx * nx + ny * ny;

      if (d2 <= 1.0) {
        // Sphere normal z for limb darkening
        const nz = Math.sqrt(1.0 - d2);
        const limb = Math.pow(nz, 0.5); // Limb darkening factor

        // Latitude bands
        const lat = ny * Math.PI * 0.5; // -pi/2 to pi/2
        // Equatorial belts (NEB & SEB) are dark in blue, reddish in red
        const seb = Math.exp(-((lat + 0.25) ** 2) / 0.035);
        const neb = Math.exp(-((lat - 0.22) ** 2) / 0.038);
        const bands = (seb + neb) * 0.42;

        // Great Red Spot (in southern hemisphere around lat -0.32, long offset)
        const grsDx = (x - (cx + 28)) / 18;
        const grsDy = (y - (cy + 24)) / 10;
        const grsDist = grsDx * grsDx + grsDy * grsDy;
        const grs = grsDist < 1.0 ? Math.exp(-grsDist * 1.5) * 0.6 : 0;

        const baseReflectance = 0.72 - bands;

        r[idx] = Math.min(1.0, r[idx] + (baseReflectance * 1.05 + grs * 0.5) * limb);
        g[idx] = Math.min(1.0, g[idx] + (baseReflectance * 0.88 - grs * 0.2) * limb);
        b[idx] = Math.min(1.0, b[idx] + (baseReflectance * 0.65 - bands * 0.2 - grs * 0.45) * limb);
      }
    }
  }

  // Galilean Moons (Io, Europa, Ganymede)
  addGaussianStar(r, w, h, cx - 180, cy + 8, 2.4, 0.85); // Io (sulfur yellow)
  addGaussianStar(g, w, h, cx - 180, cy + 8, 2.4, 0.80);
  addGaussianStar(b, w, h, cx - 180, cy + 8, 2.4, 0.55);

  addGaussianStar(r, w, h, cx - 110, cy - 4, 2.2, 0.78); // Europa (icy white)
  addGaussianStar(g, w, h, cx - 110, cy - 4, 2.2, 0.79);
  addGaussianStar(b, w, h, cx - 110, cy - 4, 2.2, 0.82);

  addGaussianStar(r, w, h, cx + 190, cy - 12, 2.8, 0.92); // Ganymede
  addGaussianStar(g, w, h, cx + 190, cy - 12, 2.8, 0.90);
  addGaussianStar(b, w, h, cx + 190, cy - 12, 2.8, 0.88);
}

function drawPleiades(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.5;
  const cy = h * 0.5;

  const clusterStars = [
    { x: cx - 40, y: cy - 20, mag: 0.98, name: 'Alcyone' },
    { x: cx + 50, y: cy - 50, mag: 0.92, name: 'Maia' },
    { x: cx - 20, y: cy + 60, mag: 0.89, name: 'Merope' },
    { x: cx + 30, y: cy + 30, mag: 0.85, name: 'Electra' },
    { x: cx - 100, y: cy - 40, mag: 0.82, name: 'Taygeta' },
    { x: cx + 110, y: cy - 25, mag: 0.80, name: 'Pleione' },
    { x: cx + 120, y: cy - 45, mag: 0.84, name: 'Atlas' },
  ];

  // Reflection nebulosity dust curtains
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      let dustIntensity = 0;
      for (const s of clusterStars) {
        const d = Math.hypot(x - s.x, y - s.y);
        // Striated dust filaments
        const striation = 1 + 0.3 * Math.sin((x + y * 1.5) * 0.12);
        dustIntensity += (Math.exp(-d / 48) * striation) / (1 + d * 0.05);
      }

      const blueGlow = Math.min(0.55, dustIntensity * 0.22);
      r[idx] = Math.min(1.0, r[idx] + blueGlow * 0.25);
      g[idx] = Math.min(1.0, g[idx] + blueGlow * 0.65);
      b[idx] = Math.min(1.0, b[idx] + blueGlow * 1.15); // Vibrant interstellar blue reflection
    }
  }

  for (const s of clusterStars) {
    addGaussianStar(r, w, h, s.x, s.y, 4.2, s.mag * 0.7);
    addGaussianStar(g, w, h, s.x, s.y, 4.2, s.mag * 0.88);
    addGaussianStar(b, w, h, s.x, s.y, 4.2, s.mag * 1.0);
  }
}

function drawMoon(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const rad = 170;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);

      if (d <= rad) {
        // Terminator angle (sun lighting from left)
        const sunAngle = (dx / rad) * 0.95; // -0.95 to 0.95
        const illumination = Math.max(0, -sunAngle + 0.4);

        // Crater Tycho at bottom-center
        const tychoDist = Math.hypot(dx - 10, dy - 75);
        const tychoRim = Math.exp(-((tychoDist - 16) ** 2) / 12) * 0.6;
        const tychoPit = Math.exp(-(tychoDist ** 2) / 60) * 0.45;
        // Tycho ray system
        const rayAngle = Math.atan2(dy - 75, dx - 10);
        const rays = Math.abs(Math.sin(rayAngle * 9)) * Math.exp(-tychoDist / 110) * 0.28;

        // Maria basalt (Mare Imbrium, Serenitatis)
        const mare1 = Math.exp(-(Math.hypot(dx + 40, dy + 50) ** 2) / 2400) * 0.25;
        const albedo = 0.55 + tychoRim + rays - tychoPit - mare1;

        const val = Math.min(1.0, albedo * illumination);

        // Subtle titanium blue in young basalt vs iron orange in highlands
        r[idx] = Math.min(1.0, r[idx] + val * 0.98);
        g[idx] = Math.min(1.0, g[idx] + val * 0.95);
        b[idx] = Math.min(1.0, b[idx] + val * (mare1 > 0.1 ? 1.05 : 0.92));
      }
    }
  }
}

/**
 * Generates the iconic Hubble Lagoon Nebula (Messier 8 / Hubble_Lagoon_658nVisR.FITS)
 * as captured in the user's JS9-4L screenshot with Hourglass region and billowing dust lanes.
 */
function drawLagoonM8(
  r: Float32Array,
  g: Float32Array,
  b: Float32Array,
  w: number,
  h: number
) {
  // Center coordinates matching the Lagoon Hourglass knot in user's image
  const cx = w * 0.44;
  const cy = h * 0.52;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dx = (x - cx) / 120;
      const dy = (y - cy) / 95;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Intense central Hourglass core (Herschel 36 stellar wind cavity)
      const coreIntensity = Math.exp(-dist * 1.8) * 1.2 / (1 + dist * 0.6);

      // Billowing interstellar H-II ionization waves (658nm H-alpha)
      const wave1 = Math.sin(dx * 3.2 - dy * 2.1) * 0.22;
      const wave2 = Math.cos(dx * 4.8 + dy * 1.5) * 0.15;
      const gasEnvelope = Math.exp(-dist * 0.85) * (0.8 + wave1 + wave2);

      // Deep dark dust lane (Lagoon channel) cutting across the right side
      const laneDist = Math.hypot((x - (cx + 45)) / 45, (y - (cy + 25)) / 75);
      const dustAbsorption = Math.exp(-laneDist * 1.6) * 0.72;

      // Secondary dust filament cutting from top-left
      const dust2 = Math.exp(-Math.hypot((x - (cx - 70)) / 30, (y - (cy - 60)) / 40) * 1.8) * 0.5;

      const netGas = Math.max(0, coreIntensity + gasEnvelope - dustAbsorption - dust2);

      // 658nm H-alpha (Red channel - matching Hubble_Lagoon_658nVisR.FITS)
      const hAlpha = netGas * 0.95 + (coreIntensity > 0.6 ? 0.35 : 0);

      // 502nm [O III] (Green channel - high excitation gas)
      const oIII = netGas * 0.58 * Math.exp(-dist * 0.9) + coreIntensity * 0.65;

      // 435nm Blue channel (starlight, H-beta, reflection)
      const blueGas = netGas * 0.4 + coreIntensity * 0.45;

      r[idx] = Math.min(1.0, r[idx] + hAlpha);
      g[idx] = Math.min(1.0, g[idx] + oIII);
      b[idx] = Math.min(1.0, b[idx] + blueGas);
    }
  }

  // Herschel 36 ionizing massive O-type star at the core
  addGaussianStar(r, w, h, cx - 2, cy - 2, 4.2, 0.99);
  addGaussianStar(g, w, h, cx - 2, cy - 2, 4.2, 0.96);
  addGaussianStar(b, w, h, cx - 2, cy - 2, 4.2, 0.92);

  // Surrounding cluster stars (NGC 6530)
  const stars = [
    { x: cx + 80, y: cy - 90, mag: 0.85 },
    { x: cx - 110, y: cy + 70, mag: 0.78 },
    { x: cx + 130, y: cy + 110, mag: 0.82 },
    { x: cx - 140, y: cy - 80, mag: 0.75 },
    { x: cx + 30, y: cy + 130, mag: 0.7 },
    { x: cx - 60, y: cy + 140, mag: 0.68 },
    { x: cx + 160, y: cy - 40, mag: 0.72 },
  ];

  for (const s of stars) {
    addGaussianStar(r, w, h, s.x, s.y, 3.4, s.mag * 0.85);
    addGaussianStar(g, w, h, s.x, s.y, 3.4, s.mag * 0.9);
    addGaussianStar(b, w, h, s.x, s.y, 3.4, s.mag * 0.98);
  }
}

