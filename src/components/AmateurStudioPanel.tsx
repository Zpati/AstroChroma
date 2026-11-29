import React, { useRef } from 'react';
import { Upload, Sparkles, Check, Layers, Contrast, Activity } from 'lucide-react';
import { PaletteMode, PresetSample, UpscaleFactor, WorkspaceMode } from '../types/astronomy';
import { PRESET_SAMPLES } from '../utils/synthetic-generator';
import { AutoCalibrationResult } from '../utils/fits-intelligence';
import { effectiveUpscale } from '../utils/astro-processing';

interface AmateurStudioPanelProps {
  mode: 'amateur' | 'expert';
  onModeChange: (mode: 'amateur' | 'expert') => void;
  workspaceMode: WorkspaceMode;
  onWorkspaceModeChange: (ws: WorkspaceMode) => void;
  onBatchUpload: (files: FileList) => void;
  isProcessing: boolean;
  activePresetId: string;
  onSelectPreset: (preset: PresetSample) => void;
  autoResult: AutoCalibrationResult | null;
  matchedStarsCount: number;
  snrEstimate: number;
  paletteMode: PaletteMode;
  onSelectPalette: (palette: PaletteMode) => void;
  skyDarkness: number;
  onSkyDarknessChange: (val: number) => void;
  nebulaBrightness: number;
  onNebulaBrightnessChange: (val: number) => void;
  detailSharpness: number;
  onDetailSharpnessChange: (val: number) => void;
  hdrDustContrast: number;
  onHdrDustContrastChange: (val: number) => void;
  upscaleFactor: UpscaleFactor;
  onUpscaleFactorChange: (factor: UpscaleFactor) => void;
  nativeWidth?: number;
  nativeHeight?: number;
  onRunAutopilot: () => void;
  isSingleChannel?: boolean;
  hasMultiChannel?: boolean;
  faintBoost?: number;
  onFaintBoostChange?: (value: number) => void;
  monoCoreTint: number;
  onMonoCoreTintChange: (val: number) => void;
  monoOuterTint: number;
  onMonoOuterTintChange: (val: number) => void;
  onOpenRgbWizard: () => void;
  onOpenSpccReport: () => void;
  panelSection?: 'left' | 'right' | 'all';
  lang?: 'tr' | 'en';
}

export const AmateurStudioPanel: React.FC<AmateurStudioPanelProps> = ({
  mode,
  onModeChange,
  workspaceMode,
  onWorkspaceModeChange,
  onBatchUpload,
  isProcessing,
  activePresetId,
  onSelectPreset,
  autoResult,
  matchedStarsCount,
  snrEstimate,
  paletteMode,
  onSelectPalette,
  skyDarkness,
  onSkyDarknessChange,
  nebulaBrightness,
  onNebulaBrightnessChange,
  detailSharpness,
  onDetailSharpnessChange,
  hdrDustContrast,
  onHdrDustContrastChange,
  upscaleFactor,
  onUpscaleFactorChange,
  nativeWidth = 650,
  nativeHeight = 500,
  onRunAutopilot,
  isSingleChannel = false,
  faintBoost = 0,
  onFaintBoostChange,
  hasMultiChannel = false,
  monoCoreTint,
  onMonoCoreTintChange,
  monoOuterTint,
  onMonoOuterTintChange,
  onOpenRgbWizard,
  onOpenSpccReport,
  panelSection = 'all',
  lang = 'tr',
}) => {
  const isEn = lang === 'en';
  const outScale = effectiveUpscale(nativeWidth, nativeHeight, upscaleFactor);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onBatchUpload(e.dataTransfer.files);
    }
  };

  const quickTargets = PRESET_SAMPLES.slice(0, 5);

  const palettes: Array<{
    id: PaletteMode;
    title: string;
    subtitle: string;
    swatch: string;
  }> = [
    {
      id: 'natural_rgb',
      title: isSingleChannel
        ? isEn ? 'Artificial: Natural' : 'Yapay Renk: Doğal'
        : isEn ? 'Natural Color' : 'Doğal Renk',
      subtitle: isSingleChannel
        ? isEn ? 'Assigned from brightness, not measured' : 'Parlaklığa göre atanır, ölçülmüş değildir'
        : isEn ? 'Optical RGB composite' : 'Optik RGB birleştirme',
      swatch: 'bg-gradient-to-r from-rose-500 via-amber-200 to-sky-400',
    },
    {
      id: 'hubble_sho',
      title: isSingleChannel
        ? isEn ? 'Artificial: SHO look' : 'Yapay Renk: SHO görünümü'
        : isEn ? 'Hubble Palette (SHO)' : 'Hubble Paleti (SHO)',
      subtitle: isEn ? 'Classic gold-amber & turquoise' : 'Klasik altın-amber ve turkuaz uzay',
      swatch: 'bg-gradient-to-r from-amber-500 via-yellow-300 to-cyan-500',
    },
    {
      id: 'narrowband_hoo',
      title: isSingleChannel
        ? isEn ? 'Artificial: HOO look' : 'Yapay Renk: HOO görünümü'
        : isEn ? 'Narrowband (HOO)' : 'Dar Bant (HOO)',
      subtitle: isEn ? 'H-Alpha crimson & O-III cyan' : 'H-Alfa kızılı ve O-III camgöbeği',
      swatch: 'bg-gradient-to-r from-red-600 via-rose-400 to-teal-400',
    },
    {
      id: 'monochrome_zscale',
      title: isEn ? 'Monochrome' : 'Monokrom',
      subtitle: isEn ? 'IRAF ZScale crisp grayscale' : 'IRAF ZScale keskin siyah-beyaz',
      swatch: 'bg-gradient-to-r from-slate-900 via-slate-400 to-white',
    },
  ];

  return (
    <aside
      className={`w-full shrink-0 bg-[#0B101B]/85 backdrop-blur-md border border-slate-800/80 rounded-xl p-4 flex flex-col gap-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)] ${
        panelSection === 'right'
          ? 'xl:w-[330px]'
          : panelSection === 'left'
          ? 'xl:w-[320px]'
          : 'lg:w-[360px]'
      }`}
    >
      {(panelSection === 'all' || panelSection === 'left') && (
        <>
          {/* Header & Mode Switcher */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-white">
            {isEn ? 'Autopilot' : 'Otopilot'}
          </h2>
          <p className="text-xs text-slate-400">RL Deconv · LinearFit · ZScale</p>
        </div>

        <div className="flex items-center p-1 bg-[#07090E] border border-slate-800 rounded-md">
          <button
            onClick={() => onModeChange('amateur')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'amateur'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {isEn ? 'Autopilot' : 'Otopilot'}
          </button>
          <button
            onClick={() => onModeChange('expert')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'expert'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {isEn ? 'Expert' : 'Uzman Paneli'}
          </button>
        </div>
      </div>

      {/* Separated Top Studio Workspace Switch: Filtered vs Monochrome */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
          <button
            onClick={() => onWorkspaceModeChange('filtered')}
            className={`py-1.5 px-2 text-xs rounded transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'filtered'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Filtered RGB' : 'Filtreli Çekim'}</span>
          </button>
          <button
            onClick={() => onWorkspaceModeChange('monochrome')}
            className={`py-1.5 px-2 text-xs rounded transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'monochrome'
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Contrast className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Monochrome' : 'Siyah-Beyaz'}</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-snug px-0.5">
          {workspaceMode === 'filtered'
            ? isEn
              ? 'Spectrophotometric synthesis for optical R/G/B or narrowband filters (S-II 672 · Hα 656 · O-III 501 nm).'
              : 'Gerçek optik R/G/B veya dar bant gaz filtreleri (S-II 672 · Hα 656 · O-III 501 nm) için spektrofotometrik birleştirme.'
            : isEn
              ? '4-layer structural colorization (stars, dust, core, outer gas) for single-channel monochrome exposures.'
              : 'Tek kanallı siyah-beyaz (No Filter) çekimlerde 4 katmanlı yıldız, toz, çekirdek ve gaz ayrımıyla yapay renklendirme.'}
        </p>
      </div>

      {/* Primary 1-Click NASA Autopilot CTA */}
      <button
        onClick={onRunAutopilot}
        className="w-full py-2.5 px-4 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
      >
        <Sparkles className="w-4 h-4" />
        <span>{isEn ? '1-Click Autopilot' : 'Tek Tık Otopilot'}</span>
      </button>

      {/* Step 1: Load Files or Pick Sample */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xs font-semibold text-slate-200 tracking-wide">
            {workspaceMode === 'filtered'
              ? isEn
                ? '01. Filtered R/G/B or Camera Data'
                : '01. Filtreli R/G/B veya Kamera Verisi'
              : isEn
              ? '01. Single-Channel Monochrome Data'
              : '01. Tek Kanal Siyah-Beyaz Veri'}
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">FITS · JPG · PNG</span>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-slate-700 hover:border-cyan-400/70 bg-[#080B11] hover:bg-slate-900/50 rounded-md p-3.5 text-center cursor-pointer transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".fits,.fit,.fts,.gif,.png,.jpg,.jpeg,.JPG,.JPEG,.webp,image/jpeg,image/png,image/gif,image/webp"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onBatchUpload(e.target.files);
                e.target.value = '';
              }
            }}
            className="hidden"
          />
          <Upload className="w-4 h-4 text-cyan-400 mx-auto mb-1.5" />
          <p className="text-xs font-medium text-slate-200">
            {isProcessing
              ? isEn
                ? 'Processing Pipeline...'
                : 'İşlem Hattı çalışıyor...'
              : workspaceMode === 'filtered'
              ? isEn
                ? 'Drop R/G/B or Hα / O-III / S-II files'
                : 'R/G/B veya Hα / O-III / S-II dosyalarını sürükleyin'
              : isEn
              ? 'Drop a single monochrome FITS / JPG file'
              : 'Tek siyah-beyaz FITS / JPG dosyasını sürükleyin'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {workspaceMode === 'filtered'
              ? isEn
                ? 'Select multi-filter FITS or color DSLR/phone photos; stars auto-align.'
                : 'Çoklu filtre FITS veya renkli telefon/DSLR fotoğrafını seçin; yıldızlar otomatik hizalanır.'
              : isEn
              ? 'Single exposure is stretched via ZScale and colorized with a 4-layer model.'
              : 'Tek pozlama veri ZScale ile keskin açılır ve alttan 4 katmanlı toz/gaz modeliyle renklendirilir.'}
          </p>
        </div>

        {/* Quick Sample Switcher */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {quickTargets.map((sample) => {
            const isActive = activePresetId === sample.id;
            return (
              <button
                key={sample.id}
                onClick={() => onSelectPreset(sample)}
                className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 border-cyan-400/70 text-cyan-300 font-medium'
                    : 'bg-[#080B11] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {sample.id === 'hubble_lagoon'
                  ? 'M8 Denizkulağı'
                  : sample.id === 'm42_orion'
                  ? 'M42 Avcı'
                  : sample.id === 'm57_ring'
                  ? 'M57 Halka'
                  : sample.id === 'm51_whirlpool'
                  ? 'M51 Girdap'
                  : 'Jüpiter'}
              </button>
            );
          })}
        </div>

        {/* Clean Unboxed Target Metadata */}
        {autoResult && (
          <div className="pt-2 border-t border-slate-800/80 text-xs space-y-1">
            <div className="font-medium text-slate-100 truncate" title={autoResult.detectedObject}>
              {autoResult.detectedObject}
            </div>
            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
              <span>SNR {snrEstimate.toFixed(1)}</span>
              {autoResult.exptimeSummary.isNormalized && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {autoResult.exptimeSummary.r}s / {autoResult.exptimeSummary.g}s /{' '}
                    {autoResult.exptimeSummary.b}s
                  </span>
                </>
              )}
              {matchedStarsCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">{matchedStarsCount} yıldız hizalı</span>
                </>
              )}
            </div>
            {workspaceMode === 'filtered' && !hasMultiChannel && (
              <div className="pt-1.5 space-y-1.5">
                <p className="text-[11px] text-amber-300/90 leading-snug">
                  Şu an tek kanallı veri yüklü. Gerçek gaz filtre birleşimi için R/G/B 3 dosya seçin veya tek dosya renklendirme için &ldquo;Siyah-Beyaz&rdquo; moduna geçin.
                </p>
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    onClick={onOpenRgbWizard}
                    className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    3&apos;lü RGB Sihirbazını Aç
                  </button>
                  <button
                    onClick={() => onWorkspaceModeChange('monochrome')}
                    className="text-[11px] font-medium text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    Siyah-Beyaz Moduna Geç
                  </button>
                </div>
              </div>
            )}
            {workspaceMode === 'monochrome' && (
              <div className="pt-1.5 space-y-1.5">
                <p className="text-[11px] text-amber-300/90 leading-snug">
                  Siyah-Beyaz Renklendirme Modu: Yıldızlar, karanlık toz şeritleri, parlak çekirdek ve dış gaz kolları yapısal morfolojiyle ayrılır.
                </p>
                <button
                  onClick={onOpenRgbWizard}
                  className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                >
                  Gaz Rehberi &amp; 3&apos;lü Filtre Sihirbazı
                </button>
              </div>
            )}
          </div>
        )}
      </section>
        </>
      )}

      {(panelSection === 'all' || panelSection === 'right') && (
        <>
          {/* Step 2: NASA & Natural Palette Picker */}
          <section className={`space-y-2.5 ${panelSection === 'all' ? 'pt-3 border-t border-slate-800' : ''}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-200 tracking-wide">
            {workspaceMode === 'filtered'
              ? isEn
                ? '02. Star Color Balance & Gas Palettes'
                : '02. Renk ve Gaz Paletleri'
              : isEn
              ? '02. Monochrome Color Palette'
              : '02. Siyah-Beyaz Renklendirme Paleti'}
          </h3>
          {workspaceMode === 'filtered' && (
            <button
              onClick={onOpenRgbWizard}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              {isEn ? '3-Filter Wizard' : "3'lü Sihirbaz"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {palettes.map((pal) => {
            const active = paletteMode === pal.id;
            return (
              <button
                key={pal.id}
                onClick={() => onSelectPalette(pal.id)}
                className={`p-2.5 text-left rounded-md border transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'bg-slate-800/90 border-cyan-400 text-white'
                    : 'bg-[#080B11] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className={`h-1.5 w-8 rounded-xs ${pal.swatch}`} />
                  {active && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                </div>
                <span className="text-xs font-semibold leading-tight">{pal.title}</span>
                <span className="text-[11px] text-slate-400 leading-snug">{pal.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Single-Channel Structural Core & Outer Gas Fine-Tuning */}
        {isSingleChannel && paletteMode !== 'monochrome_zscale' && (
          <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="mono-core-tint" className="text-slate-300 font-medium">
                  Çekirdek Rengi (Nötr ↔ Altın)
                </label>
                <span className="font-mono text-amber-300 tabular-nums">
                  {monoCoreTint > 0 ? `+${Math.round(monoCoreTint * 100)}` : Math.round(monoCoreTint * 100)}
                </span>
              </div>
              <input
                id="mono-core-tint"
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={monoCoreTint}
                onChange={(e) => onMonoCoreTintChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="mono-outer-tint" className="text-slate-300 font-medium">
                  Dış Gaz / Kol Tonu (O-III ↔ Hα)
                </label>
                <span className="font-mono text-cyan-400 tabular-nums">
                  {monoOuterTint > 0 ? `+${Math.round(monoOuterTint * 100)}` : Math.round(monoOuterTint * 100)}
                </span>
              </div>
              <input
                id="mono-outer-tint"
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={monoOuterTint}
                onChange={(e) => onMonoOuterTintChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        )}

        {/* Filtered Mode: NASA SPCC Verification Report Trigger */}
        {workspaceMode === 'filtered' && (
          <button
            onClick={onOpenSpccReport}
            className="w-full py-2 px-3 bg-[#080B11] hover:bg-slate-800/80 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Color Balance Report (estimate)' : 'Renk Dengesi Raporu (tahmini)'}</span>
          </button>
        )}
      </section>

      {/* Step 3: Super-Resolution & 3 Intuitive Sliders */}
      <section className="space-y-3.5 pt-3 border-t border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-200 tracking-wide">
            {isEn ? '03. Super-Resolution & Fine-Tuning' : '03. Süper Çözünürlük & İnce Ayar'}
          </h3>
          <span className="text-[11px] font-mono text-cyan-400 tabular-nums whitespace-nowrap">
            {nativeWidth * outScale}×{nativeHeight * outScale}
          </span>
        </div>

        {/* Scientific Drizzle Super-Resolution 1x / 2x / 4x */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
          {(
            [
              { factor: 1 as UpscaleFactor, label: '1× Doğal' },
              { factor: 2 as UpscaleFactor, label: '2× HD' },
              { factor: 4 as UpscaleFactor, label: '4× Ultra' },
            ]
          ).map((opt) => {
            const active = upscaleFactor === opt.factor;
            return (
              <button
                key={opt.factor}
                onClick={() => onUpscaleFactorChange(opt.factor)}
                className={`py-1.5 px-2 text-xs rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Slider 1: Sky Darkness */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="sky-darkness" className="text-slate-300 font-medium">
              {isEn ? 'Sky Darkness (ABE + Black)' : 'Uzay Karanlığı (ABE + Siyahlık)'}
            </label>
            <span className="font-mono text-cyan-400 tabular-nums">{skyDarkness}%</span>
          </div>
          <input
            id="sky-darkness"
            type="range"
            min="0"
            max="100"
            value={skyDarkness}
            onChange={(e) => onSkyDarknessChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Slider 2: Nebula Brightness */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="nebula-bright" className="text-slate-300 font-medium">
              {isEn ? 'Nebula Brightness (ZScale + MTF)' : 'Bulutsu Parlaklığı (ZScale + MTF)'}
            </label>
            <span className="font-mono text-cyan-400 tabular-nums">{nebulaBrightness}%</span>
          </div>
          <input
            id="nebula-bright"
            type="range"
            min="0"
            max="100"
            value={nebulaBrightness}
            onChange={(e) => onNebulaBrightnessChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Slider 3: HDR Dust & Ionized Gas Depth */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="hdr-dust-contrast" className="text-slate-300 font-medium">
              {isEn ? 'Dust Lanes & HDR Gas Depth' : 'Toz Şeridi & HDR Gaz Derinliği'}
            </label>
            <span className="font-mono text-amber-300 tabular-nums">
              {Math.round(hdrDustContrast * 100)}%
            </span>
          </div>
          <input
            id="hdr-dust-contrast"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={hdrDustContrast}
            onChange={(e) => onHdrDustContrastChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />
        </div>

        {faintBoost > 0 || (!isSingleChannel && onFaintBoostChange) ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="faint-boost" className="text-slate-300 font-medium">
                {isEn ? 'Faint Gas Boost' : 'Sönük Gaz Güçlendirme'}
              </label>
              <span className="font-mono text-rose-300 tabular-nums">{Math.round(faintBoost * 100)}%</span>
            </div>
            <input
              id="faint-boost"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={faintBoost}
              onChange={(e) => onFaintBoostChange?.(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
            />
          </div>
        ) : null}

        {/* Slider 4: Star & Wavelet Detail + Restoration */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="detail-sharp" className="text-slate-300 font-medium">
              {isEn ? 'Star & Detail Restoration (RL)' : 'Yıldız & Detay Restorasyonu (RL + Detay)'}
            </label>
            <span className="font-mono text-cyan-400 tabular-nums">{detailSharpness}%</span>
          </div>
          <input
            id="detail-sharp"
            type="range"
            min="0"
            max="100"
            value={detailSharpness}
            onChange={(e) => onDetailSharpnessChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>
      </section>
        </>
      )}
    </aside>
  );
};
