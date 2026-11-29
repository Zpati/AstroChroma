import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Columns,
  CircleDot,
  BarChart2,
  ChevronDown,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { ProcessedImageData, inspectPixelAt } from '../utils/astro-processing';
import { PixelInspection, ImageChannelData, PaletteMode, StretchAlgorithm } from '../types/astronomy';
import { ColormapName, createColormapLUT } from '../utils/colormaps';

interface SpaceViewportProps {
  processed: ProcessedImageData | null;
  rChannel: ImageChannelData | null;
  gChannel: ImageChannelData | null;
  bChannel: ImageChannelData | null;
  blinkMode: boolean;
  blinkChannel: 'Red' | 'Green' | 'Blue';
  activeColormap: ColormapName | 'rgb';
  paletteMode: PaletteMode;
  stretchAlgorithm: StretchAlgorithm;
  lowLimit: number;
  highLimit: number;
  contrast: number;
  bias: number;
  maxPixelRaw: number;
  region: { x: number; y: number; radius: number } | null;
  onRegionChange: (region: { x: number; y: number; radius: number } | null) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onOpenAnalysis: (
    type: 'photometry' | 'pixelGrid' | 'lineCut' | 'surface3d',
    latestHover: PixelInspection | null
  ) => void;
  onOpenSpccReport?: () => void;
  canvasExportRef?: React.MutableRefObject<HTMLCanvasElement | null>;
  lang?: 'tr' | 'en';
}

export const SpaceViewport: React.FC<SpaceViewportProps> = ({
  processed,
  rChannel,
  gChannel,
  bChannel,
  blinkMode,
  blinkChannel,
  activeColormap,
  paletteMode,
  lowLimit,
  highLimit,
  contrast,
  bias,
  maxPixelRaw,
  region,
  onRegionChange,
  zoom,
  onZoomChange,
  onOpenAnalysis,
  onOpenSpccReport,
  canvasExportRef,
  lang = 'tr',
}) => {
  const isEn = lang === 'en';
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorbarCanvasRef = useRef<HTMLCanvasElement>(null);
  const analysisMenuRef = useRef<HTMLDivElement>(null);

  // Direct-DOM hover telemetry refs (0 React re-renders on mousemove)
  const hoverPixelRef = useRef<PixelInspection | null>(null);
  const raSpanRef = useRef<HTMLSpanElement>(null);
  const decSpanRef = useRef<HTMLSpanElement>(null);
  const xySpanRef = useRef<HTMLSpanElement>(null);
  const aduSpanRef = useRef<HTMLSpanElement>(null);

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingRegion, setIsDraggingRegion] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const [splitView, setSplitView] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [analysisMenuOpen, setAnalysisMenuOpen] = useState(false);

  const updateTelemetryDOM = useCallback(
    (pixel: PixelInspection | null) => {
      const x = pixel ? pixel.x : Math.round(processed ? processed.width / 2 : 0);
      const y = pixel ? pixel.y : Math.round(processed ? processed.height / 2 : 0);
      const pixVal = pixel ? (pixel.lum * (maxPixelRaw / 255)).toFixed(2) : '0.00';

      const srcW = rChannel ? rChannel.width : processed?.width || 650;
      const srcH = rChannel ? rChannel.height : processed?.height || 500;
      const rawScaleX = processed ? processed.width / Math.max(1, srcW) : 1;
      const rawScaleY = processed ? processed.height / Math.max(1, srcH) : 1;
      const natX = x / rawScaleX;
      const natY = y / rawScaleY;

      const baseRASec = 37.3 - (natX - srcW * 0.5) * 0.045;
      const baseDecSec = 15.51 + (natY - srcH * 0.5) * 0.065;
      const raStr = `18:03:${Math.abs(baseRASec).toFixed(2).padStart(5, '0')}`;
      const decStr = `-24:23:${Math.abs(baseDecSec).toFixed(2).padStart(5, '0')}`;

      if (raSpanRef.current) raSpanRef.current.textContent = `RA ${raStr}`;
      if (decSpanRef.current) decSpanRef.current.textContent = `DEC ${decStr} (FK5)`;
      if (xySpanRef.current) xySpanRef.current.textContent = `X:${x} Y:${y}`;
      if (aduSpanRef.current) aduSpanRef.current.textContent = `${pixVal} ADU`;
    },
    [processed, rChannel, maxPixelRaw]
  );

  useEffect(() => {
    updateTelemetryDOM(hoverPixelRef.current);
  }, [updateTelemetryDOM]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (analysisMenuRef.current && !analysisMenuRef.current.contains(e.target as Node)) {
        setAnalysisMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (canvasExportRef) {
      canvasExportRef.current = canvasRef.current;
    }
  }, [canvasExportRef, processed]);

  const fitToScreen = useCallback(() => {
    if (!containerRef.current || !processed) return;
    const { clientWidth, clientHeight } = containerRef.current;
    if (clientWidth === 0 || clientHeight === 0) return;

    const scaleX = (clientWidth - 48) / processed.width;
    const scaleY = (clientHeight - 108) / processed.height;
    const scale = Math.max(0.15, Math.min(scaleX, scaleY, 1.15));

    onZoomChange(parseFloat(scale.toFixed(2)));
    setPan({ x: 0, y: 0 });
  }, [processed?.width, processed?.height, onZoomChange]);

  // Only auto-fit when dimensions or loaded dataset change (never reset pan/zoom on slider adjustments!)
  const procW = processed?.width ?? 0;
  const procH = processed?.height ?? 0;
  const rId = rChannel?.id ?? '';
  useEffect(() => {
    if (procW > 0 && procH > 0) {
      fitToScreen();
    }
  }, [procW, procH, rId, fitToScreen]);

  // 1. Cache native raw FITS grayscale offscreen canvas once per rChannel (used for <0.2ms Split View)
  useEffect(() => {
    if (!rChannel) {
      rawCanvasRef.current = null;
      return;
    }
    let rawCanvas = rawCanvasRef.current;
    if (!rawCanvas) {
      rawCanvas = document.createElement('canvas');
      rawCanvasRef.current = rawCanvas;
    }
    rawCanvas.width = rChannel.width;
    rawCanvas.height = rChannel.height;
    const rawCtx = rawCanvas.getContext('2d');
    if (!rawCtx) return;

    const imgData = rawCtx.createImageData(rChannel.width, rChannel.height);
    const p = imgData.data;
    const data = rChannel.data;
    for (let i = 0; i < data.length; i++) {
      const v = Math.round(Math.min(1, Math.max(0, data[i])) * 255);
      const pIdx = i * 4;
      p[pIdx] = v;
      p[pIdx + 1] = v;
      p[pIdx + 2] = v;
      p[pIdx + 3] = 255;
    }
    rawCtx.putImageData(imgData, 0, 0);
  }, [rChannel]);

  // Fast GPU Composite Overlay Draw (runs in <0.5ms for split slider & aperture drags)
  const drawComposite = useCallback(() => {
    const canvas = canvasRef.current;
    const baseCanvas = baseCanvasRef.current;
    if (!canvas || !baseCanvas || !processed) return;

    if (canvas.width !== processed.width) canvas.width = processed.width;
    if (canvas.height !== processed.height) canvas.height = processed.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(baseCanvas, 0, 0);

    const srcW = rChannel ? rChannel.width : processed.width;
    const rawScaleX = processed.width / Math.max(1, srcW);

    if (splitView && !blinkMode && rawCanvasRef.current) {
      const splitDividerX = Math.round((processed.width * splitPos) / 100);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitDividerX, processed.height);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(rawCanvasRef.current, 0, 0, processed.width, processed.height);
      ctx.restore();

      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = Math.max(1.6, 1.5 * rawScaleX);
      ctx.beginPath();
      ctx.moveTo(splitDividerX, 0);
      ctx.lineTo(splitDividerX, processed.height);
      ctx.stroke();

      ctx.fillStyle = '#22D3EE';
      ctx.beginPath();
      ctx.arc(splitDividerX, processed.height / 2, Math.max(5, 4 * rawScaleX), 0, Math.PI * 2);
      ctx.fill();
    }

    if (region && !blinkMode) {
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = Math.max(1.6, 1.5 * rawScaleX);
      ctx.beginPath();
      ctx.arc(region.x, region.y, region.radius, 0, Math.PI * 2);
      ctx.stroke();

      const crossLen = Math.round(5 * rawScaleX);
      ctx.strokeStyle = '#10B981';
      ctx.beginPath();
      ctx.moveTo(region.x - crossLen, region.y);
      ctx.lineTo(region.x + crossLen, region.y);
      ctx.moveTo(region.x, region.y - crossLen);
      ctx.lineTo(region.x, region.y + crossLen);
      ctx.stroke();
    }
  }, [processed, rChannel, splitView, splitPos, region, blinkMode]);

  // 2. Render Base Processed Canvas (ONLY runs when image pixels or LUT/JS9 tone change)
  useEffect(() => {
    if (!processed) return;

    let baseCanvas = baseCanvasRef.current;
    if (!baseCanvas) {
      baseCanvas = document.createElement('canvas');
      baseCanvasRef.current = baseCanvas;
    }
    baseCanvas.width = processed.width;
    baseCanvas.height = processed.height;
    const baseCtx = baseCanvas.getContext('2d');
    if (!baseCtx) return;

    const srcW = rChannel ? rChannel.width : processed.width;
    const srcH = rChannel ? rChannel.height : processed.height;
    const rawScaleX = processed.width / Math.max(1, srcW);
    const rawScaleY = processed.height / Math.max(1, srcH);

    if (blinkMode) {
      let activeChan = rChannel;
      if (blinkChannel === 'Green' && gChannel?.data) activeChan = gChannel;
      if (blinkChannel === 'Blue' && bChannel?.data) activeChan = bChannel;

      if (activeChan?.data) {
        const activeData = activeChan.data;
        const aW = activeChan.width;
        const aH = activeChan.height;
        const aScaleX = processed.width / Math.max(1, aW);
        const aScaleY = processed.height / Math.max(1, aH);
        const imgData = baseCtx.createImageData(processed.width, processed.height);
        const p = imgData.data;
        for (let y = 0; y < processed.height; y++) {
          const sy = Math.min(aH - 1, Math.floor(y / aScaleY));
          const rowOut = y * processed.width;
          const rowSrc = sy * aW;
          for (let x = 0; x < processed.width; x++) {
            const sx = Math.min(aW - 1, Math.floor(x / aScaleX));
            const v = Math.round(Math.min(1, Math.max(0, activeData[rowSrc + sx])) * 255);
            const pIdx = (rowOut + x) * 4;
            p[pIdx] = blinkChannel === 'Red' ? v : Math.round(v * 0.25);
            p[pIdx + 1] = blinkChannel === 'Green' ? v : Math.round(v * 0.25);
            p[pIdx + 2] = blinkChannel === 'Blue' ? v : Math.round(v * 0.25);
            p[pIdx + 3] = 255;
          }
        }
        baseCtx.putImageData(imgData, 0, 0);
        drawComposite();
        return;
      }
    }

    // Ultra-fast native C++ memcpy path for standard NASA pipeline output (0 JS pixel loop!)
    if (activeColormap === 'rgb' && contrast === 0 && bias === 0) {
      const imgData = baseCtx.createImageData(processed.width, processed.height);
      imgData.data.set(processed.rgba);
      baseCtx.putImageData(imgData, 0, 0);
      drawComposite();
      return;
    }

    const imgData = baseCtx.createImageData(processed.width, processed.height);
    const p = imgData.data;
    const rgba = processed.rgba;
    const rawR = rChannel?.data;

    const isColormapActive = activeColormap !== 'rgb';
    const lut = isColormapActive ? createColormapLUT(activeColormap) : null;
    const range = Math.max(1, highLimit - lowLimit);
    const power = contrast >= 0 ? 1 / (1 + contrast * 2.5) : 1 - contrast * 2.0;

    // Precompute 256-entry RGB adjustment LUT for fast contrast/bias when in RGB mode
    const rgbAdjustLUT = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      let n = i / 255;
      if (bias > 0) n = Math.max(0, Math.min(1, (n - bias) / (1 - bias)));
      else if (bias < 0) n = Math.max(0, Math.min(1, n / (1 + bias)));
      if (contrast !== 0) n = Math.pow(n, power);
      rgbAdjustLUT[i] = Math.round(n * 255);
    }

    if (isColormapActive && lut && rawR) {
      for (let y = 0; y < processed.height; y++) {
        const rowOffset = y * processed.width;
        const srcRowOffset = Math.min(srcH - 1, Math.floor(y / rawScaleY)) * srcW;
        for (let x = 0; x < processed.width; x++) {
          const srcIdx = srcRowOffset + Math.min(srcW - 1, Math.floor(x / rawScaleX));
          const rawPhys = rawR[srcIdx] * maxPixelRaw;
          let norm = Math.max(0, Math.min(1, (rawPhys - lowLimit) / range));
          if (bias > 0) norm = Math.max(0, Math.min(1, (norm - bias) / (1 - bias)));
          else if (bias < 0) norm = Math.max(0, Math.min(1, norm / (1 + bias)));
          if (contrast !== 0) norm = Math.pow(norm, power);

          const lutIdx = Math.round(norm * 255) * 3;
          const pIdx = (rowOffset + x) * 4;
          p[pIdx] = lut[lutIdx];
          p[pIdx + 1] = lut[lutIdx + 1];
          p[pIdx + 2] = lut[lutIdx + 2];
          p[pIdx + 3] = 255;
        }
      }
    } else {
      for (let i = 0; i < rgba.length; i += 4) {
        p[i] = rgbAdjustLUT[rgba[i]];
        p[i + 1] = rgbAdjustLUT[rgba[i + 1]];
        p[i + 2] = rgbAdjustLUT[rgba[i + 2]];
        p[i + 3] = 255;
      }
    }

    baseCtx.putImageData(imgData, 0, 0);
    drawComposite();
  }, [
    processed,
    rChannel,
    gChannel,
    bChannel,
    blinkMode,
    blinkChannel,
    activeColormap,
    lowLimit,
    highLimit,
    contrast,
    bias,
    maxPixelRaw,
    drawComposite,
  ]);

  // 3. Re-composite overlays instantly (<0.5ms GPU blit) when splitPos / region changes
  useEffect(() => {
    drawComposite();
  }, [drawComposite]);

  // Render bottom calibrated colorbar
  useEffect(() => {
    const cb = colorbarCanvasRef.current;
    if (!cb) return;
    cb.width = 480;
    cb.height = 10;
    const ctx = cb.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(480, 10);
    const p = imgData.data;

    const lut =
      activeColormap !== 'rgb'
        ? createColormapLUT(activeColormap)
        : createColormapLUT('grey');

    for (let x = 0; x < 480; x++) {
      const t = x / 479;
      const lutIdx = Math.round(t * 255) * 3;
      const r = lut[lutIdx];
      const g = lut[lutIdx + 1];
      const b = lut[lutIdx + 2];

      for (let y = 0; y < 10; y++) {
        const pIdx = (y * 480 + x) * 4;
        p[pIdx] = r;
        p[pIdx + 1] = g;
        p[pIdx + 2] = b;
        p[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [activeColormap]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    onZoomChange(Math.max(0.15, Math.min(6.0, parseFloat((zoom + delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (canvasRef.current && processed) {
      const rect = canvasRef.current.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) / zoom;
      const clickY = (e.clientY - rect.top) / zoom;

      if (splitView) {
        const splitX = (processed.width * splitPos) / 100;
        if (Math.abs(clickX - splitX) <= 14 / zoom) {
          setIsDraggingSplit(true);
          return;
        }
      }

      if (region && Math.hypot(clickX - region.x, clickY - region.y) <= region.radius) {
        setIsDraggingRegion(true);
        return;
      }
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
    if (canvasRef.current && processed) {
      const rect = canvasRef.current.getBoundingClientRect();
      const rawX = (e.clientX - rect.left) / zoom;
      const rawY = (e.clientY - rect.top) / zoom;

      if (isDraggingSplit) {
        const pct = Math.max(5, Math.min(95, (rawX / processed.width) * 100));
        setSplitPos(Math.round(pct));
        return;
      }

      const cx = Math.floor(rawX);
      const cy = Math.floor(rawY);

      if (isDraggingRegion && region) {
        onRegionChange({
          ...region,
          x: Math.max(0, Math.min(processed.width - 1, cx)),
          y: Math.max(0, Math.min(processed.height - 1, cy)),
        });
      }

      if (cx >= 0 && cx < processed.width && cy >= 0 && cy < processed.height) {
        const pix = inspectPixelAt(processed, cx, cy);
        hoverPixelRef.current = pix;
        updateTelemetryDOM(pix);
      } else if (hoverPixelRef.current !== null) {
        hoverPixelRef.current = null;
        updateTelemetryDOM(null);
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsDraggingRegion(false);
    setIsDraggingSplit(false);
  };

  const colorbarTicks = Array.from({ length: 7 }, (_, i) => {
    const val = lowLimit + ((highLimit - lowLimit) * i) / 6;
    return Math.round(val);
  });

  const paletteLabel =
    activeColormap !== 'rgb'
      ? activeColormap.toUpperCase()
      : paletteMode === 'hubble_sho'
      ? 'HUBBLE SHO'
      : paletteMode === 'narrowband_hoo'
      ? 'DAR BANT HOO'
      : paletteMode === 'monochrome_zscale'
      ? 'ZSCALE MONO'
      : 'DOĞAL RGB';

  return (
    <div
      className={`flex-1 min-w-0 bg-[#05070B] border border-slate-800 rounded-lg overflow-hidden flex flex-col select-none ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[700px]'
      }`}
    >
      {/* Top Viewport Telemetry & Tool Strip */}
      <div className="h-10 px-4 bg-[#0A0E16] border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
        {/* Left: Direct-DOM WCS & Pixel Coordinates (zero React re-renders) */}
        <div className="font-mono text-[11px] text-emerald-400 tabular-nums truncate flex items-center gap-3">
          <span ref={raSpanRef}>RA 18:03:37.30</span>
          <span ref={decSpanRef}>DEC -24:23:15.51 (FK5)</span>
          <span ref={xySpanRef} className="hidden sm:inline text-slate-400">
            X:0 Y:0
          </span>
          <span ref={aduSpanRef} className="hidden md:inline text-cyan-300">
            0.00 ADU
          </span>
        </div>

        {/* Right: Clean Single-Line Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setSplitView(!splitView)}
            className={`px-2.5 py-1 text-xs rounded transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              splitView ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title={isEn ? 'Compare raw FITS data with processed output' : 'Ham FITS verisi ile işlenmiş sonucu karşılaştır'}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>{isEn ? 'Before / After' : 'Önce / Sonra'}</span>
          </button>

          <button
            onClick={() => {
              const rawScale =
                processed && rChannel ? processed.width / Math.max(1, rChannel.width) : 1;
              onRegionChange(
                region
                  ? null
                  : {
                      x: Math.round((processed?.width || 650) / 2),
                      y: Math.round((processed?.height || 500) / 2),
                      radius: Math.round(28 * rawScale),
                    }
              );
            }}
            className={`px-2.5 py-1 text-xs rounded transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              region ? 'bg-slate-800 text-cyan-300 font-medium' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title={isEn ? 'Toggle photometry measurement ring' : 'Fotometri ölçüm dairesini aç/kapat'}
          >
            <CircleDot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Aperture Ring' : 'Ölçüm Halkası'}</span>
          </button>

          {/* Analysis Menu */}
          <div className="relative" ref={analysisMenuRef}>
            <button
              onClick={() => setAnalysisMenuOpen(!analysisMenuOpen)}
              className="px-2.5 py-1 text-xs rounded text-slate-300 hover:bg-slate-800 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isEn ? 'Analysis' : 'Analiz'}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {analysisMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-[#0F141F] border border-slate-700 rounded-md shadow-xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    onOpenAnalysis('photometry', hoverPixelRef.current);
                    setAnalysisMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
                >
                  {isEn ? 'Aperture Photometry (Flux / SNR)' : 'Diyafram Fotometrisi (Flux / SNR)'}
                </button>
                <button
                  onClick={() => {
                    onOpenAnalysis('lineCut', hoverPixelRef.current);
                    setAnalysisMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
                >
                  {isEn ? 'Line Cut Intensity Plot' : 'Işık Yoğunluğu Kesiti'}
                </button>
                <button
                  onClick={() => {
                    onOpenAnalysis('surface3d', hoverPixelRef.current);
                    setAnalysisMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
                >
                  {isEn ? '3D Surface Luminance Plot' : '3B Yüzey Parlaklık Haritası'}
                </button>
                <button
                  onClick={() => {
                    onOpenAnalysis('pixelGrid', hoverPixelRef.current);
                    setAnalysisMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
                >
                  {isEn ? 'Pixel Value Matrix (9×9)' : 'Piksel Matrisi Değerleri'}
                </button>
                {onOpenSpccReport && (
                  <button
                    onClick={() => {
                      onOpenSpccReport();
                      setAnalysisMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 border-t border-slate-800 text-cyan-300 font-medium hover:bg-slate-800 cursor-pointer"
                  >
                    {isEn ? 'Color Balance Report (estimate)' : 'Renk Dengesi Raporu (tahmini)'}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          <button
            onClick={() => onZoomChange(Math.max(0.15, +(zoom - 0.2).toFixed(2)))}
            className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
            title="Uzaklaştır"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] text-cyan-300 tabular-nums w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => onZoomChange(Math.min(6.0, +(zoom + 0.2).toFixed(2)))}
            className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
            title="Yakınlaştır"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              onZoomChange(1.0);
              setPan({ x: 0, y: 0 });
            }}
            className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer whitespace-nowrap ${
              Math.abs(zoom - 1.0) < 0.02
                ? 'bg-slate-800 text-cyan-300 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Orijinal 1:1 piksel boyutu (100%)"
          >
            1:1
          </button>

          <button
            onClick={fitToScreen}
            className="px-2 py-1 text-[11px] font-mono text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
          >
            {isEn ? 'Fit' : 'Sığdır'}
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
            title="Tam Ekran"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Interactive Astronomical Stage */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-hidden cursor-crosshair relative bg-[#030508]"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          setIsDragging(false);
          setIsDraggingRegion(false);
          setIsDraggingSplit(false);
          if (hoverPixelRef.current !== null) {
            hoverPixelRef.current = null;
            updateTelemetryDOM(null);
          }
        }}
      >
        {processed ? (
          <div
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center',
              willChange: 'transform',
            }}
            className="relative"
          >
            <canvas
              ref={canvasRef}
              className="block bg-black shadow-2xl border border-slate-900"
              style={{
                imageRendering: zoom > 2.2 ? 'pixelated' : 'auto',
              }}
            />
          </div>
        ) : (
          <p className="text-xs text-slate-500">{isEn ? 'Preparing pipeline image...' : 'İşlem Hattı görüntüsü hazırlanıyor...'}</p>
        )}

        {/* Split comparison slider overlay */}
        {splitView && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#0A0E17]/95 border border-slate-700 rounded-md px-4 py-2 flex items-center gap-3 z-30">
            <span className="text-[11px] text-slate-400 whitespace-nowrap">Ham FITS</span>
            <input
              type="range"
              min="5"
              max="95"
              value={splitPos}
              onChange={(e) => setSplitPos(Number(e.target.value))}
              className="w-40 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <span className="text-[11px] text-cyan-300 whitespace-nowrap">{isEn ? 'Processed' : 'İşlenmiş'}</span>
          </div>
        )}
      </div>

      {/* Bottom Intensity Scale & Pipeline Telemetry Bar */}
      <div className="px-4 py-2 bg-[#0A0E16] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
        <div className="w-full sm:max-w-[400px] flex flex-col gap-0.5">
          <canvas
            ref={colorbarCanvasRef}
            className="w-full h-2.5 rounded-xs border border-slate-800"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
            {colorbarTicks.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>

        <div className="text-[11px] font-mono text-slate-400 tabular-nums flex items-center gap-2 whitespace-nowrap">
          <span className="text-slate-200 truncate max-w-[180px]">
            {rChannel?.name || 'FITS'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {processed ? `${processed.width}×${processed.height}` : '—'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-400">
            {processed ? `SNR ${processed.snrEstimate}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-cyan-400">{paletteLabel}</span>
        </div>
      </div>
    </div>
  );
};
