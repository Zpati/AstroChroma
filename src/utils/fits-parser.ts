import { FITSHeader, ImageChannelData, AstroFilter } from '../types/astronomy';

type FitsCard = { key: string; value: string; comment?: string };

const BLOCK_SIZE = 2880;
const CARD_SIZE = 80;
const MAX_HDUS = 64;
const STRUCTURAL_KEY = /^(SIMPLE|XTENSION|BITPIX|NAXIS\d*|EXTEND|PCOUNT|GCOUNT)$/;

function parseCard(cardStr: string): FitsCard | null {
  const key = cardStr.substring(0, 8).trim();
  if (!key) return null;

  let value = '';
  let comment = '';
  const eqIdx = cardStr.indexOf('=', 8);
  if (eqIdx !== -1 && eqIdx < 12) {
    const valCommentStr = cardStr.substring(eqIdx + 1).trimStart();
    if (valCommentStr.startsWith("'")) {
      // Tirnak icindeki '/' yorum degildir; '' kacisi tek tirnak demektir
      let i = 1;
      while (i < valCommentStr.length) {
        if (valCommentStr[i] === "'") {
          if (valCommentStr[i + 1] !== "'") break;
          value += "'";
          i += 2;
          continue;
        }
        value += valCommentStr[i];
        i++;
      }
      value = value.trim();
      const rest = valCommentStr.substring(i + 1);
      const slashIdx = rest.indexOf('/');
      if (slashIdx !== -1) comment = rest.substring(slashIdx + 1).trim();
    } else {
      const slashIdx = valCommentStr.indexOf('/');
      if (slashIdx !== -1) {
        value = valCommentStr.substring(0, slashIdx).trim();
        comment = valCommentStr.substring(slashIdx + 1).trim();
      } else {
        value = valCommentStr.trim();
      }
    }
  } else {
    // Comment or History card
    comment = cardStr.substring(8).trim();
  }
  return { key, value, comment };
}

/** Reads one header (2880-byte blocks until END). Returns null if END is missing. */
function readHeader(bytes: Uint8Array, start: number): { cards: FitsCard[]; dataStart: number } | null {
  const cards: FitsCard[] = [];
  for (let offset = start; offset + BLOCK_SIZE <= bytes.length; offset += BLOCK_SIZE) {
    for (let c = 0; c < 36; c++) {
      const cardOffset = offset + c * CARD_SIZE;
      const cardStr = String.fromCharCode(...bytes.subarray(cardOffset, cardOffset + CARD_SIZE));
      if (cardStr.substring(0, 8).trim() === 'END') {
        return { cards, dataStart: offset + BLOCK_SIZE };
      }
      const card = parseCard(cardStr);
      if (card) cards.push(card);
    }
  }
  return null;
}

function cardValue(cards: FitsCard[], key: string): string | undefined {
  return cards.find((c) => c.key.toUpperCase() === key)?.value;
}

function cardInt(cards: FitsCard[], key: string, fallback: number): number {
  const v = parseInt(cardValue(cards, key) || '', 10);
  return Number.isFinite(v) ? v : fallback;
}

/** Padded byte length of an HDU's data unit. */
function dataUnitBytes(cards: FitsCard[]): number {
  const naxis = cardInt(cards, 'NAXIS', 0);
  if (naxis === 0) return 0;
  let count = 1;
  for (let n = 1; n <= naxis; n++) count *= cardInt(cards, `NAXIS${n}`, 0);
  const bytes =
    (Math.abs(cardInt(cards, 'BITPIX', 8)) / 8) *
    cardInt(cards, 'GCOUNT', 1) *
    (cardInt(cards, 'PCOUNT', 0) + count);
  return Math.ceil(bytes / BLOCK_SIZE) * BLOCK_SIZE;
}

function isImageHdu(cards: FitsCard[], isPrimary: boolean): boolean {
  if (!isPrimary && (cardValue(cards, 'XTENSION') || '').toUpperCase() !== 'IMAGE') return false;
  return (
    cardInt(cards, 'NAXIS', 0) >= 2 &&
    cardInt(cards, 'NAXIS1', 0) > 0 &&
    cardInt(cards, 'NAXIS2', 0) > 0
  );
}

/**
 * Robust in-browser FITS (Flexible Image Transport System) parser.
 * Handles 8-bit, 16/32/64-bit integer (with BZERO/BSCALE/BLANK) and 32/64-bit
 * IEEE floating point Big-Endian data, in the primary HDU or the first IMAGE extension.
 */
export function parseFITS(buffer: ArrayBuffer, fileName: string, plane = 0): ImageChannelData {
  const bytes = new Uint8Array(buffer);
  const dataView = new DataView(buffer);

  const primary = readHeader(bytes, 0);
  if (!primary) {
    throw new Error('Geçersiz FITS dosyası: Header sonu (END bloğu) bulunamadı.');
  }

  // Goruntu ana HDU'da degilse (NAXIS=0, Hubble/JWST gibi) ilk IMAGE uzantisini bul
  let image = primary;
  let sawCompressed = false;
  if (!isImageHdu(primary.cards, true)) {
    let next: typeof primary | null = null;
    let offset = primary.dataStart + dataUnitBytes(primary.cards);
    for (let n = 0; n < MAX_HDUS && offset < bytes.length; n++) {
      const hdu = readHeader(bytes, offset);
      if (!hdu) break;
      if (isImageHdu(hdu.cards, false)) {
        next = hdu;
        break;
      }
      if ((cardValue(hdu.cards, 'ZIMAGE') || '').toUpperCase() === 'T') sawCompressed = true;
      offset = hdu.dataStart + dataUnitBytes(hdu.cards);
    }
    if (!next) {
      if (sawCompressed) {
        throw new Error(
          'Sıkıştırılmış FITS (tile-compressed, .fz) henüz desteklenmiyor. Dosyayı önce funpack ile açın.'
        );
      }
      const naxis = cardInt(primary.cards, 'NAXIS', 2);
      throw new Error(
        `Desteklenmeyen FITS boyutu: ${cardInt(primary.cards, 'NAXIS1', 0)}x${cardInt(primary.cards, 'NAXIS2', 0)} (NAXIS=${naxis})`
      );
    }
    image = next;
  }

  const imgCards = image.cards;
  const headerEndOffset = image.dataStart;
  // Metadata often lives only in the primary header when the image is in an extension
  const meta = (key: string): string | undefined =>
    cardValue(imgCards, key) || (image === primary ? undefined : cardValue(primary.cards, key));

  const bitpix = cardInt(imgCards, 'BITPIX', 16);
  const naxis = cardInt(imgCards, 'NAXIS', 2);
  const naxis1 = cardInt(imgCards, 'NAXIS1', 0);
  const naxis2 = cardInt(imgCards, 'NAXIS2', 0);
  const bzero = parseFloat(cardValue(imgCards, 'BZERO') || '0');
  const bscale = parseFloat(cardValue(imgCards, 'BSCALE') || '1');
  const blankStr = bitpix > 0 ? cardValue(imgCards, 'BLANK') : undefined;
  const blank = blankStr !== undefined ? parseInt(blankStr, 10) : NaN;
  const telescope = meta('TELESCOP') || meta('OBSERVAT') || 'MicroObservatory';
  const objectName = meta('OBJECT') || meta('TARGET') || 'Bilinmeyen Nesne';
  const rawFilter = meta('FILTER') || meta('FILTNAM') || '';
  const exptime = parseFloat(meta('EXPTIME') || meta('EXPOSURE') || '0');
  const dateObs = meta('DATE-OBS') || meta('DATE') || '';
  const instrument = meta('INSTRUME') || 'MicroObservatory CCD';
  const observer = meta('OBSERVER') || meta('AUTHOR') || '';

  const readRaw: ((p: number) => number) | null =
    bitpix === 8 ? (p) => dataView.getUint8(p)
    : bitpix === 16 ? (p) => dataView.getInt16(p, false)
    : bitpix === 32 ? (p) => dataView.getInt32(p, false)
    : bitpix === 64 ? (p) => Number(dataView.getBigInt64(p, false))
    : bitpix === -32 ? (p) => dataView.getFloat32(p, false)
    : bitpix === -64 ? (p) => dataView.getFloat64(p, false)
    : null;
  if (!readRaw) {
    throw new Error(`Desteklenmeyen FITS BITPIX değeri: ${bitpix}`);
  }
  // FITS physical value: BZERO + BSCALE * raw. BLANK marks missing integer pixels.
  const readPhysical = (p: number): number => {
    const raw = readRaw(p);
    return raw === blank ? NaN : bzero + bscale * raw;
  };

  const numPixels = naxis1 * naxis2;
  const rawFloats = new Float32Array(numPixels);
  const planes = naxis >= 3 ? cardInt(imgCards, 'NAXIS3', 1) : 1;
  const bytesPerPixel = Math.abs(bitpix) / 8;
  let readPtr = headerEndOffset + Math.min(plane, planes - 1) * numPixels * bytesPerPixel;

  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let i = 0; i < numPixels; i++) {
    if (readPtr + bytesPerPixel > buffer.byteLength) break;
    const val = readPhysical(readPtr);
    readPtr += bytesPerPixel;

    if (Number.isFinite(val)) {
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;
    }
    rawFloats[i] = val;
  }

  if (minVal === Infinity || maxVal === -Infinity || maxVal <= minVal) {
    minVal = 0;
    maxVal = 1;
  }

  // Kanallar arasi oranlari korumak icin ortak olcek:
  // RGB kupte tum duzlemlerin siniri, ayri dosyalarda basliktaki DATAMIN/DATAMAX
  const dataMin = parseFloat(cardValue(imgCards, 'DATAMIN') || '');
  const dataMax = parseFloat(cardValue(imgCards, 'DATAMAX') || '');
  if (planes > 1) {
    const end = Math.min(buffer.byteLength, headerEndOffset + planes * numPixels * bytesPerPixel);
    for (let p = headerEndOffset; p + bytesPerPixel <= end; p += bytesPerPixel) {
      const v = readPhysical(p);
      if (Number.isFinite(v)) {
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
  } else if (dataMin <= minVal && dataMax >= maxVal && dataMax > dataMin) {
    minVal = dataMin;
    maxVal = dataMax;
  }

  // FITS coordinates: row 0 is bottom by standard convention.
  // We flip vertically to match standard image display (row 0 at top)
  const normalized = new Float32Array(numPixels);
  const range = maxVal - minVal > 0 ? maxVal - minVal : 1;

  for (let y = 0; y < naxis2; y++) {
    const srcRow = naxis2 - 1 - y;
    for (let x = 0; x < naxis1; x++) {
      const raw = rawFloats[srcRow * naxis1 + x];
      // NaN / BLANK pixels have no signal; keep them at the black point
      normalized[y * naxis1 + x] = Number.isFinite(raw)
        ? Math.max(0, Math.min(1, (raw - minVal) / range))
        : 0;
    }
  }

  // Auto-detect filter from header or filename
  const filterType = detectFilter(rawFilter, fileName);

  const rawCards =
    image === primary
      ? imgCards
      : [...imgCards, ...primary.cards.filter((c) => !STRUCTURAL_KEY.test(c.key))];

  const header: FITSHeader = {
    simple: true,
    bitpix,
    naxis,
    naxis1,
    naxis2,
    bzero,
    bscale,
    telescope,
    instrument,
    object: objectName,
    filter: rawFilter || filterType,
    exptime,
    dateObs,
    observer,
    rawCards,
  };

  return {
    id: `fits_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    filter: filterType,
    name: fileName,
    width: naxis1,
    height: naxis2,
    data: normalized,
    rawMin: minVal,
    rawMax: maxVal,
    fitsHeader: header,
  };
}

export type NarrowBand = 'S' | 'H' | 'O';

/** Dar bant tespiti. Sayilar yalnizca tek basina gecerse sayilir (saat damgalari karismasin). */
export function detectNarrowband(filterHeader: string, fileName: string): NarrowBand | null {
  const match = (text: string): NarrowBand | null => {
    const t = text.toLowerCase();
    const token = (words: string) => new RegExp(`(^|[^a-z0-9])(${words})([^a-z0-9]|$)`).test(t);
    if (token('sii|s-ii|s2|672(nm)?|sulfur')) return 'S';
    if (token('ha|h-a|halpha|h-alpha|h_alpha|h alpha|656(nm)?|658(nm)?')) return 'H';
    if (token('oiii|o-iii|o3|500(nm)?|501(nm)?|502(nm)?')) return 'O';
    return null;
  };
  // Baslikta filtre yaziyorsa dosya adina bakilmaz
  return filterHeader.trim() ? match(filterHeader) : match(fileName);
}

/**
 * Filtre tespiti: once FITS FILTER basligi, taninmazsa dosya adi.
 */
export function detectFilter(filterHeader: string, fileName: string): AstroFilter {
  const match = (header: string, name: string): AstroFilter | null => {
    const band = detectNarrowband(header, name);
    if (band) return band === 'O' ? 'Green' : 'Red';
    const t = (header || name).toLowerCase().replace(/\.(fits|fit|fts|png|jpe?g|gif|webp)$/, '');
    const token = (words: string) => new RegExp(`(^|[^a-z0-9])(${words})([^a-z0-9]|$)`).test(t);
    if (t.includes('red') || t.includes('kırmızı') || token('r|filt_r|filter_r')) return 'Red';
    if (t.includes('green') || t.includes('yeşil') || token('g|v|filt_g|filter_g')) return 'Green';
    if (t.includes('blue') || t.includes('mavi') || token('b|hb|filt_b|filter_b|486(nm)?')) return 'Blue';
    if (t.includes('lum') || t.includes('clear') || t.includes('netlik')) return 'Luminance';
    return null;
  };
  return (filterHeader.trim() ? match(filterHeader, '') : null) ?? match('', fileName) ?? 'Red';
}
