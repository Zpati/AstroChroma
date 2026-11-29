import { ImageChannelData, PaletteMode } from '../types/astronomy';
import { detectNarrowband, NarrowBand } from './fits-parser';

export interface NarrowbandAssignment {
  r: ImageChannelData;
  g: ImageChannelData;
  b: ImageChannelData;
  palette: PaletteMode;
}

/**
 * Dar bant setlerini kanallara dagitir:
 *  SHO: S-II -> R, H-alfa -> G, O-III -> B
 *  HOO: H-alfa -> R, O-III -> G ve B
 * Dar bant seti degilse null doner.
 */
export function assignNarrowband(channels: ImageChannelData[]): NarrowbandAssignment | null {
  const bands: Partial<Record<NarrowBand, ImageChannelData>> = {};
  for (const c of channels) {
    const band = detectNarrowband(c.fitsHeader?.filter || '', c.name);
    if (band) bands[band] = c;
  }
  const { S, H, O } = bands;
  if (!H || !O) return null;
  if (S) {
    return {
      r: { ...S, filter: 'Red' },
      g: { ...H, filter: 'Green' },
      b: { ...O, filter: 'Blue' },
      palette: 'hubble_sho',
    };
  }
  return {
    r: { ...H, filter: 'Red' },
    g: { ...O, filter: 'Green' },
    b: { ...O, id: `${O.id}_b`, filter: 'Blue' },
    palette: 'narrowband_hoo',
  };
}
