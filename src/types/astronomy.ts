export type AstroFilter = 'Red' | 'Green' | 'Blue' | 'Luminance';

export interface FITSHeader {
  simple?: boolean;
  bitpix?: number;
  naxis?: number;
  naxis1?: number;
  naxis2?: number;
  bzero?: number;
  bscale?: number;
  telescope?: string;
  instrument?: string;
  object?: string;
  filter?: string;
  exptime?: number;
  dateObs?: string;
  observer?: string;
  origin?: string;
  rawCards?: Array<{ key: string; value: string; comment?: string }>;
}

export interface ImageChannelData {
  id: string;
  filter: AstroFilter;
  name: string;
  width: number;
  height: number;
  data: Float32Array; // Normalized [0, 1]
  rawMin: number;
  rawMax: number;
  fitsHeader?: FITSHeader;
  previewUrl?: string;
}

export type StretchAlgorithm = 'arcsinh' | 'logarithmic' | 'sqrt' | 'linear';

export type PaletteMode =
  | 'natural_rgb'
  | 'hubble_sho'
  | 'narrowband_hoo'
  | 'monochrome_zscale';

export type CalibrationPresetId =
  | 'microobservatory_standard'
  | 'g2v_solar'
  | 'nebula_emission'
  | 'neutral_linear'
  | 'planetary_high_albedo'
  | 'custom';

export interface ChannelAlignment {
  dx: number;
  dy: number;
  angle: number; // degrees
}

export type UpscaleFactor = 1 | 2 | 4;

export type WorkspaceMode = 'filtered' | 'monochrome';

export type ObjectCategory = 'nebula' | 'planetary_nebula' | 'galaxy' | 'cluster' | 'planet' | 'moon' | 'generic';

export interface ColorSettings {
  preset: CalibrationPresetId;
  paletteMode: PaletteMode;
  forceSingleMono?: boolean;
  // Per-channel multipliers (Gain)
  rGain: number;
  gGain: number;
  bGain: number;
  // Sky background subtraction offsets
  rBgOffset: number;
  gBgOffset: number;
  bBgOffset: number;
  autoSkyNeutralize: boolean;
  // NASA 2D Automatic Background Extraction (ABE)
  abeEnabled: boolean;
  abeStrength: number; // 0 to 1.4
  // IRAF ZScale & MTF / Arcsinh Stretch
  zscaleEnabled: boolean;
  zscaleContrast: number; // 0.15 to 0.65
  midtoneBalance: number; // 0.08 to 0.75 (MTF m)
  stretchAlgorithm: StretchAlgorithm;
  blackPoint: number; // 0.0 to 0.4
  whitePoint: number; // 0.5 to 1.2
  gamma: number; // 0.3 to 2.5
  arcsinhQ: number; // 1 to 45
  // Color Calibration, LinearFit Star White Balance & SCNR
  linearFitBalance: boolean; // Empirical R/G/B LinearFit + Star White Balance
  saturation: number; // 0 to 2.5
  temperature: number; // -100 to +100
  tint: number; // -100 to +100
  scnrStrength: number; // 0 to 1.0 (Green cast removal)
  starColorPreserve: number; // 0 to 1.0
  hdrDustContrast: number; // 0 to 1.0 (HDR dust lane & ionized gas depth)
  faintBoost?: number; // 0..1, yalnizca derin uzay FITS verisinde
  // Single-Channel Morphological Colorization Controls (-1.0 to +1.0)
  monoCoreTint: number;
  monoOuterTint: number;
  monoProfile?: ObjectCategory; // otomatik pilotun buldugu nesne turu, tek kanal renklendirmede
  // Linear Richardson-Lucy PSF Deconvolution, Noise Gate & Detail
  deconvIterations: number; // 0 to 8
  deconvPsfSigma: number; // 0.8 to 2.2 px
  noiseGateSigma: number; // 1.0 to 4.5 MAD sigma
  hotPixelFilter: boolean;
  detailBoost: number; // 0 to 1.5 (Luminance-masked wavelet sharpening)
  unsharpAmount: number; // legacy/extra crispness 0 to 1.5
  noiseSmooth: number; // 0 to 1.0 (Dark-sky smoothing)
  medianDenoise: boolean;
  // Scientific Drizzle Super-Resolution & Gigapixel-Style Restoration
  upscaleFactor: UpscaleFactor; // 1x, 2x, 4x
  recoverDetail: number; // 0 to 1.0
  edgeDenoise: number; // 0 to 1.0
  deartifactStrength: number; // 0 to 1.0
}

export interface PresetSample {
  id: string;
  name: string;
  nameTr: string;
  catalog: string;
  category: 'nebula' | 'galaxy' | 'planet' | 'cluster' | 'moon';
  categoryTr: string;
  description: string;
  descriptionTr: string;
  telescope: string;
  exposureInfo: string;
  suggestedPreset: CalibrationPresetId;
  suggestedStretch: StretchAlgorithm;
  hasRGB: boolean;
}

export interface PixelInspection {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  lum: number;
  hex: string;
}
