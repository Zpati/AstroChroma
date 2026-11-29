import { ImageChannelData, AstroFilter } from '../types/astronomy';
import { parseFITS, detectFilter } from './fits-parser';

const MAX_RASTER_EDGE = 1280;
const MAX_FITS_PIXELS = 25_000_000;

/**
 * Averages 2x2 blocks until the frame fits under maxPixels, so very large
 * sensors do not exhaust memory in the processing pipeline.
 */
export function binLargeFrame(ch: ImageChannelData, maxPixels = MAX_FITS_PIXELS): ImageChannelData {
  let { width, height, data } = ch;
  let factor = 1;
  while (width * height > maxPixels && width >= 2 && height >= 2) {
    const w = Math.floor(width / 2);
    const h = Math.floor(height / 2);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = 2 * y * width + 2 * x;
        out[y * w + x] = (data[i] + data[i + 1] + data[i + width] + data[i + width + 1]) * 0.25;
      }
    }
    width = w;
    height = h;
    data = out;
    factor *= 2;
  }
  if (factor === 1) return ch;
  const note = {
    key: 'HISTORY',
    value: '',
    comment: `AstroChroma ${factor}x${factor} bin: ${ch.width}x${ch.height} -> ${width}x${height}`,
  };
  return {
    ...ch,
    width,
    height,
    data,
    fitsHeader: ch.fitsHeader && {
      ...ch.fitsHeader,
      rawCards: [...(ch.fitsHeader.rawCards ?? []), note],
    },
  };
}

async function decodeRasterImage(
  file: File
): Promise<{ width: number; height: number; pixels: Uint8ClampedArray; origW: number; origH: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(
          new Error(
            `"${file.name}" dosyası tarayıcı tarafından okunamadı. Desteklenen formatlar: FITS, JPG, JPEG, PNG, GIF, WebP (HEIC dosyalarını JPG olarak kaydedin).`
          )
        );
      el.src = objectUrl;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (origW <= 0 || origH <= 0) {
      throw new Error(`"${file.name}" geçersiz görüntü boyutuna sahip.`);
    }

    const scale = Math.min(1, MAX_RASTER_EDGE / Math.max(origW, origH));
    const width = Math.max(1, Math.round(origW * scale));
    const height = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D bağlamı oluşturulamadı.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);

    return { width, height, pixels: imgData.data, origW, origH };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Loads an astronomical or camera file (FITS, JPG, PNG, GIF, WebP).
 * If a single color RGB camera photo (e.g. smartphone night sky JPG) is provided,
 * automatically separates it into Red, Green, and Blue ImageChannelData layers.
 */
export async function loadAstronomicalChannels(file: File): Promise<ImageChannelData[]> {
  const fileName = file.name;
  const isFits = /\.(fits|fit|fts)$/i.test(fileName);

  if (isFits) {
    const buffer = await file.arrayBuffer();
    const first = parseFITS(buffer, fileName);
    // 3 duzlemli RGB FITS (Siril ciktisi gibi)
    if (first.fitsHeader?.naxis === 3 && buffer.byteLength >= 2880 + 3 * first.width * first.height * Math.abs(first.fitsHeader.bitpix || 16) / 8) {
      return (['Red', 'Green', 'Blue'] as const).map((filter, plane) => {
        const ch = binLargeFrame(plane === 0 ? first : parseFITS(buffer, fileName, plane));
        ch.id = `${first.id}_${filter}`;
        ch.filter = filter;
        ch.previewUrl = createChannelThumbnail(ch);
        return ch;
      });
    }
    const single = binLargeFrame(first);
    single.previewUrl = createChannelThumbnail(single);
    return [single];
  }

  const { width, height, pixels, origW, origH } = await decodeRasterImage(file);
  const count = width * height;

  // Detect whether raster image contains real RGB color information or is pure monochrome
  let maxChromaDiff = 0;
  const sampleStep = Math.max(1, Math.floor(count / 2500));
  for (let i = 0; i < count; i += sampleStep) {
    const pIdx = i * 4;
    const r = pixels[pIdx];
    const g = pixels[pIdx + 1];
    const b = pixels[pIdx + 2];
    const diff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
    if (diff > maxChromaDiff) maxChromaDiff = diff;
    if (maxChromaDiff > 12) break;
  }

  const isColorPhoto = maxChromaDiff > 6;
  const cleanTitle = fileName.replace(/\.[^/.]+$/, '');
  const nowSeed = Date.now();
  const downsampledNote =
    origW !== width || origH !== height
      ? `Akıllı Telefon / Dijital Kamera (${origW}×${origH} → ${width}×${height})`
      : 'Dijital Kamera / RGB Görüntü';

  if (isColorPhoto) {
    const rData = new Float32Array(count);
    const gData = new Float32Array(count);
    const bData = new Float32Array(count);

    let rMin = 1, rMax = 0;
    let gMin = 1, gMax = 0;
    let bMin = 1, bMax = 0;

    for (let i = 0; i < count; i++) {
      const pIdx = i * 4;
      const r = pixels[pIdx] / 255.0;
      const g = pixels[pIdx + 1] / 255.0;
      const b = pixels[pIdx + 2] / 255.0;
      rData[i] = r;
      gData[i] = g;
      bData[i] = b;
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
      if (g < gMin) gMin = g;
      if (g > gMax) gMax = g;
      if (b < bMin) bMin = b;
      if (b > bMax) bMax = b;
    }

    const makeChan = (
      filter: 'Red' | 'Green' | 'Blue',
      data: Float32Array,
      rawMin: number,
      rawMax: number
    ): ImageChannelData => {
      const ch: ImageChannelData = {
        id: `cam_${nowSeed}_${filter}_${Math.random().toString(36).substring(2, 6)}`,
        filter,
        name: fileName,
        width,
        height,
        data,
        rawMin,
        rawMax: Math.max(rawMin + 0.01, rawMax),
        fitsHeader: {
          simple: true,
          telescope: downsampledNote,
          instrument: 'RGB Kamera / Telefon Sensörü',
          object: cleanTitle,
          filter,
          naxis1: width,
          naxis2: height,
          bitpix: 8,
        },
      };
      ch.previewUrl = createChannelThumbnail(ch);
      return ch;
    };

    return [
      makeChan('Red', rData, rMin, rMax),
      makeChan('Green', gData, gMin, gMax),
      makeChan('Blue', bData, bMin, bMax),
    ];
  }

  // Monochrome raster image (e.g. MicroObservatory web GIF/PNG)
  const floatData = new Float32Array(count);
  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let i = 0; i < count; i++) {
    const pIdx = i * 4;
    const lum = 0.2126 * pixels[pIdx] + 0.7152 * pixels[pIdx + 1] + 0.0722 * pixels[pIdx + 2];
    const norm = lum / 255.0;
    floatData[i] = norm;
    if (norm < minVal) minVal = norm;
    if (norm > maxVal) maxVal = norm;
  }

  const detected = detectFilter('', fileName);
  const channel: ImageChannelData = {
    id: `img_${nowSeed}_${Math.random().toString(36).substring(2, 7)}`,
    filter: detected,
    name: fileName,
    width,
    height,
    data: floatData,
    rawMin: minVal === Infinity ? 0 : minVal,
    rawMax: maxVal === -Infinity ? 1 : maxVal,
    fitsHeader: {
      simple: true,
      telescope: downsampledNote,
      object: cleanTitle,
      filter: detected,
      naxis1: width,
      naxis2: height,
      bitpix: 8,
    },
  };
  channel.previewUrl = createChannelThumbnail(channel);
  return [channel];
}

/**
 * Loads a single channel from an astronomical or camera file (FITS, GIF, PNG, JPG, WebP).
 */
export async function loadAstronomicalFile(
  file: File,
  forcedFilter?: AstroFilter
): Promise<ImageChannelData> {
  const fileName = file.name;
  const isFits = /\.(fits|fit|fts)$/i.test(fileName);

  if (isFits) {
    const buffer = await file.arrayBuffer();
    const plane = forcedFilter === 'Green' ? 1 : forcedFilter === 'Blue' ? 2 : 0;
    const channel = binLargeFrame(parseFITS(buffer, fileName, plane));
    if (forcedFilter) {
      channel.filter = forcedFilter;
    }
    channel.previewUrl = createChannelThumbnail(channel);
    return channel;
  }

  const { width, height, pixels, origW, origH } = await decodeRasterImage(file);
  const count = width * height;
  const floatData = new Float32Array(count);
  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let i = 0; i < count; i++) {
    const pIdx = i * 4;
    let val: number;
    if (forcedFilter === 'Red') val = pixels[pIdx] / 255.0;
    else if (forcedFilter === 'Green') val = pixels[pIdx + 1] / 255.0;
    else if (forcedFilter === 'Blue') val = pixels[pIdx + 2] / 255.0;
    else val = (0.2126 * pixels[pIdx] + 0.7152 * pixels[pIdx + 1] + 0.0722 * pixels[pIdx + 2]) / 255.0;

    floatData[i] = val;
    if (val < minVal) minVal = val;
    if (val > maxVal) maxVal = val;
  }

  const detected = forcedFilter || detectFilter('', fileName);
  const channel: ImageChannelData = {
    id: `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    filter: detected,
    name: fileName,
    width,
    height,
    data: floatData,
    rawMin: minVal === Infinity ? 0 : minVal,
    rawMax: maxVal === -Infinity ? 1 : maxVal,
    fitsHeader: {
      simple: true,
      telescope:
        origW !== width || origH !== height
          ? `Kamera Görüntüsü (${origW}×${origH} → ${width}×${height})`
          : 'MicroObservatory / Kamera Görüntüsü',
      object: fileName.replace(/\.[^/.]+$/, ''),
      filter: detected,
      naxis1: width,
      naxis2: height,
      bitpix: 8,
    },
  };

  channel.previewUrl = createChannelThumbnail(channel);
  return channel;
}

/**
 * Creates a quick grayscale thumbnail preview for a channel
 */
export function createChannelThumbnail(channel: ImageChannelData): string {
  const thumbWidth = Math.min(128, channel.width);
  const scale = thumbWidth / channel.width;
  const thumbHeight = Math.max(1, Math.round(channel.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = thumbWidth;
  canvas.height = thumbHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(thumbWidth, thumbHeight);
  const pixels = imgData.data;

  for (let ty = 0; ty < thumbHeight; ty++) {
    const srcY = Math.min(channel.height - 1, Math.floor(ty / scale));
    for (let tx = 0; tx < thumbWidth; tx++) {
      const srcX = Math.min(channel.width - 1, Math.floor(tx / scale));
      const srcIdx = srcY * channel.width + srcX;
      const v = Math.round(Math.min(1, Math.max(0, channel.data[srcIdx])) * 255);

      const pIdx = (ty * thumbWidth + tx) * 4;
      pixels[pIdx] = v;
      pixels[pIdx + 1] = v;
      pixels[pIdx + 2] = v;
      pixels[pIdx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.8);
}
