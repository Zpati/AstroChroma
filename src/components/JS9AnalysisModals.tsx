import React, { useState, useEffect, useRef } from 'react';
import { X, Activity, Grid, BarChart3, Box, Download } from 'lucide-react';
import { ProcessedImageData } from '../utils/astro-processing';
import { PixelInspection, ImageChannelData } from '../types/astronomy';

interface AnalysisModalProps {
  type: 'photometry' | 'pixelGrid' | 'lineCut' | 'surface3d' | null;
  onClose: () => void;
  processed: ProcessedImageData | null;
  rChannel: ImageChannelData | null;
  hoverPixel: PixelInspection | null;
  region: { x: number; y: number; radius: number } | null;
  maxPixelRaw: number;
  lang: 'tr' | 'en';
}

export const JS9AnalysisModals: React.FC<AnalysisModalProps> = ({
  type,
  onClose,
  processed,
  rChannel,
  hoverPixel,
  region,
  maxPixelRaw,
  lang,
}) => {
  const surfaceCanvasRef = useRef<HTMLCanvasElement>(null);

  const scaleX = processed && rChannel ? processed.width / Math.max(1, rChannel.width) : 1;
  const scaleY = processed && rChannel ? processed.height / Math.max(1, rChannel.height) : 1;

  const currentX = processed
    ? hoverPixel
      ? hoverPixel.x
      : region
      ? Math.round(region.x)
      : Math.round(processed.width / 2)
    : 0;
  const currentY = processed
    ? hoverPixel
      ? hoverPixel.y
      : region
      ? Math.round(region.y)
      : Math.round(processed.height / 2)
    : 0;

  // 4. 3D Surface Luminance Plot (Isometric Canvas) — must run before early return
  useEffect(() => {
    if (type !== 'surface3d') return;
    const canvas = surfaceCanvasRef.current;
    if (!canvas || !processed || !rChannel) return;

    canvas.width = 560;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#06090F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const gridW = 32;
    const gridH = 24;
    const startX = Math.max(0, currentX - 45);
    const startY = Math.max(0, currentY - 35);
    const boxW = Math.min(90, processed.width - startX);
    const boxH = Math.min(70, processed.height - startY);

    const stepX = boxW / gridW;
    const stepY = boxH / gridH;

    const isoX = (gx: number, gy: number) => canvas.width / 2 + (gx - gy) * 6.5;
    const isoY = (gx: number, gy: number, gz: number) => 180 + (gx + gy) * 3.5 - gz * 90;

    // Draw wireframe grid rows
    ctx.lineWidth = 1;
    for (let gy = 0; gy < gridH; gy++) {
      const py = Math.min(processed.height - 1, Math.round(startY + gy * stepY));
      const srcY = Math.min(rChannel.height - 1, Math.floor(py / scaleY));
      ctx.beginPath();
      for (let gx = 0; gx < gridW; gx++) {
        const px = Math.min(processed.width - 1, Math.round(startX + gx * stepX));
        const srcX = Math.min(rChannel.width - 1, Math.floor(px / scaleX));
        const val = rChannel.data[srcY * rChannel.width + srcX] ?? 0;

        const x2d = isoX(gx, gy);
        const y2d = isoY(gx, gy, val);

        if (gx === 0) ctx.moveTo(x2d, y2d);
        else ctx.lineTo(x2d, y2d);
      }
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.3 + (gy / gridH) * 0.6})`;
      ctx.stroke();
    }
  }, [type, currentX, currentY, processed, rChannel, scaleX, scaleY]);

  if (!type || !processed || !rChannel) return null;

  // 1. Aperture Photometry Calculation
  const renderPhotometry = () => {
    const cx = region ? region.x : currentX;
    const cy = region ? region.y : currentY;
    const rad = region ? region.radius : Math.round(25 * scaleX);

    let totalCounts = 0;
    let pixelCount = 0;
    let minVal = Infinity;
    let maxVal = -Infinity;

    const radSq = rad * rad;
    const minX = Math.max(0, Math.floor(cx - rad));
    const maxX = Math.min(processed.width - 1, Math.ceil(cx + rad));
    const minY = Math.max(0, Math.floor(cy - rad));
    const maxY = Math.min(processed.height - 1, Math.ceil(cy + rad));

    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      const srcY = Math.min(rChannel.height - 1, Math.floor(y / scaleY));
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= radSq) {
          const srcX = Math.min(rChannel.width - 1, Math.floor(x / scaleX));
          const val = (rChannel.data[srcY * rChannel.width + srcX] ?? 0) * maxPixelRaw;
          totalCounts += val;
          pixelCount++;
          if (val < minVal) minVal = val;
          if (val > maxVal) maxVal = val;
        }
      }
    }

    const skyPedestal = (processed.detectedSkyBg.r || 0.04) * maxPixelRaw;
    const netFlux = Math.max(0, totalCounts - pixelCount * skyPedestal);
    const meanVal = pixelCount > 0 ? totalCounts / pixelCount : 0;
    const snr = Math.sqrt(Math.max(1, netFlux));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
          <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">
              {lang === 'tr' ? 'Diyafram Merkezi (X, Y):' : 'Aperture Center:'}
            </span>
            <span className="text-cyan-400 font-bold text-sm">
              ({cx.toFixed(1)}, {cy.toFixed(1)})
            </span>
          </div>

          <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">
              {lang === 'tr' ? 'Yarıçap & Piksel Alanı:' : 'Radius & Area:'}
            </span>
            <span className="text-slate-200 font-bold text-sm">
              R={rad.toFixed(1)} px ({pixelCount} px²)
            </span>
          </div>

          <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">
              {lang === 'tr' ? 'Toplam Foton Sayımı:' : 'Total Counts (Flux):'}
            </span>
            <span className="text-amber-300 font-bold text-sm">
              {totalCounts.toLocaleString('en-US', { maximumFractionDigits: 1 })}
            </span>
          </div>

          <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">
              {lang === 'tr' ? 'Gökyüzü Tabanı (Sky Pedestal):' : 'Sky Background:'}
            </span>
            <span className="text-slate-400 font-bold text-sm">{skyPedestal.toFixed(2)} / px</span>
          </div>

          <div className="p-3 bg-cyan-950/40 rounded-lg border border-cyan-800/80">
            <span className="text-cyan-300 block text-[11px] mb-1 font-semibold">
              {lang === 'tr' ? 'Net Kaynak Akısı (Net Flux):' : 'Net Source Flux:'}
            </span>
            <span className="text-cyan-400 font-bold text-base">
              {netFlux.toLocaleString('en-US', { maximumFractionDigits: 1 })}
            </span>
          </div>

          <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">
              {lang === 'tr' ? 'Sinyal / Gürültü (SNR):' : 'Signal to Noise (SNR):'}
            </span>
            <span className="text-emerald-400 font-bold text-sm">{snr.toFixed(1)} : 1</span>
          </div>
        </div>

        <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-800/80 text-xs text-slate-400 space-y-1">
          <p>
            <strong className="text-slate-200">Ortalama Piksel Değeri:</strong> {meanVal.toFixed(2)} |{' '}
            <strong className="text-slate-200">Zirve Değer:</strong> {maxVal.toFixed(2)} |{' '}
            <strong className="text-slate-200">Taban Değer:</strong> {minVal.toFixed(2)}
          </p>
          <p className="text-[11px]">
            {lang === 'tr'
              ? 'JS9-4L diyafram fotometrisi; seçili dairesel bölgedeki toplam foton akısını toplar ve yerel gökyüzü tabanını çıkararak yıldız/bulutsu parlaklığını kesin olarak ölçer.'
              : 'Aperture photometry integrates total photon counts within the circle and subtracts sky background pedestal.'}
          </p>
        </div>
      </div>
    );
  };

  // 2. Pixel Value Grid (9x9 table)
  const renderPixelGrid = () => {
    const size = 9;
    const half = Math.floor(size / 2);
    const rows: number[][] = [];

    for (let dy = -half; dy <= half; dy++) {
      const row: number[] = [];
      const y = Math.max(0, Math.min(processed.height - 1, currentY + dy));
      const srcY = Math.min(rChannel.height - 1, Math.floor(y / scaleY));
      for (let dx = -half; dx <= half; dx++) {
        const x = Math.max(0, Math.min(processed.width - 1, currentX + dx));
        const srcX = Math.min(rChannel.width - 1, Math.floor(x / scaleX));
        const val = (rChannel.data[srcY * rChannel.width + srcX] ?? 0) * maxPixelRaw;
        row.push(val);
      }
      rows.push(row);
    }

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>
            {lang === 'tr' ? 'Merkez Koordinat:' : 'Center Coordinate:'} ({currentX}, {currentY})
          </span>
          <span className="text-cyan-400 font-bold">9×9 Piksel Değerleri Matrisi</span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg bg-black/60 p-2">
          <table className="w-full text-center font-mono text-[10px] tabular-nums">
            <tbody>
              {rows.map((row, rIdx) => {
                const isCenterRow = rIdx === half;
                return (
                  <tr key={rIdx}>
                    {row.map((val, cIdx) => {
                      const isCenterCol = cIdx === half;
                      const isCenter = isCenterRow && isCenterCol;
                      const normVal = Math.min(1, val / maxPixelRaw);
                      const bgAlpha = (normVal * 0.45).toFixed(2);

                      return (
                        <td
                          key={cIdx}
                          style={{
                            backgroundColor: isCenter ? 'rgba(34, 211, 238, 0.35)' : `rgba(234, 179, 8, ${bgAlpha})`,
                          }}
                          className={`p-1 border border-slate-800/40 text-slate-200 ${
                            isCenter ? 'font-bold text-cyan-200 border-cyan-400' : ''
                          }`}
                        >
                          {val.toFixed(1)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // 3. Line Cut Profile (Horizontal Slice SVG plot)
  const renderLineCut = () => {
    const sliceY = currentY;
    const srcSliceY = Math.min(rChannel.height - 1, Math.floor(sliceY / scaleY));
    const step = Math.max(1, Math.floor(processed.width / 160));
    const points: Array<{ x: number; y: number }> = [];

    let maxVal = 1;
    for (let x = 0; x < processed.width; x += step) {
      const srcX = Math.min(rChannel.width - 1, Math.floor(x / scaleX));
      const val = (rChannel.data[srcSliceY * rChannel.width + srcX] ?? 0) * maxPixelRaw;
      if (val > maxVal) maxVal = val;
      points.push({ x, y: val });
    }

    const svgW = 600;
    const svgH = 200;
    const pad = 30;

    const pathD = points
      .map((p, i) => {
        const sx = pad + (p.x / processed.width) * (svgW - pad * 2);
        const sy = svgH - pad - (p.y / maxVal) * (svgH - pad * 2);
        return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      })
      .join(' ');

    return (
      <div className="space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400">
          <span>
            {lang === 'tr' ? 'Yatay Kesit Çizgisi:' : 'Horizontal Line Cut:'} Y = {sliceY} px
          </span>
          <span className="text-cyan-400">Maksimum Parlaklık: {maxVal.toFixed(1)}</span>
        </div>

        <div className="bg-black/80 border border-slate-800 rounded-lg p-2 overflow-hidden">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-48">
            {/* Grid lines */}
            <line x1={pad} y1={pad} x2={pad} y2={svgH - pad} stroke="#334155" strokeWidth="1" />
            <line x1={pad} y1={svgH - pad} x2={svgW - pad} y2={svgH - pad} stroke="#334155" strokeWidth="1" />

            <path d={pathD} fill="none" stroke="#22D3EE" strokeWidth="2" />

            {/* Marker for current cursor X */}
            <line
              x1={pad + (currentX / processed.width) * (svgW - pad * 2)}
              y1={pad}
              x2={pad + (currentX / processed.width) * (svgW - pad * 2)}
              y2={svgH - pad}
              stroke="#F59E0B"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-[#0A0E17] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800 bg-[#0F141F]">
          <div className="flex items-center gap-2.5">
            {type === 'photometry' && <Activity className="w-5 h-5 text-cyan-400" />}
            {type === 'pixelGrid' && <Grid className="w-5 h-5 text-amber-400" />}
            {type === 'lineCut' && <BarChart3 className="w-5 h-5 text-emerald-400" />}
            {type === 'surface3d' && <Box className="w-5 h-5 text-indigo-400" />}

            <h3 className="font-bold text-white text-sm">
              {type === 'photometry' && (lang === 'tr' ? 'JS9 Diyafram Fotometrisi (Aperture Photometry)' : 'Aperture Photometry')}
              {type === 'pixelGrid' && (lang === 'tr' ? 'JS9 Piksel Değerleri Tablosu' : 'Pixel Value Matrix')}
              {type === 'lineCut' && (lang === 'tr' ? 'JS9 Işık Eğrisi / Çizgi Kesiti' : 'Line Cut Slice Plot')}
              {type === 'surface3d' && (lang === 'tr' ? 'JS9 3B Yüzey Parlaklık Grafiği' : '3D Surface Plot')}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {type === 'photometry' && renderPhotometry()}
          {type === 'pixelGrid' && renderPixelGrid()}
          {type === 'lineCut' && renderLineCut()}
          {type === 'surface3d' && (
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-mono text-slate-400">
                <span>İzometrik Parlaklık Topografyası (Merkez: {currentX}, {currentY})</span>
                <span className="text-cyan-400">Yıldız & Gaz Emisyon Zirveleri</span>
              </div>
              <div className="flex justify-center bg-black/80 rounded-lg p-2 border border-slate-800">
                <canvas ref={surfaceCanvasRef} className="rounded shadow" />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#0F141F] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
          >
            {lang === 'tr' ? 'Kapat' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
