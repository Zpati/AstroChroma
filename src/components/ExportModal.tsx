import React, { useState, useRef, useEffect } from 'react';
import { Download, Copy, Check, X, Sparkles } from 'lucide-react';
import { ProcessedImageData } from '../utils/astro-processing';
import { ImageChannelData, ColorSettings } from '../types/astronomy';
import { encodeTIFF16, encodeFITS32 } from '../utils/export-linear';

interface ExportModalProps {
  getLinearPlanes: () => { planes: Float32Array[]; width: number; height: number } | null;
  isOpen: boolean;
  onClose: () => void;
  processed: ProcessedImageData | null;
  sourceCanvas?: HTMLCanvasElement | null;
  rChannel: ImageChannelData | null;
  gChannel?: ImageChannelData | null;
  bChannel?: ImageChannelData | null;
  detectedObjectName?: string;
  settings: ColorSettings;
  lang: 'tr' | 'en';
}

type PlaquePresetType = 'phone' | 'ownpl' | 'dslr' | 'custom';

export const ExportModal: React.FC<ExportModalProps> = ({
  getLinearPlanes,
  isOpen,
  onClose,
  processed,
  sourceCanvas,
  rChannel,
  gChannel,
  bChannel,
  detectedObjectName,
  settings,
  lang,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState<number>(1);
  const [includePlaque, setIncludePlaque] = useState(true);
  const [plaquePreset, setPlaquePreset] = useState<PlaquePresetType>('phone');

  const [targetName, setTargetName] = useState('Gece Gökyüzü Fotoğrafı');
  const [sourceText, setSourceText] = useState('Kişisel Astrofotografi Çekimi');
  const [equipmentText, setEquipmentText] = useState('Akıllı Telefon Kamerası');
  const [filterText, setFilterText] = useState('Geniş Bant RGB · ARCSINH Esnetme');
  const [observerName, setObserverName] = useState('Gözlemci');
  const [obsDateText, setObsDateText] = useState(new Date().toLocaleDateString('tr-TR'));
  const [footerTag, setFooterTag] = useState('AstroChroma');

  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const getDefaultFilterLine = () => {
    const isSingleMono = !gChannel && !bChannel;
    const stretchLabel = `${settings.stretchAlgorithm.toUpperCase()} Esnetme`;
    if (isSingleMono) {
      if (settings.paletteMode === 'monochrome_zscale') {
        return `Monokrom (No Filter) · ${stretchLabel}`;
      }
      return `Tek Kanal + Yapısal Palet · ${stretchLabel}`;
    }
    if (settings.paletteMode === 'hubble_sho') {
      return `Hubble SHO (S-II / Hα / O-III) · ${stretchLabel}`;
    }
    if (settings.paletteMode === 'narrowband_hoo') {
      return `Dar Bant HOO (Hα / O-III) · ${stretchLabel}`;
    }
    return `Optik RGB · ${stretchLabel}`;
  };

  // Auto-populate smart defaults when channel changes (never overwrite with Own.pl if user uploaded a phone photo!)
  useEffect(() => {
    if (!rChannel) return;

    const isPhoneOrCamera =
      rChannel.fitsHeader?.instrument === 'RGB Kamera / Telefon Sensörü' ||
      !/\.(fits|fit|fts)$/i.test(rChannel.name);

    const rawObj = rChannel.fitsHeader?.object;
    const resolvedTarget =
      detectedObjectName && !detectedObjectName.startsWith('Bilinmeyen')
        ? detectedObjectName
        : rawObj && rawObj !== 'Bilinmeyen Nesne'
        ? rawObj
        : isPhoneOrCamera
        ? 'Gece Gökyüzü Fotoğrafı'
        : 'Derin Uzay Hedefi';

    setTargetName(resolvedTarget);

    const obsDate = rChannel.fitsHeader?.dateObs
      ? new Date(rChannel.fitsHeader.dateObs).toLocaleDateString('tr-TR')
      : new Date().toLocaleDateString('tr-TR');
    setObsDateText(obsDate);

    if (isPhoneOrCamera) {
      setPlaquePreset('phone');
      setSourceText('Kişisel Gece Gökyüzü Çekimi');
      setEquipmentText('Telefon Kamerası (RGB)');
      setFilterText(`Geniş Bant RGB · ${settings.stretchAlgorithm.toUpperCase()} Esnetme`);
    } else {
      setPlaquePreset('ownpl');
      setSourceText('Harvard-Smithsonian CfA MicroObservatory');
      setEquipmentText(rChannel.fitsHeader?.telescope || 'MicroObservatory 6"');
      setFilterText(getDefaultFilterLine());
    }
  }, [rChannel?.id, gChannel?.id, bChannel?.id, detectedObjectName]);

  const applyPlaquePreset = (presetType: PlaquePresetType) => {
    setPlaquePreset(presetType);
    if (presetType === 'phone') {
      setSourceText('Kişisel Gece Gökyüzü Çekimi');
      setEquipmentText('Telefon Kamerası (RGB)');
      setFilterText(`Geniş Bant RGB · ${settings.stretchAlgorithm.toUpperCase()} Esnetme`);
    } else if (presetType === 'ownpl') {
      setSourceText('Harvard-Smithsonian CfA MicroObservatory');
      setEquipmentText(rChannel?.fitsHeader?.telescope || 'MicroObservatory 6"');
      setFilterText(getDefaultFilterLine());
    } else if (presetType === 'dslr') {
      setSourceText('Amatör Astrofotografi Gözlemi');
      setEquipmentText('Teleskop + DSLR / Astro Kamera');
      setFilterText(getDefaultFilterLine());
    }
  };

  const downloadLinear = (kind: 'tif' | 'fits') => {
    const linear = getLinearPlanes();
    if (!linear) return;
    const encode = kind === 'tif' ? encodeTIFF16 : encodeFITS32;
    const bytes = encode(linear.planes, linear.width, linear.height);
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(targetName.trim() || 'astrochroma').replace(/[^\p{L}\p{N}_-]+/gu, '_')}_linear.${kind}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const canExport2x = (processed?.width || 650) * 2 <= 3200;

  useEffect(() => {
    if (!canExport2x && scale > 1) {
      setScale(1);
    }
  }, [canExport2x, scale]);

  // Render export preview onto canvas
  useEffect(() => {
    if (!isOpen || !processed) return;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const baseW = processed.width * scale;
    const baseH = processed.height * scale;

    const plaqueHeight = includePlaque ? Math.round(76 * scale) : 0;
    const plaquePadding = includePlaque ? Math.round(16 * scale) : 0;

    canvas.width = baseW + (includePlaque ? plaquePadding * 2 : 0);
    canvas.height = baseH + (includePlaque ? plaquePadding * 2 + plaqueHeight : 0);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#06080D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const imgX = includePlaque ? plaquePadding : 0;
    const imgY = includePlaque ? plaquePadding : 0;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (sourceCanvas) {
      ctx.drawImage(
        sourceCanvas,
        0,
        0,
        sourceCanvas.width,
        sourceCanvas.height,
        imgX,
        imgY,
        baseW,
        baseH
      );
    } else {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = processed.width;
      tempCanvas.height = processed.height;
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) return;

      const imgData = tempCtx.createImageData(processed.width, processed.height);
      imgData.data.set(processed.rgba);
      tempCtx.putImageData(imgData, 0, 0);
      ctx.drawImage(tempCanvas, 0, 0, processed.width, processed.height, imgX, imgY, baseW, baseH);
    }

    // Draw customizable Astrophotography Plaque
    if (includePlaque) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(1, Math.round(1 * scale));
      ctx.strokeRect(imgX, imgY, baseW, baseH);

      const plaqueY = imgY + baseH + Math.round(14 * scale);

      // Left Column: Target, Source, Filters
      ctx.textAlign = 'left';
      ctx.font = `bold ${Math.round(13 * scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(targetName.trim() || 'Gökyüzü Görüntüsü', imgX, plaqueY + Math.round(14 * scale));

      if (sourceText.trim()) {
        ctx.font = `${Math.round(10 * scale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(sourceText.trim(), imgX, plaqueY + Math.round(30 * scale));
      }

      if (filterText.trim()) {
        ctx.font = `${Math.round(9 * scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#22D3EE';
        ctx.fillText(
          filterText.trim(),
          imgX,
          plaqueY + Math.round((sourceText.trim() ? 44 : 30) * scale)
        );
      }

      // Right Column: Observer, Date + Equipment, Tag
      ctx.textAlign = 'right';
      const rightX = imgX + baseW;

      if (observerName.trim()) {
        ctx.font = `bold ${Math.round(11 * scale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(observerName.trim(), rightX, plaqueY + Math.round(14 * scale));
      }

      const rightMetaParts = [
        obsDateText.trim() ? `Tarih: ${obsDateText.trim()}` : '',
        equipmentText.trim(),
      ].filter(Boolean);

      if (rightMetaParts.length > 0) {
        ctx.font = `${Math.round(9 * scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#64748B';
        ctx.fillText(rightMetaParts.join(' · '), rightX, plaqueY + Math.round(30 * scale));
      }

      if (footerTag.trim()) {
        ctx.font = `${Math.round(8 * scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#475569';
        ctx.fillText(footerTag.trim(), rightX, plaqueY + Math.round(44 * scale));
      }

      ctx.textAlign = 'left';
    }
  }, [
    isOpen,
    processed,
    sourceCanvas,
    settings,
    scale,
    format,
    includePlaque,
    targetName,
    sourceText,
    equipmentText,
    filterText,
    observerName,
    obsDateText,
    footerTag,
  ]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const quality = format === 'jpeg' ? 0.95 : undefined;
    const url = canvas.toDataURL(mime, quality);

    const link = document.createElement('a');
    const safeName = (targetName || 'astrochroma')
      .toLowerCase()
      .replace(/[^a-z0-9çğıöşü]/gi, '_')
      .replace(/_+/g, '_');
    link.download = `${safeName}_astrochroma.${format}`;
    link.href = url;
    link.click();
  };

  const handleCopy = async () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    setCopyError(null);
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }, 'image/png');
    } catch {
      setCopyError(
        lang === 'tr' ? 'Panoya kopyalama bu tarayıcıda desteklenmiyor.' : 'Clipboard copy not supported.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-[#0A0E17] border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0F141F]">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'tr' ? 'Görüntüyü Dışa Aktar' : 'Export RGB Composite Image'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'tr'
                  ? 'Yüksek çözünürlüklü çıktı ve özelleştirilebilir bilgi plaketi'
                  : 'High-resolution export with customizable observation plaque'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content split */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Settings */}
          <div className="space-y-4">
            {/* Format & Scale */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  {lang === 'tr' ? 'Format' : 'File Format'}
                </label>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800">
                  <button
                    onClick={() => setFormat('png')}
                    className={`py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      format === 'png'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    PNG (Kayıpsız)
                  </button>
                  <button
                    onClick={() => setFormat('jpeg')}
                    className={`py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      format === 'jpeg'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    JPEG (HQ)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  {lang === 'tr' ? 'Çözünürlük Çarpanı' : 'Scale Factor'}
                </label>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 font-mono text-xs">
                  <button
                    onClick={() => setScale(1)}
                    className={`py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                      scale === 1
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    1× ({processed?.width}px)
                  </button>
                  <button
                    onClick={() => canExport2x && setScale(2)}
                    disabled={!canExport2x}
                    className={`py-1 rounded transition-colors whitespace-nowrap ${
                      !canExport2x
                        ? 'text-slate-600 cursor-not-allowed'
                        : scale === 2
                        ? 'bg-cyan-400 text-slate-950 font-semibold cursor-pointer'
                        : 'text-slate-400 hover:text-white cursor-pointer'
                    }`}
                  >
                    {canExport2x ? `2× (${(processed?.width || 640) * 2}px)` : 'Maks.'}
                  </button>
                </div>
              </div>
            </div>

            {/* Plaque Overlay Toggle & Full Custom Fields */}
            <div className="p-3.5 bg-[#0F141F] border border-slate-800 rounded-lg space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-semibold text-white">
                    {lang === 'tr'
                      ? 'Alt Bilgi Plaketini Ekle'
                      : 'Attach Observation Plaque'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includePlaque}
                  onChange={(e) => setIncludePlaque(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4 cursor-pointer"
                />
              </label>

              {includePlaque && (
                <div className="space-y-2.5 pt-2.5 border-t border-slate-800/80 text-xs">
                  {/* Quick Source / Equipment Profile Selector */}
                  <div>
                    <span className="block text-slate-400 mb-1.5">
                      Çekim Kaynağı / Ekipman Profili:
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#07090E] border border-slate-800 rounded-md">
                      {(
                        [
                          { id: 'phone' as PlaquePresetType, label: 'Telefon / Kamera' },
                          { id: 'dslr' as PlaquePresetType, label: 'Teleskop / DSLR' },
                          { id: 'ownpl' as PlaquePresetType, label: 'Own.pl / CfA' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applyPlaquePreset(opt.id)}
                          className={`py-1 px-1.5 text-[11px] rounded transition-colors whitespace-nowrap cursor-pointer ${
                            plaquePreset === opt.id
                              ? 'bg-cyan-400 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Başlık / Hedef:
                      </label>
                      <input
                        type="text"
                        value={targetName}
                        onChange={(e) => {
                          setPlaquePreset('custom');
                          setTargetName(e.target.value);
                        }}
                        placeholder="Örn: Samanyolu / Gece Gökyüzü"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white font-medium focus:outline-hidden focus:border-cyan-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Gözlemci / İmza:
                      </label>
                      <input
                        type="text"
                        value={observerName}
                        onChange={(e) => setObserverName(e.target.value)}
                        placeholder="Adınız"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white font-medium focus:outline-hidden focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Çekim Cihazı / Ekipman:
                    </label>
                    <input
                      type="text"
                      value={equipmentText}
                      onChange={(e) => {
                        setPlaquePreset('custom');
                        setEquipmentText(e.target.value);
                      }}
                      placeholder="Örn: Tecno Pova 4 (50MP)"
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white focus:outline-hidden focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Alt Açıklama / Kaynak (boş bırakılabilir):
                    </label>
                    <input
                      type="text"
                      value={sourceText}
                      onChange={(e) => {
                        setPlaquePreset('custom');
                        setSourceText(e.target.value);
                      }}
                      placeholder="Örn: Kişisel Amatör Çekim"
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-200 focus:outline-hidden focus:border-cyan-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Filtre / İşlem Satırı:
                      </label>
                      <input
                        type="text"
                        value={filterText}
                        onChange={(e) => {
                          setPlaquePreset('custom');
                          setFilterText(e.target.value);
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-cyan-300 font-mono text-[11px] focus:outline-hidden focus:border-cyan-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Çekim Tarihi:
                      </label>
                      <input
                        type="text"
                        value={obsDateText}
                        onChange={(e) => setObsDateText(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-200 font-mono text-[11px] focus:outline-hidden focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Sağ Alt İmza Notu (isteğe bağlı):
                    </label>
                    <input
                      type="text"
                      value={footerTag}
                      onChange={(e) => setFooterTag(e.target.value)}
                      placeholder="Boş bırakılabilir"
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-400 font-mono text-[11px] focus:outline-hidden focus:border-cyan-400"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <button
                onClick={handleDownload}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-md transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {lang === 'tr'
                    ? `Bilgisayara İndir (${format.toUpperCase()})`
                    : `Download Image (${format.toUpperCase()})`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                {(['tif', 'fits'] as const).map((kind) => (
                  <button
                    key={kind}
                    onClick={() => downloadLinear(kind)}
                    className="py-2 text-[11px] font-semibold text-cyan-200 border border-cyan-500/40 hover:border-cyan-300 rounded-lg cursor-pointer"
                  >
                    {kind === 'tif' ? '16-bit TIFF' : 'FITS 32-bit'} ({lang === 'tr' ? 'doğrusal' : 'linear'})
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                {lang === 'tr'
                  ? 'Doğrusal dosyalar: hizalanmış ham veri; esnetme, palet ve renk ayarları uygulanmaz.'
                  : 'Linear files: aligned data without stretch, palette or color adjustments.'}
              </p>

              <button
                onClick={handleCopy}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">
                      {lang === 'tr' ? 'Panoya Kopyalandı!' : 'Copied to Clipboard!'}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{lang === 'tr' ? 'Panoya Kopyala' : 'Copy to Clipboard'}</span>
                  </>
                )}
              </button>
              {copyError && <p className="text-[11px] text-rose-400 text-center">{copyError}</p>}
            </div>
          </div>

          {/* Right: Live Canvas Preview */}
          <div className="flex flex-col items-center justify-center bg-black/60 border border-slate-800 rounded-lg p-3">
            <span className="text-[11px] font-mono text-slate-400 mb-2">
              {lang === 'tr' ? 'Canlı Çıktı Önizlemesi' : 'Export Preview'}
            </span>
            <div className="max-w-full max-h-[420px] overflow-hidden flex items-center justify-center rounded">
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-[400px] object-contain rounded shadow-lg border border-slate-800"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
