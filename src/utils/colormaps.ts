export type ColormapName =
  | 'grey'
  | 'red'
  | 'green'
  | 'blue'
  | 'heat'
  | 'cool'
  | 'viridis'
  | 'magma'
  | 'inferno'
  | 'rainbow'
  | 'aips';

export interface ColormapDefinition {
  id: ColormapName;
  nameTr: string;
  nameEn: string;
  getColor: (t: number) => [number, number, number]; // t: 0..1 -> [r, g, b] 0..255
}

// Color interpolation helper
function interp(
  t: number,
  stops: Array<{ pos: number; rgb: [number, number, number] }>
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= stops[0].pos) return stops[0].rgb;
  if (clamped >= stops[stops.length - 1].pos) return stops[stops.length - 1].rgb;

  for (let i = 0; i < stops.length - 1; i++) {
    const s0 = stops[i];
    const s1 = stops[i + 1];
    if (clamped >= s0.pos && clamped <= s1.pos) {
      const f = (clamped - s0.pos) / (s1.pos - s0.pos);
      return [
        Math.round(s0.rgb[0] + f * (s1.rgb[0] - s0.rgb[0])),
        Math.round(s0.rgb[1] + f * (s1.rgb[1] - s0.rgb[1])),
        Math.round(s0.rgb[2] + f * (s1.rgb[2] - s0.rgb[2])),
      ];
    }
  }
  return stops[stops.length - 1].rgb;
}

export const COLORMAPS: Record<ColormapName, ColormapDefinition> = {
  grey: {
    id: 'grey',
    nameTr: 'Gri Tonlama (Greyscale)',
    nameEn: 'Greyscale',
    getColor: (t) => {
      const v = Math.round(t * 255);
      return [v, v, v];
    },
  },
  red: {
    id: 'red',
    nameTr: 'Kırmızı Filtre (Red)',
    nameEn: 'Red Filter',
    getColor: (t) => [Math.round(t * 255), 0, 0],
  },
  green: {
    id: 'green',
    nameTr: 'Yeşil Filtre (Green)',
    nameEn: 'Green Filter',
    getColor: (t) => [0, Math.round(t * 255), 0],
  },
  blue: {
    id: 'blue',
    nameTr: 'Mavi Filtre (Blue)',
    nameEn: 'Blue Filter',
    getColor: (t) => [0, 0, Math.round(t * 255)],
  },
  heat: {
    id: 'heat',
    nameTr: 'Isı / Termal (Heat)',
    nameEn: 'Heat / Thermal',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [0, 0, 0] },
        { pos: 0.33, rgb: [180, 0, 0] },
        { pos: 0.66, rgb: [255, 180, 0] },
        { pos: 1.0, rgb: [255, 255, 255] },
      ]),
  },
  cool: {
    id: 'cool',
    nameTr: 'Soğuk (Cool Cyan-Magenta)',
    nameEn: 'Cool Cyan-Magenta',
    getColor: (t) => [Math.round(t * 255), Math.round((1 - t) * 255), 255],
  },
  viridis: {
    id: 'viridis',
    nameTr: 'Viridis (Bilimsel)',
    nameEn: 'Viridis (Scientific)',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [68, 1, 84] },
        { pos: 0.25, rgb: [59, 82, 139] },
        { pos: 0.5, rgb: [33, 145, 140] },
        { pos: 0.75, rgb: [94, 201, 98] },
        { pos: 1.0, rgb: [253, 231, 37] },
      ]),
  },
  magma: {
    id: 'magma',
    nameTr: 'Magma',
    nameEn: 'Magma',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [0, 0, 4] },
        { pos: 0.25, rgb: [81, 18, 124] },
        { pos: 0.5, rgb: [182, 54, 121] },
        { pos: 0.75, rgb: [251, 136, 97] },
        { pos: 1.0, rgb: [252, 253, 191] },
      ]),
  },
  inferno: {
    id: 'inferno',
    nameTr: 'Inferno',
    nameEn: 'Inferno',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [0, 0, 4] },
        { pos: 0.25, rgb: [87, 16, 110] },
        { pos: 0.5, rgb: [187, 55, 84] },
        { pos: 0.75, rgb: [249, 142, 9] },
        { pos: 1.0, rgb: [252, 255, 164] },
      ]),
  },
  rainbow: {
    id: 'rainbow',
    nameTr: 'Gökkuşağı (Rainbow)',
    nameEn: 'Rainbow',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [0, 0, 180] },
        { pos: 0.2, rgb: [0, 150, 255] },
        { pos: 0.4, rgb: [0, 230, 100] },
        { pos: 0.6, rgb: [255, 255, 0] },
        { pos: 0.8, rgb: [255, 100, 0] },
        { pos: 1.0, rgb: [255, 0, 0] },
      ]),
  },
  aips: {
    id: 'aips',
    nameTr: 'AIPS (Radyo Astronomi)',
    nameEn: 'AIPS (Radio Astronomy)',
    getColor: (t) =>
      interp(t, [
        { pos: 0.0, rgb: [0, 0, 0] },
        { pos: 0.2, rgb: [0, 0, 160] },
        { pos: 0.4, rgb: [0, 180, 180] },
        { pos: 0.6, rgb: [0, 220, 0] },
        { pos: 0.8, rgb: [240, 240, 0] },
        { pos: 1.0, rgb: [255, 255, 255] },
      ]),
  },
};

/**
 * Precomputes a 256-entry Uint8Array lookup table for maximum rendering performance.
 */
export function createColormapLUT(colormapName: ColormapName): Uint8Array {
  const lut = new Uint8Array(256 * 3);
  const def = COLORMAPS[colormapName] || COLORMAPS.grey;

  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const [r, g, b] = def.getColor(t);
    lut[i * 3] = r;
    lut[i * 3 + 1] = g;
    lut[i * 3 + 2] = b;
  }

  return lut;
}
