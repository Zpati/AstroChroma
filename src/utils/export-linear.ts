/**
 * Dogrusal (esnetilmemis) veriyi disa aktarma.
 * planes: [gri] veya [R, G, B], degerler 0..1, satir 0 = ust.
 */
const clamp01 = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0);

/** Sikistirmasiz 16 bit TIFF (little-endian) */
export function encodeTIFF16(planes: Float32Array[], width: number, height: number): Uint8Array {
  const spp = planes.length === 3 ? 3 : 1;
  const dataBytes = width * height * spp * 2;
  const entries = 10;
  const ifdOffset = 8;
  const extraOffset = ifdOffset + 2 + entries * 12 + 4;
  const dataOffset = extraOffset + (spp === 3 ? 6 : 0);
  const buf = new ArrayBuffer(dataOffset + dataBytes);
  const v = new DataView(buf);
  v.setUint16(0, 0x4949, true);
  v.setUint16(2, 42, true);
  v.setUint32(4, ifdOffset, true);
  v.setUint16(ifdOffset, entries, true);
  let p = ifdOffset + 2;
  const tag = (id: number, type: 3 | 4, count: number, value: number) => {
    v.setUint16(p, id, true);
    v.setUint16(p + 2, type, true);
    v.setUint32(p + 4, count, true);
    if (type === 3 && count === 1) v.setUint16(p + 8, value, true);
    else v.setUint32(p + 8, value, true);
    p += 12;
  };
  tag(256, 4, 1, width);
  tag(257, 4, 1, height);
  tag(258, 3, spp, spp === 3 ? extraOffset : 16);
  tag(259, 3, 1, 1);
  tag(262, 3, 1, spp === 3 ? 2 : 1);
  tag(273, 4, 1, dataOffset);
  tag(277, 3, 1, spp);
  tag(278, 4, 1, height);
  tag(279, 4, 1, dataBytes);
  tag(284, 3, 1, 1);
  v.setUint32(p, 0, true);
  if (spp === 3) for (let i = 0; i < 3; i++) v.setUint16(extraOffset + i * 2, 16, true);
  let o = dataOffset;
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < spp; c++, o += 2) v.setUint16(o, Math.round(clamp01(planes[c][i]) * 65535), true);
  }
  return new Uint8Array(buf);
}

/** 32 bit kayan noktali FITS (3 duzlem = RGB kup). FITS'te satir 0 alttadir. */
export function encodeFITS32(planes: Float32Array[], width: number, height: number): Uint8Array {
  const card = (k: string, val: string) => `${k.padEnd(8)}= ${val.padStart(20)}`.padEnd(80);
  const cards = [
    card('SIMPLE', 'T'),
    card('BITPIX', '-32'),
    card('NAXIS', planes.length === 3 ? '3' : '2'),
    card('NAXIS1', String(width)),
    card('NAXIS2', String(height)),
    ...(planes.length === 3 ? [card('NAXIS3', '3')] : []),
    'END'.padEnd(80),
  ].join('');
  const header = cards.padEnd(Math.ceil(cards.length / 2880) * 2880);
  const dataBytes = width * height * planes.length * 4;
  const out = new Uint8Array(header.length + Math.ceil(dataBytes / 2880) * 2880);
  for (let i = 0; i < header.length; i++) out[i] = header.charCodeAt(i);
  const v = new DataView(out.buffer);
  let o = header.length;
  for (const plane of planes) {
    for (let y = height - 1; y >= 0; y--) {
      for (let x = 0; x < width; x++, o += 4) v.setFloat32(o, plane[y * width + x], false);
    }
  }
  return out;
}
