import { FITSHeader, ImageChannelData, AstroFilter } from '../types/astronomy';

/**
 * Robust in-browser FITS (Flexible Image Transport System) parser.
 * Handles 8-bit, 16-bit (signed/unsigned with BZERO), 32-bit integer,
 * and 32/64-bit IEEE floating point FITS data files in Big-Endian format.
 */
export function parseFITS(buffer: ArrayBuffer, fileName: string, plane = 0): ImageChannelData {
  const bytes = new Uint8Array(buffer);
  const dataView = new DataView(buffer);
  const cards: Array<{ key: string; value: string; comment?: string }> = [];
  
  let headerEndOffset = -1;
  const BLOCK_SIZE = 2880;
  const CARD_SIZE = 80;

  // Read header blocks (2880 bytes each)
  let offset = 0;
  let reachedEnd = false;

  while (offset + BLOCK_SIZE <= bytes.length && !reachedEnd) {
    for (let c = 0; c < 36; c++) {
      const cardOffset = offset + c * CARD_SIZE;
      const cardBytes = bytes.subarray(cardOffset, cardOffset + CARD_SIZE);
      const cardStr = String.fromCharCode(...cardBytes);
      const key = cardStr.substring(0, 8).trim();

      if (key === 'END') {
        reachedEnd = true;
        headerEndOffset = offset + BLOCK_SIZE; // Data starts at next 2880-byte block
        break;
      }

      if (key) {
        let value = '';
        let comment = '';
        const eqIdx = cardStr.indexOf('=', 8);
        if (eqIdx !== -1 && eqIdx < 12) {
          const valCommentStr = cardStr.substring(eqIdx + 1);
          const slashIdx = valCommentStr.indexOf('/');
          if (slashIdx !== -1) {
            value = valCommentStr.substring(0, slashIdx).trim();
            comment = valCommentStr.substring(slashIdx + 1).trim();
          } else {
            value = valCommentStr.trim();
          }
        } else {
          // Comment or History card
          comment = cardStr.substring(8).trim();
        }
        // Clean single quotes if string
        if (value.startsWith("'") && value.endsWith("'")) {
          value = value.substring(1, value.length - 1).trim();
        }
        cards.push({ key, value, comment });
      }
    }
    offset += BLOCK_SIZE;
  }

  if (headerEndOffset === -1) {
    throw new Error('Geçersiz FITS dosyası: Header sonu (END bloğu) bulunamadı.');
  }

  // Helper to extract key value
  const getCardValue = (keyToFind: string): string | undefined => {
    const card = cards.find(c => c.key.toUpperCase() === keyToFind.toUpperCase());
    return card ? card.value : undefined;
  };

  const bitpix = parseInt(getCardValue('BITPIX') || '16', 10);
  const naxis = parseInt(getCardValue('NAXIS') || '2', 10);
  const naxis1 = parseInt(getCardValue('NAXIS1') || '0', 10);
  const naxis2 = parseInt(getCardValue('NAXIS2') || '0', 10);
  const bzero = parseFloat(getCardValue('BZERO') || '0');
  const bscale = parseFloat(getCardValue('BSCALE') || '1');
  const telescope = getCardValue('TELESCOP') || getCardValue('OBSERVAT') || 'MicroObservatory';
  const objectName = getCardValue('OBJECT') || getCardValue('TARGET') || 'Bilinmeyen Nesne';
  const rawFilter = getCardValue('FILTER') || getCardValue('FILTNAM') || '';
  const exptime = parseFloat(getCardValue('EXPTIME') || getCardValue('EXPOSURE') || '0');
  const dateObs = getCardValue('DATE-OBS') || getCardValue('DATE') || '';
  const instrument = getCardValue('INSTRUME') || 'MicroObservatory CCD';
  const observer = getCardValue('OBSERVER') || getCardValue('AUTHOR') || '';

  if (naxis < 2 || naxis1 <= 0 || naxis2 <= 0) {
    throw new Error(`Desteklenmeyen FITS boyutu: ${naxis1}x${naxis2} (NAXIS=${naxis})`);
  }

  const numPixels = naxis1 * naxis2;
  const rawFloats = new Float32Array(numPixels);
  const planes = naxis === 3 ? parseInt(getCardValue('NAXIS3') || '1', 10) : 1;
  const bytesPerPixel = Math.abs(bitpix) / 8;
  let readPtr = headerEndOffset + Math.min(plane, planes - 1) * numPixels * bytesPerPixel;

  let minVal = Infinity;
  let maxVal = -Infinity;

  // Read pixel data based on BITPIX
  for (let i = 0; i < numPixels; i++) {
    let val = 0;
    if (readPtr >= buffer.byteLength) break;

    if (bitpix === 8) {
      val = dataView.getUint8(readPtr);
      readPtr += 1;
    } else if (bitpix === 16) {
      // Big-endian 16-bit signed integer
      val = dataView.getInt16(readPtr, false);
      readPtr += 2;
    } else if (bitpix === 32) {
      // Big-endian 32-bit signed integer
      val = dataView.getInt32(readPtr, false);
      readPtr += 4;
    } else if (bitpix === -32) {
      // Big-endian IEEE single float
      val = dataView.getFloat32(readPtr, false);
      readPtr += 4;
    } else if (bitpix === -64) {
      // Big-endian IEEE double float
      val = dataView.getFloat64(readPtr, false);
      readPtr += 8;
    }

    // Apply FITS physical value scaling: Value = BZERO + BSCALE * raw
    val = bzero + bscale * val;

    if (!isNaN(val) && isFinite(val)) {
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
  const dataMin = parseFloat(getCardValue('DATAMIN') || '');
  const dataMax = parseFloat(getCardValue('DATAMAX') || '');
  if (planes > 1) {
    const end = Math.min(buffer.byteLength, headerEndOffset + planes * numPixels * bytesPerPixel);
    for (let p = headerEndOffset; p + bytesPerPixel <= end; p += bytesPerPixel) {
      const raw =
        bitpix === 8 ? dataView.getUint8(p)
        : bitpix === 16 ? dataView.getInt16(p, false)
        : bitpix === 32 ? dataView.getInt32(p, false)
        : bitpix === -32 ? dataView.getFloat32(p, false)
        : dataView.getFloat64(p, false);
      const v = bzero + bscale * raw;
      if (isFinite(v)) {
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
      const srcIdx = srcRow * naxis1 + x;
      const destIdx = y * naxis1 + x;
      const v = (rawFloats[srcIdx] - minVal) / range;
      normalized[destIdx] = Math.max(0, Math.min(1, v));
    }
  }

  // Auto-detect filter from header or filename
  const filterType = detectFilter(rawFilter, fileName);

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
    rawCards: cards,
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
