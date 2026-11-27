import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ExternalLink,
  Telescope,
  Upload,
  ArrowLeftRight,
  Trash2,
  Crosshair,
  BookOpen,
  Layers,
  Monitor,
  Terminal,
} from 'lucide-react';
import { AstroFilter, ImageChannelData, PaletteMode } from '../types/astronomy';
import { loadAstronomicalFile } from '../utils/image-loader';

interface OwnPlGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'tr' | 'en';
  initialTab?: 'guide' | 'wizard' | 'desktop';
  currentR?: ImageChannelData | null;
  currentG?: ImageChannelData | null;
  currentB?: ImageChannelData | null;
  onApplyWizardChannels: (
    r: ImageChannelData,
    g: ImageChannelData | null,
    b: ImageChannelData | null,
    recommendedPalette: PaletteMode
  ) => void;
}

const GAS_FILTERS = [
  {
    code: 'Hα (Hidrojen-Alfa)',
    wavelength: '656.3 nm',
    bandColor: 'bg-rose-500',
    accentText: 'text-rose-300',
    chemistry: 'İyonize Hidrojen (H-II Bölgeleri)',
    roleTr:
      'Yıldız doğumevi bulutsularının ve sarmal galaksi kollarındaki pembe-kızıl ipliksi gazların ana ışığıdır. Doğal RGB ve HOO’da kırmızıya; Hubble SHO’da yeşile atanır.',
    roleEn:
      'Primary emission of ionized hydrogen star-forming clouds. Mapped to Red in RGB/HOO and Green in Hubble SHO.',
  },
  {
    code: '[O III] (Çift İyonize Oksijen)',
    wavelength: '500.7 nm',
    bandColor: 'bg-cyan-400',
    accentText: 'text-cyan-300',
    chemistry: 'Sıcak Genç Yıldız Çevresi & Gezegenimsi Bulutsular',
    roleTr:
      'Çok yüksek enerjili UV ışınım alanlarında parlar. Uzayda elektrik camgöbeği / turkuaz renk katmanını oluşturur (Yeşil + Mavi kanallarına dağıtılır).',
    roleEn:
      'High-ionization oxygen around hot OB stars and planetary nebulae. Produces cyan-turquoise outer halos.',
  },
  {
    code: '[S II] (İyonize Sülfür)',
    wavelength: '672.4 nm',
    bandColor: 'bg-amber-400',
    accentText: 'text-amber-300',
    chemistry: 'Süpernova Şok Cepheleri & İyonizasyon Sınırları',
    roleTr:
      'Gaz bulutlarının dış kenarlarındaki şok dalgalarını izler. Hubble (SHO) paletinde Kırmızı kanala girerek Hα ile birlikte klasik altın-amber rengi verir.',
    roleEn:
      'Traces shock fronts along nebula boundaries. Assigned to Red in Hubble SHO for classic gold-amber highlights.',
  },
  {
    code: 'Optik R · G · B Filtreleri',
    wavelength: '435 – 650 nm',
    bandColor: 'bg-gradient-to-r from-rose-500 via-emerald-400 to-sky-400',
    accentText: 'text-slate-100',
    chemistry: 'Yıldız Sıcaklıkları (O/B Mavi ↔ G2V Altın) & Toz',
    roleTr:
      'Own.pl’de "Filtre Seçimi: rgb" seçtiğinizde sistem size Red, Green ve Blue olmak üzere 3 ayrı FITS dosyası yollar. Gerçek fiziksel yıldız rengi yalnızca bu 3 dosyanın birleşimiyle oluşur.',
    roleEn:
      'Selecting "rgb" in Own.pl delivers 3 separate Red, Green, and Blue FITS files for physically accurate star and dust color.',
  },
  {
    code: 'No Filter / Clear (Monokrom)',
    wavelength: '350 – 950 nm',
    bandColor: 'bg-slate-400',
    accentText: 'text-slate-300',
    chemistry: 'Tüm Görünür Fotonların Toplam Şiddeti',
    roleTr:
      'Sensör tüm renkleri tek gri değerde toplar; gaz ayrımı doğrudan ölçülemez. AstroChroma bu modda noktasal yıldızları, yoğun çekirdeği ve dış kolları yapısal olarak ayırarak astrofiziksel renklendirme yapar.',
    roleEn:
      'Collects all visible wavelengths into one grayscale array. AstroChroma separates point stars, core, and diffuse halo structurally.',
  },
];

export const OwnPlGuideModal: React.FC<OwnPlGuideModalProps> = ({
  isOpen,
  onClose,
  lang,
  initialTab = 'guide',
  currentR = null,
  currentG = null,
  currentB = null,
  onApplyWizardChannels,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'wizard' | 'desktop'>(initialTab);
  const [slotR, setSlotR] = useState<ImageChannelData | null>(currentR);
  const [slotG, setSlotG] = useState<ImageChannelData | null>(currentG);
  const [slotB, setSlotB] = useState<ImageChannelData | null>(currentB);
  const [wizardLoading, setWizardLoading] = useState(false);
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [detectedPalette, setDetectedPalette] = useState<PaletteMode>('natural_rgb');

  const batchInputRef = useRef<HTMLInputElement>(null);
  const singleInputRef = useRef<HTMLInputElement>(null);
  const targetSlotRef = useRef<'Red' | 'Green' | 'Blue'>('Red');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSlotR(currentR);
      setSlotG(currentG);
      setSlotB(currentB);
      setWizardError(null);
    }
  }, [isOpen, initialTab, currentR, currentG, currentB]);

  if (!isOpen) return null;

  const inferRecommendedPalette = (
    r: ImageChannelData | null,
    g: ImageChannelData | null,
    b: ImageChannelData | null
  ): PaletteMode => {
    const names = `${r?.name || ''} ${r?.fitsHeader?.filter || ''} ${g?.name || ''} ${
      g?.fitsHeader?.filter || ''
    } ${b?.name || ''} ${b?.fitsHeader?.filter || ''}`.toLowerCase();
    if (names.includes('sii') || names.includes('672')) return 'hubble_sho';
    if ((names.includes('ha') || names.includes('656')) && (names.includes('oiii') || names.includes('500')))
      return 'narrowband_hoo';
    return g && b ? 'natural_rgb' : 'monochrome_zscale';
  };

  const handleBatchSelect = async (files: FileList) => {
    setWizardLoading(true);
    setWizardError(null);
    try {
      const loaded: ImageChannelData[] = [];
      for (let i = 0; i < files.length; i++) {
        loaded.push(await loadAstronomicalFile(files[i]));
      }
      if (loaded.length === 0) return;

      let nextR = slotR;
      let nextG = slotG;
      let nextB = slotB;

      if (loaded.length >= 3 && loaded.every((x) => x.filter === 'Red')) {
        loaded[0].filter = 'Red';
        loaded[1].filter = 'Green';
        loaded[2].filter = 'Blue';
      }

      for (const ch of loaded) {
        if (ch.filter === 'Red') nextR = ch;
        else if (ch.filter === 'Green') nextG = ch;
        else if (ch.filter === 'Blue') nextB = ch;
        else if (!nextR) nextR = ch;
        else if (!nextG) nextG = ch;
        else nextB = ch;
      }

      setSlotR(nextR);
      setSlotG(nextG);
      setSlotB(nextB);
      setDetectedPalette(inferRecommendedPalette(nextR, nextG, nextB));
    } catch (err: unknown) {
      setWizardError(err instanceof Error ? err.message : 'Dosyalar okunamadı.');
    } finally {
      setWizardLoading(false);
    }
  };

  const handleSlotFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWizardLoading(true);
    setWizardError(null);
    try {
      const targetFilter: AstroFilter = targetSlotRef.current;
      const loaded = await loadAstronomicalFile(file, targetFilter);
      const nextR = targetFilter === 'Red' ? loaded : slotR;
      const nextG = targetFilter === 'Green' ? loaded : slotG;
      const nextB = targetFilter === 'Blue' ? loaded : slotB;
      setSlotR(nextR);
      setSlotG(nextG);
      setSlotB(nextB);
      setDetectedPalette(inferRecommendedPalette(nextR, nextG, nextB));
    } catch (err: unknown) {
      setWizardError(err instanceof Error ? err.message : 'Kanal yüklenemedi.');
    } finally {
      setWizardLoading(false);
      e.target.value = '';
    }
  };

  const swapSlots = (a: 'R' | 'G' | 'B', b: 'R' | 'G' | 'B') => {
    const map = { R: slotR, G: slotG, B: slotB };
    const nextR = a === 'R' ? map[b] : b === 'R' ? map[a] : slotR;
    const nextG = a === 'G' ? map[b] : b === 'G' ? map[a] : slotG;
    const nextB = a === 'B' ? map[b] : b === 'B' ? map[a] : slotB;
    setSlotR(nextR);
    setSlotG(nextG);
    setSlotB(nextB);
  };

  const loadedCount = [slotR, slotG, slotB].filter(Boolean).length;

  const handleApplyAndMerge = () => {
    const primary = slotR || slotG || slotB;
    if (!primary) return;
    const rFinal = slotR || primary;
    onApplyWizardChannels(rFinal, slotG, slotB, detectedPalette);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-[#0A0E17] border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0F141F]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Telescope className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-white truncate">
              {lang === 'tr'
                ? 'NASA Gaz Filtreleri & 3’lü RGB Eşleştirme Sihirbazı'
                : 'NASA Gas Filters & 3-Channel RGB Wizard'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="px-6 py-2.5 border-b border-slate-800 bg-[#080B11] flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Gaz &amp; Filtre Rehberi (Hα / O-III / RGB)</span>
          </button>
          <button
            onClick={() => setActiveTab('wizard')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'wizard'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>3’lü RGB Eşleştirme Sihirbazı</span>
          </button>
          <button
            onClick={() => setActiveTab('desktop')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'desktop'
                ? 'bg-cyan-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>PC Tek .EXE Paketi</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-slate-300">
          {activeTab === 'desktop' ? (
            <div className="space-y-4">
              <div className="p-4 bg-[#0D1119] border border-slate-800 rounded-lg space-y-2">
                <div className="text-sm font-semibold text-white">
                  Tek Dosya Windows Portable (.exe) Masaüstü Paketi
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  AstroChroma masaüstü yapılandırması (<code className="text-cyan-300">electron/main.cjs</code> ve{' '}
                  <code className="text-cyan-300">electron-builder.yml</code>), ekstra klasör, kurulum sihirbazı veya yan DLL dosyaları bırakmayan tek parça{' '}
                  <strong className="text-slate-200 font-mono">AstroChroma-1.0.0-Portable.exe</strong> üretmek üzere ayarlanmıştır.
                </p>
              </div>

              <div className="p-4 bg-[#0D1119] border border-slate-800 rounded-lg space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Terminal className="w-4 h-4" />
                  <span>1. Yöntem: Windows Bilgisayarda Tek Tıkla .exe Oluşturma</span>
                </div>
                <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Projeyi bilgisayarınıza indirin (Windows 10/11, Node.js LTS kurulu).</li>
                  <li>
                    Klasör içindeki <code className="text-amber-300 font-mono">build-exe.bat</code> dosyasına çift tıklayın (veya terminalden{' '}
                    <code className="text-cyan-300 font-mono">npm run build:exe</code> çalıştırın).
                  </li>
                  <li>
                    Derleme bittiğinde <code className="text-emerald-300 font-mono">release\AstroChroma-1.0.0-Portable.exe</code> tek başına oluşur; bu dosyayı USB belleğe veya masaüstüne kopyalayıp doğrudan çalıştırabilirsiniz.
                  </li>
                </ol>
              </div>

              <div className="p-4 bg-[#0D1119] border border-slate-800 rounded-lg space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  2. Yöntem: GitHub Actions Bulut Derleyici
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Projede hazır bulunan <code className="text-cyan-300 font-mono">.github/workflows/build-pc-exe.yml</code> iş akışını GitHub Actions sekmesinden çalıştırarak herhangi bir yerel kurulum yapmadan doğrudan tek dosya{' '}
                  <strong className="text-slate-200">AstroChroma-Windows-Portable-EXE</strong> paketini indirebilirsiniz.
                </p>
              </div>
            </div>
          ) : activeTab === 'guide' ? (
            <>
              {/* Quick External Link Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-[#0D1119] border border-slate-800 rounded-lg">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Harvard-Smithsonian CfA · MicroObservatory Robotik Teleskop Ağı
                  </p>
                  <p className="text-[11px] text-cyan-300 font-mono mt-0.5">
                    https://mo-www.cfa.harvard.edu/cgi-bin/OWN/Own.pl
                  </p>
                </div>
                <a
                  href="https://mo-www.cfa.harvard.edu/cgi-bin/OWN/Own.pl"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Own.pl Sitesini Aç</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Gas & Emission Wavelength Table */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-white tracking-wide">
                  1. Uzaydaki Gazlar Hangi Dalga Boyu Filtreleriyle Renklenir?
                </h3>
                <div className="space-y-2">
                  {GAS_FILTERS.map((f) => (
                    <div
                      key={f.code}
                      className="p-3 bg-[#0D1119] border border-slate-800 rounded-md space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-6 h-1.5 rounded-xs shrink-0 ${f.bandColor}`} />
                          <span className={`text-xs font-semibold truncate ${f.accentText}`}>
                            {f.code}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                          {f.wavelength}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {f.chemistry}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {lang === 'tr' ? f.roleTr : f.roleEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Own.pl RGB Instructions */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="text-xs font-semibold text-white tracking-wide">
                  2. Own.pl Üzerinden Gerçek 3 Kanallı Renkli Çekim Nasıl İstenir?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Own.pl’de hedef seçip <strong className="text-white">Filtre Seçimi: rgb</strong> seçeneğini
                  işaretlediğinizde teleskop o gece aynı hedefi sırasıyla{' '}
                  <strong className="text-rose-300">Red</strong>,{' '}
                  <strong className="text-emerald-300">Green</strong> ve{' '}
                  <strong className="text-sky-300">Blue</strong> cam filtreleriyle 3 kez çeker ve e-postanıza 3 ayrı siyah-beyaz FITS dosyası gelir. Bu 3 dosyayı{' '}
                  <strong className="text-cyan-300">3’lü RGB Eşleştirme Sihirbazı</strong> sekmesine bıraktığınızda AstroChroma yıldızları piksel altı hassasiyetle hizalayıp gerçek optik renkleri oluşturur.
                </p>
              </div>
            </>
          ) : (
            <>
              <input
                ref={batchInputRef}
                type="file"
                multiple
                accept=".fits,.fit,.fts,.gif,.png,.jpg,.jpeg,.JPG,.JPEG,.webp,image/jpeg,image/png,image/gif,image/webp"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleBatchSelect(e.target.files);
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
              <input
                ref={singleInputRef}
                type="file"
                accept=".fits,.fit,.fts,.gif,.png,.jpg,.jpeg,.JPG,.JPEG,.webp,image/jpeg,image/png,image/gif,image/webp"
                onChange={handleSlotFileSelect}
                className="hidden"
              />

              {wizardError && (
                <div className="p-2.5 bg-rose-950/60 border border-rose-800 rounded-md text-xs text-rose-200">
                  {wizardError}
                </div>
              )}

              {/* Batch Drop Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleBatchSelect(e.dataTransfer.files);
                  }
                }}
                onClick={() => batchInputRef.current?.click()}
                className="border border-dashed border-slate-700 hover:border-cyan-400 bg-[#080B11] hover:bg-slate-900/50 rounded-md p-4 text-center cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-cyan-400 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-white">
                  {wizardLoading
                    ? 'FITS kanalları analiz ediliyor...'
                    : 'Own.pl’den gelen 3 dosyayı (R, G, B veya SII, Hα, OIII) buraya bırakın'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Dosyalar FITS başlığına (FILTER) göre yuvalara otomatik atanır; aşağıdan tek tek değiştirebilirsiniz.
                </p>
              </div>

              {/* 3 Interactive Channel Slots */}
              <div className="space-y-2.5">
                {(
                  [
                    {
                      key: 'R' as const,
                      filter: 'Red' as const,
                      title: 'Kırmızı Kanal (Red / Hα 656nm / S-II 672nm)',
                      barClass: 'bg-rose-500',
                      data: slotR,
                      clear: () => setSlotR(null),
                    },
                    {
                      key: 'G' as const,
                      filter: 'Green' as const,
                      title: 'Yeşil Kanal (Green / O-III 501nm / Hα SHO)',
                      barClass: 'bg-emerald-400',
                      data: slotG,
                      clear: () => setSlotG(null),
                    },
                    {
                      key: 'B' as const,
                      filter: 'Blue' as const,
                      title: 'Mavi Kanal (Blue / Hβ 486nm / O-III SHO)',
                      barClass: 'bg-sky-400',
                      data: slotB,
                      clear: () => setSlotB(null),
                    },
                  ]
                ).map((slot) => (
                  <div
                    key={slot.key}
                    className="p-3 bg-[#0D1119] border border-slate-800 rounded-md flex items-center gap-3"
                  >
                    <span className={`w-1.5 h-10 rounded-xs shrink-0 ${slot.barClass}`} />

                    {slot.data?.previewUrl ? (
                      <img
                        src={slot.data.previewUrl}
                        alt={slot.title}
                        className="w-11 h-11 rounded object-cover border border-slate-700 bg-black shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded border border-dashed border-slate-700 bg-black flex items-center justify-center text-[10px] font-mono text-slate-500 shrink-0">
                        BOŞ
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{slot.title}</div>
                      {slot.data ? (
                        <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate mt-0.5">
                          <span>{slot.data.name}</span>
                          {slot.data.fitsHeader?.filter && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-cyan-300">{slot.data.fitsHeader.filter}</span>
                            </>
                          )}
                          {slot.data.fitsHeader?.exptime ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{slot.data.fitsHeader.exptime}s</span>
                            </>
                          ) : null}
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Henüz bu filtre kanalı atanmadı
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          targetSlotRef.current = slot.filter;
                          singleInputRef.current?.click();
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {slot.data ? 'Değiştir' : 'Dosya Seç'}
                      </button>
                      {slot.data && (
                        <button
                          onClick={slot.clear}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                          title="Yuvayı Temizle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Channel Swap & Palette Selection */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-slate-400 mr-1">Kanal Takas:</span>
                  <button
                    onClick={() => swapSlots('R', 'G')}
                    className="px-2 py-1 text-[11px] font-mono bg-[#080B11] border border-slate-800 hover:border-slate-600 text-slate-300 rounded flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3 h-3 text-cyan-400" />
                    <span>R ↔ G</span>
                  </button>
                  <button
                    onClick={() => swapSlots('G', 'B')}
                    className="px-2 py-1 text-[11px] font-mono bg-[#080B11] border border-slate-800 hover:border-slate-600 text-slate-300 rounded flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3 h-3 text-cyan-400" />
                    <span>G ↔ B</span>
                  </button>
                  <button
                    onClick={() => swapSlots('R', 'B')}
                    className="px-2 py-1 text-[11px] font-mono bg-[#080B11] border border-slate-800 hover:border-slate-600 text-slate-300 rounded flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3 h-3 text-cyan-400" />
                    <span>R ↔ B</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="wizard-palette" className="text-[11px] text-slate-400 whitespace-nowrap">
                    Hedef Palet:
                  </label>
                  <select
                    id="wizard-palette"
                    value={detectedPalette}
                    onChange={(e) => setDetectedPalette(e.target.value as PaletteMode)}
                    className="bg-[#080B11] border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-100 focus:outline-hidden focus:border-cyan-400"
                  >
                    <option value="natural_rgb">Doğal Gerçek Renk (RGB)</option>
                    <option value="hubble_sho">Hubble Paleti (SHO)</option>
                    <option value="narrowband_hoo">Dar Bant (HOO)</option>
                    <option value="monochrome_zscale">NASA Monokrom</option>
                  </select>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-[#0F141F] flex items-center justify-between gap-3">
          {activeTab === 'desktop' ? (
            <>
              <span className="text-[11px] text-slate-400 font-mono">
                Tek dosya çıktı: AstroChroma-1.0.0-Portable.exe
              </span>
              <button
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kapat
              </button>
            </>
          ) : activeTab === 'guide' ? (
            <>
              <span className="text-[11px] text-slate-400 font-mono">
                Gerçek renkler için 3 ayrı filtre FITS dosyası gerekir
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('wizard')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  3’lü RGB Sihirbazına Geç
                </button>
                <button
                  onClick={onClose}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                Kanal durumu: {loadedCount}/3 yüklü
                {loadedCount === 3 ? ' · Otomatik hizalamaya hazır' : ''}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={handleApplyAndMerge}
                  disabled={loadedCount === 0 || wizardLoading}
                  className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Kanalları Birleştir &amp; Yıldızları Hizala</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
