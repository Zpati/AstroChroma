import React, { useState, useRef } from 'react';
import {
  Layers,
  Sliders,
  Crosshair,
  Upload,
  Eye,
  FileCode,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Cpu,
  Activity,
} from 'lucide-react';
import {
  AstroFilter,
  CalibrationPresetId,
  ChannelAlignment,
  ColorSettings,
  ImageChannelData,
  PaletteMode,
  StretchAlgorithm,
  UpscaleFactor,
  WorkspaceMode,
} from '../types/astronomy';
import { COLORMAPS, ColormapName } from '../utils/colormaps';
import { loadAstronomicalFile } from '../utils/image-loader';
import { effectiveUpscale } from '../utils/astro-processing';

interface ExpertJS9PanelProps {
  mode: 'amateur' | 'expert';
  onModeChange: (mode: 'amateur' | 'expert') => void;
  workspaceMode: WorkspaceMode;
  onWorkspaceModeChange: (ws: WorkspaceMode) => void;
  rChannel: ImageChannelData | null;
  gChannel: ImageChannelData | null;
  bChannel: ImageChannelData | null;
  lumChannel: ImageChannelData | null;
  onSetChannel: (filter: AstroFilter, channel: ImageChannelData | null) => void;
  onInspectFitsHeader: (channel: ImageChannelData) => void;
  activeColormap: ColormapName | 'rgb';
  onSetColormap: (cmap: ColormapName | 'rgb') => void;
  lowLimit: number;
  setLowLimit: (val: number) => void;
  highLimit: number;
  setHighLimit: (val: number) => void;
  contrast: number;
  setContrast: (val: number) => void;
  bias: number;
  setBias: (val: number) => void;
  maxPixelRaw: number;
  settings: ColorSettings;
  setSettings: React.Dispatch<React.SetStateAction<ColorSettings>>;
  gAlign: ChannelAlignment;
  setGAlign: (align: ChannelAlignment) => void;
  bAlign: ChannelAlignment;
  setBAlign: (align: ChannelAlignment) => void;
  onAutoAlign: () => void;
  blinkMode: boolean;
  onToggleBlink: () => void;
  blinkChannel: 'Red' | 'Green' | 'Blue';
  onResetJS9: () => void;
  onRunAutopilot: () => void;
  onOpenSpccReport: () => void;
  lang?: 'tr' | 'en';
}

export const ExpertJS9Panel: React.FC<ExpertJS9PanelProps> = ({
  mode,
  onModeChange,
  workspaceMode,
  onWorkspaceModeChange,
  rChannel,
  gChannel,
  bChannel,
  lumChannel,
  onSetChannel,
  onInspectFitsHeader,
  activeColormap,
  onSetColormap,
  lowLimit,
  setLowLimit,
  highLimit,
  setHighLimit,
  contrast,
  setContrast,
  bias,
  setBias,
  maxPixelRaw,
  settings,
  setSettings,
  gAlign,
  setGAlign,
  bAlign,
  setBAlign,
  onAutoAlign,
  blinkMode,
  onToggleBlink,
  blinkChannel,
  onResetJS9,
  onRunAutopilot,
  onOpenSpccReport,
  lang = 'tr',
}) => {
  const isEn = lang === 'en';
  const outScale = effectiveUpscale(rChannel?.width || 650, rChannel?.height || 500, settings.upscaleFactor);
  const [tab, setTab] = useState<'pipeline' | 'js9' | 'channels'>('pipeline');
  const [activeAlignChannel, setActiveAlignChannel] = useState<'Green' | 'Blue'>('Green');
  const channelInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetFilter, setUploadTargetFilter] = useState<AstroFilter>('Red');

  const handleSingleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await loadAstronomicalFile(file, uploadTargetFilter);
      onSetChannel(uploadTargetFilter, data);
    } catch (err: unknown) {
      console.error('Kanal yükleme hatası:', err);
    }
    e.target.value = '';
  };

  const applySensorPreset = (presetId: CalibrationPresetId) => {
    if (presetId === 'microobservatory_standard') {
      setSettings((p) => ({ ...p, preset: presetId, rGain: 1.0, gGain: 1.0, bGain: 1.05 }));
    } else if (presetId === 'g2v_solar') {
      setSettings((p) => ({ ...p, preset: presetId, rGain: 1.04, gGain: 1.0, bGain: 0.96 }));
    } else if (presetId === 'nebula_emission') {
      setSettings((p) => ({ ...p, preset: presetId, rGain: 1.12, gGain: 1.0, bGain: 1.02 }));
    } else if (presetId === 'planetary_high_albedo') {
      setSettings((p) => ({ ...p, preset: presetId, rGain: 1.0, gGain: 0.98, bGain: 1.02 }));
    } else {
      setSettings((p) => ({ ...p, preset: presetId, rGain: 1.0, gGain: 1.0, bGain: 1.0 }));
    }
  };

  const currAlign = activeAlignChannel === 'Green' ? gAlign : bAlign;
  const setCurrAlign = activeAlignChannel === 'Green' ? setGAlign : setBAlign;

  return (
    <aside className="w-full lg:w-[360px] shrink-0 bg-[#0D1119] border border-slate-800 rounded-lg p-5 flex flex-col gap-4 max-h-[760px] overflow-y-auto">
      {/* Header & Mode Switcher */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-white">{isEn ? 'Expert Panel' : 'Uzman Paneli'}</h2>
          <p className="text-xs text-slate-400">{isEn ? 'Pipeline & JS9-4L' : 'İşlem Hattı & JS9-4L'}</p>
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

      {/* Workspace Switcher: Filtreli vs Siyah-Beyaz */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
        <button
          onClick={() => onWorkspaceModeChange('filtered')}
          className={`py-1.5 px-2 text-xs rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            workspaceMode === 'filtered'
              ? 'bg-cyan-400 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {isEn ? 'Filtered RGB' : 'Filtreli Çekim'}
        </button>
        <button
          onClick={() => onWorkspaceModeChange('monochrome')}
          className={`py-1.5 px-2 text-xs rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            workspaceMode === 'monochrome'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {isEn ? 'Monochrome' : 'Siyah-Beyaz'}
        </button>
      </div>

      {/* Sub-Tabs inside Expert Mode */}
      <div className="flex items-center gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
        <button
          onClick={() => setTab('pipeline')}
          className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
            tab === 'pipeline' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>{isEn ? 'Pipeline' : 'İşlem Motoru'}</span>
        </button>
        <button
          onClick={() => setTab('js9')}
          className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
            tab === 'js9' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{isEn ? 'JS9 Scale' : 'JS9 Ölçek'}</span>
        </button>
        <button
          onClick={() => setTab('channels')}
          className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
            tab === 'channels' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{isEn ? 'Channels' : 'Kanallar'}</span>
        </button>
      </div>

      <input
        ref={channelInputRef}
        type="file"
        accept=".fits,.fit,.fts,.gif,.png,.jpg,.jpeg,.JPG,.JPEG,.webp,image/jpeg,image/png,image/gif,image/webp"
        onChange={handleSingleFileSelect}
        className="hidden"
      />

      {/* TAB 1: Full NASA Scientific Pipeline */}
      {tab === 'pipeline' && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200">{isEn ? 'Color & Narrowband Palette' : 'Renk & Dar Bant Paleti'}</span>
            <button
              onClick={onRunAutopilot}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              {isEn ? 'Auto Calibrate' : 'Otomatik Kalibre Et'}
            </button>
          </div>

          <select
            value={settings.paletteMode}
            onChange={(e) => {
              onSetColormap('rgb');
              setSettings((p) => ({ ...p, paletteMode: e.target.value as PaletteMode }));
            }}
            className="w-full bg-[#07090E] border border-slate-700 rounded-md px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:border-cyan-400"
          >
            <option value="natural_rgb">{isEn ? 'Natural RGB Composite' : 'Doğal RGB Birleştirme'}</option>
            <option value="hubble_sho">{isEn ? 'Hubble Narrowband (SHO: Gold-Teal)' : 'Hubble Dar Bant (SHO: Altın-Turkuaz)'}</option>
            <option value="narrowband_hoo">{isEn ? 'Bicolor Narrowband (HOO: Red-Cyan)' : 'Dar Bant İki Renkli (HOO: Kızıl-Camgöbeği)'}</option>
            <option value="monochrome_zscale">{isEn ? 'Monochrome (IRAF ZScale)' : 'Monokrom (IRAF ZScale)'}</option>
          </select>

          {workspaceMode === 'filtered' && (
            <button
              onClick={onOpenSpccReport}
              className="w-full py-2 px-3 bg-[#080B11] hover:bg-slate-800/80 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Color Balance Report (estimate)' : 'Renk Dengesi Raporu (tahmini)'}</span>
            </button>
          )}

          {(workspaceMode === 'monochrome' || (!!rChannel && !gChannel && !bChannel)) &&
            settings.paletteMode !== 'monochrome_zscale' && (
            <div className="pt-2 space-y-2">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{isEn ? 'Single-Channel Core Tint' : 'Tek Kanal Çekirdek Tonu'}</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {settings.monoCoreTint > 0
                      ? `+${Math.round(settings.monoCoreTint * 100)}`
                      : Math.round(settings.monoCoreTint * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value={settings.monoCoreTint}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, monoCoreTint: Number(e.target.value) }))
                  }
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{isEn ? 'Single-Channel Outer Gas / Arms' : 'Tek Kanal Dış Gaz / Kol'}</span>
                  <span className="font-mono tabular-nums text-cyan-400">
                    {settings.monoOuterTint > 0
                      ? `+${Math.round(settings.monoOuterTint * 100)}`
                      : Math.round(settings.monoOuterTint * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value={settings.monoOuterTint}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, monoOuterTint: Number(e.target.value) }))
                  }
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          )}

          {/* 2D ABE & IRAF ZScale */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-slate-200">{isEn ? '2D Gradient Removal (ABE)' : '2B Gradyan Temizliği (ABE)'}</span>
              <input
                type="checkbox"
                checked={settings.abeEnabled}
                onChange={(e) => setSettings((p) => ({ ...p, abeEnabled: e.target.checked }))}
                className="accent-cyan-400 w-4 h-4 cursor-pointer"
              />
            </label>
            {settings.abeEnabled && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{isEn ? 'ABE Subtraction Strength' : 'ABE Çıkarma Şiddeti'}</span>
                  <span className="font-mono tabular-nums">{(settings.abeStrength * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.4"
                  step="0.05"
                  value={settings.abeStrength}
                  onChange={(e) => setSettings((p) => ({ ...p, abeStrength: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            )}

            <label className="flex items-center justify-between cursor-pointer pt-1">
              <span className="font-medium text-slate-200">{isEn ? 'IRAF ZScale Auto Limits' : 'IRAF ZScale Otomatik Sınırlar'}</span>
              <input
                type="checkbox"
                checked={settings.zscaleEnabled}
                onChange={(e) => setSettings((p) => ({ ...p, zscaleEnabled: e.target.checked }))}
                className="accent-cyan-400 w-4 h-4 cursor-pointer"
              />
            </label>
            {settings.zscaleEnabled && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{isEn ? 'ZScale Contrast Slope' : 'ZScale Kontrast Eğimi'}</span>
                  <span className="font-mono tabular-nums">{settings.zscaleContrast.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.15"
                  max="0.65"
                  step="0.02"
                  value={settings.zscaleContrast}
                  onChange={(e) => setSettings((p) => ({ ...p, zscaleContrast: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            )}
          </div>

          {/* MTF & Arcsinh Stretch */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <span className="font-semibold text-slate-200 block">{isEn ? 'MTF & Arcsinh Stretch' : 'MTF & Arcsinh Esnetme'}</span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
              {(['arcsinh', 'logarithmic', 'sqrt', 'linear'] as StretchAlgorithm[]).map((alg) => (
                <button
                  key={alg}
                  onClick={() => setSettings((p) => ({ ...p, stretchAlgorithm: alg }))}
                  className={`py-1 text-[11px] font-medium rounded cursor-pointer uppercase ${
                    settings.stretchAlgorithm === alg
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {alg === 'logarithmic' ? 'Log' : alg}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'MTF Midtone Balance (m)' : 'MTF Orta Ton Dengesi (m)'}</span>
                <span className="font-mono tabular-nums">{settings.midtoneBalance.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.7"
                step="0.02"
                value={settings.midtoneBalance}
                onChange={(e) => setSettings((p) => ({ ...p, midtoneBalance: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {settings.stretchAlgorithm === 'arcsinh' && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{isEn ? 'Arcsinh Q (Dynamic Range)' : 'Arcsinh Q (Dinamik Aralık)'}</span>
                  <span className="font-mono tabular-nums">{settings.arcsinhQ}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="40"
                  step="1"
                  value={settings.arcsinhQ}
                  onChange={(e) => setSettings((p) => ({ ...p, arcsinhQ: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            )}
          </div>

          {/* LinearFit Star White Balance & Richardson-Lucy Deconvolution */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <span className="font-semibold text-slate-200 block">
              {isEn ? 'White Balance & RL PSF Deconvolution' : 'Beyaz Dengesi & RL PSF Deconvolution'}
            </span>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-slate-200">
                {isEn ? 'Star White Balance (LinearFit)' : 'Yıldız Beyaz Dengesi (LinearFit)'}
              </span>
              <input
                type="checkbox"
                checked={settings.linearFitBalance}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, linearFitBalance: e.target.checked }))
                }
                className="accent-cyan-400 w-4 h-4 cursor-pointer"
              />
            </label>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Richardson-Lucy Iterations' : 'Richardson-Lucy İterasyon'}</span>
                <span className="font-mono tabular-nums">{settings.deconvIterations}</span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="1"
                value={settings.deconvIterations}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, deconvIterations: Number(e.target.value) }))
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'PSF Optical Radius (σ px)' : 'PSF Optik Yarıçapı (σ px)'}</span>
                <span className="font-mono tabular-nums">{settings.deconvPsfSigma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="2.2"
                step="0.05"
                value={settings.deconvPsfSigma}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, deconvPsfSigma: Number(e.target.value) }))
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Noise Gate Threshold (σ MAD)' : 'Gürültü Koruma Eşiği (σ MAD)'}</span>
                <span className="font-mono tabular-nums">{settings.noiseGateSigma.toFixed(1)}σ</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="4.5"
                step="0.1"
                value={settings.noiseGateSigma}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, noiseGateSigma: Number(e.target.value) }))
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Wavelet Detail Sharpening' : 'Wavelet Detay Netleştirme'}</span>
                <span className="font-mono tabular-nums">{(settings.detailBoost * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                value={settings.detailBoost}
                onChange={(e) => setSettings((p) => ({ ...p, detailBoost: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Dark Sky Noise Smoothing' : 'Koyu Uzay Gürültü Yumuşatma'}</span>
                <span className="font-mono tabular-nums">{(settings.noiseSmooth * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.noiseSmooth}
                onChange={(e) => setSettings((p) => ({ ...p, noiseSmooth: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'SCNR Green Cast Removal' : 'SCNR Yeşil Sapma Temizliği'}</span>
                <span className="font-mono tabular-nums">{(settings.scnrStrength * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.scnrStrength}
                onChange={(e) => setSettings((p) => ({ ...p, scnrStrength: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Star Color Preservation' : 'Yıldız Rengi Koruma (Yıldıza Göre)'}</span>
                <span className="font-mono tabular-nums">{(settings.starColorPreserve * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.starColorPreserve}
                onChange={(e) => setSettings((p) => ({ ...p, starColorPreserve: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Dust Lanes & HDR Gas Depth' : 'Toz Şeridi & HDR Gaz Derinliği'}</span>
                <span className="font-mono tabular-nums text-amber-300">
                  {(settings.hdrDustContrast * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.hdrDustContrast}
                onChange={(e) => setSettings((p) => ({ ...p, hdrDustContrast: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>
          </div>

          {/* Scientific Drizzle Super-Resolution & Gigapixel Restoration */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200">
                {isEn ? 'Super-Resolution & Restoration' : 'Süper Çözünürlük & Restorasyon'}
              </span>
              <span className="font-mono text-[11px] text-cyan-400 tabular-nums">
                {(rChannel?.width || 650) * outScale}×{(rChannel?.height || 500) * outScale}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
              {([1, 2, 4] as UpscaleFactor[]).map((factor) => (
                <button
                  key={factor}
                  onClick={() => setSettings((p) => ({ ...p, upscaleFactor: factor }))}
                  className={`py-1 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                    settings.upscaleFactor === factor
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {factor === 1 ? (isEn ? '1× Native' : '1× Doğal') : factor === 2 ? '2× Drizzle' : '4× Ultra'}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Detail Recovery (Edge-Directed)' : 'Detay Kurtarma (Edge-Directed)'}</span>
                <span className="font-mono tabular-nums">{(settings.recoverDetail * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.recoverDetail}
                onChange={(e) => setSettings((p) => ({ ...p, recoverDetail: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Edge-Preserving Denoise (Bilateral)' : 'Kenar Korumalı Denoise (Bilateral)'}</span>
                <span className="font-mono tabular-nums">{(settings.edgeDenoise * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.edgeDenoise}
                onChange={(e) => setSettings((p) => ({ ...p, edgeDenoise: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{isEn ? 'Artifact & Banding Cleanup' : 'Artefakt & Bant Temizliği'}</span>
                <span className="font-mono tabular-nums">{(settings.deartifactStrength * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.deartifactStrength}
                onChange={(e) => setSettings((p) => ({ ...p, deartifactStrength: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: JS9 Scale & LUT Colormaps */}
      {tab === 'js9' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">{isEn ? 'Scientific Colormap (LUT)' : 'Bilimsel Renk Haritası (LUT)'}</span>
              <button
                onClick={onResetJS9}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isEn ? 'Reset' : 'Sıfırla'}</span>
              </button>
            </div>
            <select
              value={activeColormap}
              onChange={(e) => onSetColormap(e.target.value as ColormapName | 'rgb')}
              className="w-full bg-[#07090E] border border-slate-700 rounded-md px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:border-cyan-400"
            >
              <option value="rgb">{isEn ? 'Pipeline Output (RGB / SHO / HOO)' : 'İşlem Hattı Çıktısı (RGB / SHO / HOO)'}</option>
              {Object.values(COLORMAPS).map((c) => (
                <option key={c.id} value={c.id}>
                  {isEn ? c.nameEn : c.nameTr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3.5 pt-3 border-t border-slate-800">
            <span className="text-xs font-semibold text-slate-200 block">{isEn ? 'JS9 Brightness Limits' : 'JS9 Parlaklık Sınırları'}</span>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{isEn ? 'Low Limit (ADU)' : 'Düşük Sınır (ADU)'}</span>
                <div className="flex items-center gap-1 font-mono tabular-nums">
                  <button
                    onClick={() => setLowLimit(Math.max(0, +(lowLimit - 2).toFixed(1)))}
                    className="p-1 bg-[#07090E] border border-slate-800 rounded hover:border-slate-600 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-14 text-center text-amber-300">{lowLimit.toFixed(1)}</span>
                  <button
                    onClick={() => setLowLimit(Math.min(highLimit - 1, +(lowLimit + 2).toFixed(1)))}
                    className="p-1 bg-[#07090E] border border-slate-800 rounded hover:border-slate-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0"
                max={Math.max(100, maxPixelRaw * 0.6)}
                step="0.5"
                value={lowLimit}
                onChange={(e) => setLowLimit(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{isEn ? 'High Limit (ADU)' : 'Yüksek Sınır (ADU)'}</span>
                <div className="flex items-center gap-1 font-mono tabular-nums">
                  <button
                    onClick={() => setHighLimit(Math.max(lowLimit + 1, +(highLimit - 5).toFixed(1)))}
                    className="p-1 bg-[#07090E] border border-slate-800 rounded hover:border-slate-600 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-14 text-center text-amber-300">{highLimit.toFixed(1)}</span>
                  <button
                    onClick={() => setHighLimit(+(highLimit + 5).toFixed(1))}
                    className="p-1 bg-[#07090E] border border-slate-800 rounded hover:border-slate-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={lowLimit + 1}
                max={Math.max(255, maxPixelRaw)}
                step="1"
                value={highLimit}
                onChange={(e) => setHighLimit(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{isEn ? 'Stretch / Contrast' : 'Esneme / Kontrast'}</span>
                <span className="font-mono text-cyan-300 tabular-nums">{contrast.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-0.5"
                max="1.5"
                step="0.02"
                value={contrast}
                onChange={(e) => setContrast(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{isEn ? 'Bias' : 'Kayma / Yanlılık (Bias)'}</span>
                <span className="font-mono text-cyan-300 tabular-nums">{bias.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-0.5"
                max="0.5"
                step="0.02"
                value={bias}
                onChange={(e) => setBias(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Channels, Blink & Alignment */}
      {tab === 'channels' && (
        <div className="space-y-3">
          {(
            [
              { filter: 'Red' as AstroFilter, label: isEn ? 'Red / Hα / SII' : 'Kırmızı / Hα / SII', data: rChannel },
              { filter: 'Green' as AstroFilter, label: isEn ? 'Green / O-III' : 'Yeşil / O-III', data: gChannel },
              { filter: 'Blue' as AstroFilter, label: isEn ? 'Blue / Hβ' : 'Mavi / Hβ', data: bChannel },
              { filter: 'Luminance' as AstroFilter, label: isEn ? 'Luminance (L - optional)' : 'Netlik (L - Opsiyonel)', data: lumChannel },
            ]
          ).map((slot) => (
            <div
              key={slot.filter}
              className="p-2.5 bg-[#080B11] border border-slate-800 rounded-md flex items-center gap-3"
            >
              {slot.data?.previewUrl ? (
                <img
                  src={slot.data.previewUrl}
                  alt={slot.label}
                  className="w-10 h-10 rounded object-cover border border-slate-700 bg-black shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded border border-dashed border-slate-700 bg-black flex items-center justify-center text-[10px] font-mono text-slate-600 shrink-0">
                  {isEn ? 'EMPTY' : 'BOŞ'}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-slate-200 truncate">{slot.label}</div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {slot.data ? `${slot.data.name}` : isEn ? 'No file selected' : 'Dosya seçilmedi'}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {slot.data && (
                  <button
                    onClick={() => onInspectFitsHeader(slot.data!)}
                    className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded cursor-pointer"
                    title={isEn ? 'FITS Header' : 'FITS Başlığı'}
                  >
                    <FileCode className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => {
                    setUploadTargetFilter(slot.filter);
                    channelInputRef.current?.click();
                  }}
                  className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded cursor-pointer"
                  title={isEn ? 'Upload File' : 'Dosya Yükle'}
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
                {slot.data && slot.filter !== 'Red' && (
                  <button
                    onClick={() => onSetChannel(slot.filter, null)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded cursor-pointer"
                    title={isEn ? 'Remove' : 'Kaldır'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Blink & Auto Align */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              onClick={onAutoAlign}
              className="flex-1 py-2 px-3 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{isEn ? 'Align Stars' : 'Yıldızları Hizala'}</span>
            </button>
            <button
              onClick={onToggleBlink}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                blinkMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{blinkMode ? `Blink: ${blinkChannel}` : 'Blink'}</span>
            </button>
          </div>

          {/* Fine Nudge */}
          <div className="flex gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
            <button
              onClick={() => setActiveAlignChannel('Green')}
              className={`flex-1 py-1 text-xs rounded cursor-pointer ${
                activeAlignChannel === 'Green' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400'
              }`}
            >
              {isEn ? 'Green (G)' : 'Yeşil (G)'}
            </button>
            <button
              onClick={() => setActiveAlignChannel('Blue')}
              className={`flex-1 py-1 text-xs rounded cursor-pointer ${
                activeAlignChannel === 'Blue' ? 'bg-slate-800 text-sky-300 font-semibold' : 'text-slate-400'
              }`}
            >
              {isEn ? 'Blue (B)' : 'Mavi (B)'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
            <div className="p-2 bg-[#080B11] border border-slate-800 rounded text-center space-y-1">
              <span className="text-[10px] text-slate-400 block">ΔX</span>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrAlign({ ...currAlign, dx: +(currAlign.dx - 0.5).toFixed(2) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  -
                </button>
                <span>{currAlign.dx}</span>
                <button
                  onClick={() => setCurrAlign({ ...currAlign, dx: +(currAlign.dx + 0.5).toFixed(2) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <div className="p-2 bg-[#080B11] border border-slate-800 rounded text-center space-y-1">
              <span className="text-[10px] text-slate-400 block">ΔY</span>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrAlign({ ...currAlign, dy: +(currAlign.dy - 0.5).toFixed(2) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  -
                </button>
                <span>{currAlign.dy}</span>
                <button
                  onClick={() => setCurrAlign({ ...currAlign, dy: +(currAlign.dy + 0.5).toFixed(2) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <div className="p-2 bg-[#080B11] border border-slate-800 rounded text-center space-y-1">
              <span className="text-[10px] text-slate-400 block">{isEn ? 'Angle' : 'Açı'}</span>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrAlign({ ...currAlign, angle: +(currAlign.angle - 0.2).toFixed(1) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  -
                </button>
                <span>{currAlign.angle}°</span>
                <button
                  onClick={() => setCurrAlign({ ...currAlign, angle: +(currAlign.angle + 0.2).toFixed(1) })}
                  className="px-1.5 py-0.5 bg-slate-800 rounded cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Sensor Presets */}
          <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
            <select
              value={settings.preset}
              onChange={(e) => applySensorPreset(e.target.value as CalibrationPresetId)}
              className="w-full bg-[#07090E] border border-slate-700 rounded-md px-3 py-1.5 text-xs text-slate-100 focus:outline-hidden focus:border-cyan-400"
            >
              <option value="microobservatory_standard">MicroObservatory KAF-0401E</option>
              <option value="g2v_solar">{isEn ? 'G2V Solar Balance' : 'G2V Güneş Dengesi'}</option>
              <option value="nebula_emission">{isEn ? 'Emission Nebula' : 'Emisyon Bulutsusu'}</option>
              <option value="planetary_high_albedo">{isEn ? 'Planet & Moon' : 'Gezegen & Ay'}</option>
              <option value="neutral_linear">{isEn ? 'Raw Sensor (1:1:1)' : 'Ham Sensör (1:1:1)'}</option>
            </select>
          </div>
        </div>
      )}
    </aside>
  );
};
