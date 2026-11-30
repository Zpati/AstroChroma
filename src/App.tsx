import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ImageChannelData,
  ChannelAlignment,
  ColorSettings,
  AstroFilter,
  PaletteMode,
  PresetSample,
  PixelInspection,
  WorkspaceMode,
} from './types/astronomy';
import {
  generateSyntheticDataset,
  preloadSampleData,
} from './utils/synthetic-generator';
import {
  processAstronomicalImage,
  ProcessedImageData,
} from './utils/astro-processing';
import type { AstroWorkerResponse, StarAlignResult } from './workers/astro.worker';
import { loadAstronomicalChannels } from './utils/image-loader';
import {
  computeAutoFITSConfiguration,
  AutoCalibrationResult,
} from './utils/fits-intelligence';
import { autoAlignStars } from './utils/star-aligner';
import { assignNarrowband } from './utils/channel-assign';
import { StackModal } from './components/StackModal';
import { linearPlanes } from './utils/linear-planes';
import { ColormapName } from './utils/colormaps';

import { StudioHeader } from './components/StudioHeader';
import { AmateurStudioPanel } from './components/AmateurStudioPanel';
import { ExpertJS9Panel } from './components/ExpertJS9Panel';
import { SpaceViewport } from './components/SpaceViewport';
import { JS9AnalysisModals } from './components/JS9AnalysisModals';
import { OwnPlGuideModal } from './components/OwnPlGuideModal';
import { PresetsModal } from './components/PresetsModal';
import { FitsHeaderModal } from './components/FitsHeaderModal';
import { ExportModal } from './components/ExportModal';
import { SpccReportModal } from './components/SpccReportModal';

export default function App() {
  const [isStackOpen, setIsStackOpen] = useState(false);
  const [lang, setLang] = useState<'tr' | 'en'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('astrochroma_lang');
      if (saved === 'en' || saved === 'tr') return saved;
    }
    return 'tr';
  });
  const isEn = lang === 'en';
  const langRef = useRef(lang);
  langRef.current = lang;
  const handleLangChange = (nextLang: 'tr' | 'en') => {
    setLang(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('astrochroma_lang', nextLang);
    }
  };
  const [mode, setMode] = useState<'amateur' | 'expert'>('amateur');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('filtered');
  const [activePresetId, setActivePresetId] = useState<string>('hubble_lagoon');
  const canvasExportRef = useRef<HTMLCanvasElement | null>(null);

  // Channels
  const [rChannel, setRChannel] = useState<ImageChannelData | null>(null);
  const [gChannel, setGChannel] = useState<ImageChannelData | null>(null);
  const [bChannel, setBChannel] = useState<ImageChannelData | null>(null);
  const [lumChannel, setLumChannel] = useState<ImageChannelData | null>(null);

  // Alignment
  const [gAlign, setGAlign] = useState<ChannelAlignment>({ dx: 0, dy: 0, angle: 0 });
  const [bAlign, setBAlign] = useState<ChannelAlignment>({ dx: 0, dy: 0, angle: 0 });
  const [matchedStarsCount, setMatchedStarsCount] = useState<number>(0);
  // Star alignment runs in the worker; processing waits while a request is pending
  const [alignTrigger, setAlignTrigger] = useState<number>(0);
  const alignSeqRef = useRef<number>(0);
  const alignPendingRef = useRef<boolean>(false);

  const applyAlignment = (g: StarAlignResult | null, b: StarAlignResult | null) => {
    setGAlign({ dx: g?.dx ?? 0, dy: g?.dy ?? 0, angle: g?.angle ?? 0 });
    setBAlign({ dx: b?.dx ?? 0, dy: b?.dy ?? 0, angle: b?.angle ?? 0 });
    setMatchedStarsCount((g?.matchedStars ?? 0) + (b?.matchedStars ?? 0));
  };

  const requestStarAlign = () => {
    alignPendingRef.current = true;
    setAlignTrigger((t) => t + 1);
  };

  // Blink Comparator
  const [blinkMode, setBlinkMode] = useState<boolean>(false);
  const [blinkChannel, setBlinkChannel] = useState<'Red' | 'Green' | 'Blue'>('Red');

  // Visual / JS9 Display State
  const [activeColormap, setActiveColormap] = useState<ColormapName | 'rgb'>('rgb');
  const [lowLimit, setLowLimit] = useState<number>(0);
  const [highLimit, setHighLimit] = useState<number>(204.75);
  const [contrast, setContrast] = useState<number>(0);
  const [bias, setBias] = useState<number>(0);

  // Amateur Simple Sliders (0..100)
  const [skyDarkness, setSkyDarkness] = useState<number>(30);
  const [nebulaBrightness, setNebulaBrightness] = useState<number>(55);
  const [detailSharpness, setDetailSharpness] = useState<number>(55);

  // Viewport State
  const [region, setRegion] = useState<{ x: number; y: number; radius: number } | null>(null);
  const [analysisHoverPixel, setAnalysisHoverPixel] = useState<PixelInspection | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);

  // NASA Scientific Pipeline & RGB Calibration Settings
  const [settings, setSettings] = useState<ColorSettings>({
    preset: 'nebula_emission',
    paletteMode: 'natural_rgb',
    rGain: 1.08,
    gGain: 1.0,
    bGain: 1.02,
    rBgOffset: 0,
    gBgOffset: 0,
    bBgOffset: 0,
    autoSkyNeutralize: true,
    abeEnabled: true,
    abeStrength: 0.95,
    zscaleEnabled: true,
    zscaleContrast: 0.28,
    midtoneBalance: 0.38,
    stretchAlgorithm: 'arcsinh',
    blackPoint: 0.02,
    whitePoint: 0.92,
    gamma: 1.05,
    arcsinhQ: 12,
    linearFitBalance: true,
    saturation: 1.35,
    temperature: 0,
    tint: 0,
    scnrStrength: 0.55,
    starColorPreserve: 0.7,
    hdrDustContrast: 0.52,
    monoCoreTint: 0,
    monoOuterTint: 0,
    forceSingleMono: false,
    deconvIterations: 4,
    deconvPsfSigma: 1.25,
    noiseGateSigma: 2.3,
    hotPixelFilter: true,
    detailBoost: 0.38,
    unsharpAmount: 0.2,
    noiseSmooth: 0.42,
    medianDenoise: false,
    upscaleFactor: 2,
    recoverDetail: 0.45,
    edgeDenoise: 0.45,
    deartifactStrength: 0.35,
  });

  // Results & Status
  const [processed, setProcessed] = useState<ProcessedImageData | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [autoResult, setAutoResult] = useState<AutoCalibrationResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Modals
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [guideInitialTab, setGuideInitialTab] = useState<'guide' | 'wizard'>('guide');
  const [isHeaderOpen, setIsHeaderOpen] = useState(false);
  const [selectedFitsChannel, setSelectedFitsChannel] = useState<ImageChannelData | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSpccOpen, setIsSpccOpen] = useState(false);
  const [analysisType, setAnalysisType] = useState<
    'photometry' | 'pixelGrid' | 'lineCut' | 'surface3d' | null
  >(null);

  const maxPixelRaw = rChannel?.rawMax && rChannel.rawMax > 1 ? rChannel.rawMax : 255;

  // Smart FITS Auto-Calibration & Star Alignment
  const applyAutoFITS = useCallback(
    (
      r: ImageChannelData,
      g: ImageChannelData | null,
      b: ImageChannelData | null,
      options?: { skipStarAlign?: boolean }
    ) => {
      const auto = computeAutoFITSConfiguration(r, g, b);
      setAutoResult(auto);

      setSettings((prev) => ({
        ...prev,
        preset: auto.preset,
        stretchAlgorithm: auto.stretchAlgorithm,
        rGain: auto.rGain,
        gGain: auto.gGain,
        bGain: auto.bGain,
        blackPoint: auto.blackPoint,
        whitePoint: auto.whitePoint,
        gamma: auto.gamma,
        arcsinhQ: auto.arcsinhQ,
        saturation: auto.saturation,
        temperature: 0,
        tint: 0,
        autoSkyNeutralize: auto.autoSkyNeutralize,
        abeEnabled: auto.abeEnabled,
        abeStrength: auto.abeStrength,
        zscaleEnabled: auto.zscaleEnabled,
        zscaleContrast: auto.zscaleContrast,
        midtoneBalance: auto.midtoneBalance,
        scnrStrength: auto.scnrStrength,
        detailBoost: auto.detailBoost,
        noiseSmooth: auto.noiseSmooth,
        starColorPreserve: auto.starColorPreserve,
        linearFitBalance: auto.linearFitBalance,
        deconvIterations: auto.deconvIterations,
        deconvPsfSigma: auto.deconvPsfSigma,
        noiseGateSigma: auto.noiseGateSigma,
        upscaleFactor: auto.upscaleFactor,
        recoverDetail: auto.recoverDetail,
        edgeDenoise: auto.edgeDenoise,
        deartifactStrength: auto.deartifactStrength,
        monoCoreTint: auto.monoCoreTint,
        monoOuterTint: auto.monoOuterTint,
        monoProfile: auto.category,
        hdrDustContrast: auto.hdrDustContrast,
        faintBoost: auto.faintBoost,
      }));

      // Reset amateur sliders to balanced calibrated defaults
      setSkyDarkness(30);
      setNebulaBrightness(55);
      setDetailSharpness(55);

      // Reset JS9 display range cleanly
      const rawMax = r.rawMax && r.rawMax > 1 ? r.rawMax : 255;
      setLowLimit(0);
      setHighLimit(rawMax);
      setContrast(0);
      setBias(0);

      if (options?.skipStarAlign) {
        // Drop any alignment answer still on its way for the previous channels
        alignSeqRef.current++;
        alignPendingRef.current = false;
        applyAlignment(null, null);
        return;
      }

      // Sub-pixel star alignment (off the UI thread)
      requestStarAlign();
    },
    []
  );

  // Initialize with Hubble Lagoon M8 dataset
  useEffect(() => {
    let cancelled = false;
    preloadSampleData()
      .catch((err) => console.error('Örnek veri yüklenemedi:', err))
      .then(() => {
        if (cancelled) return;
        const dataset = generateSyntheticDataset('hubble_lagoon');
        setRChannel(dataset.red);
        setGChannel(dataset.green);
        setBChannel(dataset.blue);
        applyAutoFITS(dataset.red, dataset.green, dataset.blue);
      });
    return () => {
      cancelled = true;
    };
  }, [applyAutoFITS]);

  // Blink Comparator timer
  useEffect(() => {
    if (!blinkMode) return;
    const timer = setInterval(() => {
      setBlinkChannel((prev) => (prev === 'Red' ? 'Green' : prev === 'Green' ? 'Blue' : 'Red'));
    }, 400);
    return () => clearInterval(timer);
  }, [blinkMode]);

  // Dedicated Off-Thread Web Worker + Latest-Wins Coalescing Queue
  const workerRef = useRef<Worker | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const jobIdRef = useRef<number>(0);
  const pendingJobRef = useRef<{
    gAlign: ChannelAlignment;
    bAlign: ChannelAlignment;
    settings: ColorSettings;
  } | null>(null);

  useEffect(() => {
    if (typeof Worker === 'undefined') return;
    const worker = new Worker(new URL('./workers/astro.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<AstroWorkerResponse>) => {
      const msg = e.data;

      if (msg.type === 'aligned') {
        if (msg.jobId !== alignSeqRef.current) return;
        alignPendingRef.current = false;
        applyAlignment(msg.g, msg.b);
        if (msg.message) {
          setUploadError(
            `${langRef.current === 'en' ? 'Star alignment failed' : 'Yıldız hizalama başarısız'}: ${msg.message}`
          );
        }
        return;
      }

      inFlightRef.current = false;

      if (msg.type === 'result') {
        setProcessed(msg.result);
      } else if (msg.type === 'error') {
        console.error('Worker işleme hatası:', msg.message);
        setUploadError(
          `${langRef.current === 'en' ? 'Image processing failed' : 'Görüntü işlenemedi'}: ${msg.message}`
        );
      }

      // Immediately dispatch latest queued job if user dragged slider while worker was busy
      if (pendingJobRef.current && workerRef.current) {
        const next = pendingJobRef.current;
        pendingJobRef.current = null;
        inFlightRef.current = true;
        const nextId = ++jobIdRef.current;
        workerRef.current.postMessage({
          type: 'process',
          jobId: nextId,
          gAlign: next.gAlign,
          bAlign: next.bAlign,
          settings: next.settings,
        });
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
      inFlightRef.current = false;
      pendingJobRef.current = null;
    };
  }, []);

  // Sync raw FITS channel buffers to Worker ONLY when dataset/channels change
  useEffect(() => {
    if (!workerRef.current) return;
    workerRef.current.postMessage({
      type: 'setChannels',
      rChannel,
      gChannel,
      bChannel,
      lumChannel,
    });
  }, [rChannel, gChannel, bChannel, lumChannel]);

  // Must stay below the setChannels effect so the worker aligns the new channels
  useEffect(() => {
    if (!alignTrigger) return;
    const jobId = ++alignSeqRef.current;
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'align', jobId });
      return;
    }
    alignPendingRef.current = false;
    applyAlignment(
      rChannel && gChannel ? autoAlignStars(rChannel, gChannel) : null,
      rChannel && bChannel ? autoAlignStars(rChannel, bChannel) : null
    );
  }, [alignTrigger]);

  // Core Image Synthesis Dispatch (zero main-thread freeze, latest-wins coalescing)
  useEffect(() => {
    if (!rChannel) {
      setProcessed(null);
      return;
    }

    const worker = workerRef.current;
    if (worker) {
      // The alignment answer sets new offsets, which re-runs this effect
      if (alignPendingRef.current) return;
      if (inFlightRef.current) {
        pendingJobRef.current = { gAlign, bAlign, settings };
        return;
      }
      inFlightRef.current = true;
      const jobId = ++jobIdRef.current;
      worker.postMessage({
        type: 'process',
        jobId,
        gAlign,
        bAlign,
        settings,
      });
      return;
    }

    // Fallback if Worker unavailable
    try {
      const effectiveG = gChannel || rChannel;
      const effectiveB = bChannel || rChannel;
      const result = processAstronomicalImage(
        rChannel,
        effectiveG,
        effectiveB,
        lumChannel,
        gAlign,
        bAlign,
        settings
      );
      setProcessed(result);
    } catch (err) {
      console.error('Görüntü işleme hatası:', err);
    }
  }, [rChannel, gChannel, bChannel, lumChannel, gAlign, bAlign, settings]);

  // Amateur Slider Handlers (translate simple 0..100 values to NASA pipeline parameters)
  const handleSkyDarknessChange = (val: number) => {
    setSkyDarkness(val);
    const abeStrength = parseFloat((0.2 + (val / 100) * 1.15).toFixed(2));
    const deep = !!autoResult?.faintBoost;
    const bp = parseFloat((deep ? (Math.max(0, val - 30) / 100) * 0.05 : (val / 100) * 0.14).toFixed(3));
    // Derin FITS'te ABE'yi otomatik ayar belirler (galaksi/kume acik, bulutsu kapali)
    const abeAllowed = deep ? !!autoResult?.abeEnabled : true;
    setSettings((prev) => ({ ...prev, abeEnabled: abeAllowed && val > 5, abeStrength, blackPoint: bp }));

    // Also keep JS9 lowLimit synced if viewing single-channel/colormap
    const nextLow = parseFloat(((val / 100) * maxPixelRaw * 0.28).toFixed(1));
    setLowLimit(Math.min(highLimit - 5, nextLow));
  };

  const handleNebulaBrightnessChange = (val: number) => {
    setNebulaBrightness(val);
    // Higher brightness -> brighter MTF midtone pivot (0.55 -> 0.18), stronger Arcsinh Q (4 -> 26), lower ZScale contrast (0.45 -> 0.18)
    const midtoneBalance = parseFloat((0.55 - (val / 100) * 0.37).toFixed(2));
    const q = Math.round(4 + (val / 100) * 22);
    const zscaleContrast = parseFloat((0.45 - (val / 100) * 0.27).toFixed(2));
    const gamma = parseFloat((0.88 + (val / 100) * 0.38).toFixed(2));
    setSettings((prev) => ({
      ...prev,
      midtoneBalance,
      arcsinhQ: q,
      zscaleContrast,
      gamma,
    }));

    // Sync JS9 contrast & highLimit for colormap modes
    const nextHigh = parseFloat((maxPixelRaw * (1.15 - (val / 100) * 0.45)).toFixed(1));
    setHighLimit(Math.max(lowLimit + 10, nextHigh));
    setContrast(parseFloat((((val - 50) / 100) * 0.55).toFixed(2)));
  };

  const handleDetailSharpnessChange = (val: number) => {
    setDetailSharpness(val);
    const deconvIterations = Math.round((val / 100) * 7);
    const detailBoost = parseFloat(((val / 100) * 0.75).toFixed(2));
    const recoverDetail = parseFloat(((val / 100) * 0.85).toFixed(2));
    const sharp = parseFloat(((val / 100) * 0.3).toFixed(2));
    setSettings((prev) => ({
      ...prev,
      deconvIterations,
      detailBoost,
      recoverDetail,
      unsharpAmount: sharp,
    }));
  };

  const handleSelectPalette = (palette: PaletteMode) => {
    setActiveColormap('rgb');
    setContrast(0);
    setBias(0);
    setSettings((prev) => ({ ...prev, paletteMode: palette }));
  };

  const handleRunAutopilot = () => {
    if (!rChannel) return;
    applyAutoFITS(rChannel, gChannel, bChannel);
    setActiveColormap('rgb');
    if (gChannel && bChannel && settings.paletteMode === 'monochrome_zscale') {
      setSettings((prev) => ({ ...prev, paletteMode: 'natural_rgb' }));
    }
  };

  const handleWorkspaceModeChange = (nextWorkspace: WorkspaceMode) => {
    setWorkspaceMode(nextWorkspace);
    setActiveColormap('rgb');
    setSettings((prev) => ({
      ...prev,
      forceSingleMono: nextWorkspace === 'monochrome',
      paletteMode:
        nextWorkspace === 'filtered' && gChannel && bChannel && prev.paletteMode === 'monochrome_zscale'
          ? 'natural_rgb'
          : prev.paletteMode,
    }));
  };

  // Load Preset Sample
  const handleSelectPreset = async (sample: PresetSample) => {
    setUploadError(null);
    setActivePresetId(sample.id);
    await preloadSampleData().catch(() => undefined);
    const dataset = generateSyntheticDataset(sample.id);
    setRChannel(dataset.red);
    setGChannel(dataset.green);
    setBChannel(dataset.blue);
    setLumChannel(null);
    setWorkspaceMode('filtered');
    applyAutoFITS(dataset.red, dataset.green, dataset.blue);
    setActiveColormap('rgb');
    setSettings((prev) => ({ ...prev, forceSingleMono: false, paletteMode: 'natural_rgb' }));
  };

  // Handle Single Channel Change (Expert Mode)
  const handleSetChannel = (filter: AstroFilter, channel: ImageChannelData | null) => {
    let nextR = rChannel;
    let nextG = gChannel;
    let nextB = bChannel;

    if (filter === 'Red') {
      nextR = channel;
      setRChannel(channel);
    } else if (filter === 'Green') {
      nextG = channel;
      setGChannel(channel);
    } else if (filter === 'Blue') {
      nextB = channel;
      setBChannel(channel);
    } else {
      setLumChannel(channel);
    }

    if (nextR) {
      applyAutoFITS(nextR, nextG, nextB);
      const hasMulti = !!(nextG && nextB);
      setWorkspaceMode(hasMulti ? 'filtered' : 'monochrome');
      setSettings((prev) => ({
        ...prev,
        forceSingleMono: !hasMulti,
        paletteMode: hasMulti && prev.paletteMode === 'monochrome_zscale' ? 'natural_rgb' : prev.paletteMode,
      }));
    }
  };

  // Handle Multi-file / Single-file Drag & Drop Upload
  const handleBatchUpload = async (files: FileList, preloaded?: ImageChannelData[]) => {
    // FileList canlidir: giris kutusu sifirlaninca bosalir, hemen kopyala
    const fileArray = Array.from(files);
    setIsProcessing(true);
    setUploadError(null);
    setActivePresetId('custom');

    try {
      const loadedGroups: ImageChannelData[][] = [];
      if (preloaded) loadedGroups.push(...preloaded.map((c) => [c]));
      for (let i = 0; i < fileArray.length; i++) {
        const channels = await loadAstronomicalChannels(fileArray[i]);
        loadedGroups.push(channels);
      }

      // Case 1: Single color RGB camera photo (JPG/PNG/WebP -> automatically split into R/G/B)
      if (loadedGroups.length === 1 && loadedGroups[0].length === 3) {
        const [camR, camG, camB] = loadedGroups[0];
        setRChannel(camR);
        setGChannel(camG);
        setBChannel(camB);
        setLumChannel(null);
        applyAutoFITS(camR, camG, camB, { skipStarAlign: true });
        setActiveColormap('rgb');
        setWorkspaceMode('filtered');
        setSettings((prev) => ({ ...prev, forceSingleMono: false, paletteMode: 'natural_rgb' }));
        return;
      }

      const loaded = loadedGroups.flat();

      if (loaded.some((c) => c.width !== loaded[0].width || c.height !== loaded[0].height)) {
        throw new Error(
          isEn
            ? 'All channels must have the same pixel size. Pick frames with matching dimensions.'
            : 'Kanalların piksel boyutları aynı olmalı. Aynı boyutta kareler seçin.'
        );
      }

      const narrow = loaded.length > 1 ? assignNarrowband(loaded) : null;
      if (narrow) {
        setRChannel(narrow.r);
        setGChannel(narrow.g);
        setBChannel(narrow.b);
        setLumChannel(null);
        applyAutoFITS(narrow.r, narrow.g, narrow.b);
        setActiveColormap('rgb');
        setWorkspaceMode('filtered');
        setSettings((prev) => ({ ...prev, forceSingleMono: false, paletteMode: narrow.palette }));
        return;
      }

      if (loaded.length === 1) {
        // Single monochrome file uploaded
        const single = loaded[0];
        setRChannel(single);
        setGChannel(null);
        setBChannel(null);
        setLumChannel(null);
        applyAutoFITS(single, null, null);
        // Otomatik mod: derin uzay FITS dogrudan yapay renkle, diger gorseller siyah-beyaz acilir
        setActiveColormap('rgb');
        setWorkspaceMode('monochrome');
        setSettings((prev) => ({
          ...prev,
          forceSingleMono: true,
          paletteMode: (prev.faintBoost ?? 0) > 0 ? 'natural_rgb' : 'monochrome_zscale',
        }));
      } else {
        // Multi-file upload (R, G, B or narrowband SHO/HOO)
        if (loaded.length >= 3 && loaded.every((x) => x.filter === 'Red')) {
          loaded[0].filter = 'Red';
          loaded[1].filter = 'Green';
          loaded[2].filter = 'Blue';
        }

        let nextR: ImageChannelData | null = null;
        let nextG: ImageChannelData | null = null;
        let nextB: ImageChannelData | null = null;

        for (const item of loaded) {
          if (item.filter === 'Red') nextR = item;
          else if (item.filter === 'Green') nextG = item;
          else if (item.filter === 'Blue') nextB = item;
          else if (item.filter === 'Luminance') setLumChannel(item);
        }

        if (!nextR) nextR = loaded[0];
        setRChannel(nextR);
        setGChannel(nextG);
        setBChannel(nextB);
        applyAutoFITS(nextR, nextG, nextB);
        setActiveColormap('rgb');
        const hasMulti = !!(nextG && nextB);
        setWorkspaceMode(hasMulti ? 'filtered' : 'monochrome');
        setSettings((prev) => ({
          ...prev,
          forceSingleMono: !hasMulti,
          paletteMode: hasMulti ? 'natural_rgb' : 'monochrome_zscale',
        }));
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : isEn
          ? 'Something went wrong while loading the file.'
          : 'Dosya yüklenirken hata oluştu.';
      setUploadError(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualAutoAlign = () => {
    if (!rChannel) return;
    requestStarAlign();
  };

  const handleApplyWizardChannels = (
    nextR: ImageChannelData,
    nextG: ImageChannelData | null,
    nextB: ImageChannelData | null,
    recommendedPalette: PaletteMode
  ) => {
    setUploadError(null);
    setActivePresetId('custom');
    setRChannel(nextR);
    setGChannel(nextG);
    setBChannel(nextB);
    setLumChannel(null);
    applyAutoFITS(nextR, nextG, nextB);
    setActiveColormap('rgb');
    const hasMulti = !!(nextG && nextB);
    setWorkspaceMode(hasMulti ? 'filtered' : 'monochrome');
    setSettings((prev) => ({
      ...prev,
      forceSingleMono: !hasMulti,
      paletteMode: recommendedPalette,
    }));
  };

  const currentHeaderSection = isCatalogOpen
    ? 'catalog'
    : isGuideOpen
    ? 'guide'
    : isHeaderOpen
    ? 'header'
    : 'studio';

  return (
    <div className="min-h-screen astro-ambient-bg text-slate-100 flex flex-col">
      {/* Top Bar Contract Header */}
      <StudioHeader
        activeSection={currentHeaderSection}
        onOpenStudio={() => {
          setIsCatalogOpen(false);
          setIsGuideOpen(false);
          setIsHeaderOpen(false);
        }}
        onOpenCatalog={() => setIsCatalogOpen(true)}
        onOpenGuide={() => {
          setGuideInitialTab('guide');
          setIsGuideOpen(true);
        }}
        onOpenFitsHeader={() => {
          setSelectedFitsChannel(rChannel);
          setIsHeaderOpen(true);
        }}
        onExport={() => setIsExportOpen(true)}
        onOpenStack={() => setIsStackOpen(true)}
        hasImage={!!processed}
        lang={lang}
        onLangChange={handleLangChange}
      />

      {/* Main 3-Column Studio Console */}
      <main className="flex-1 w-full max-w-[1860px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
        {uploadError && (
          <div className="px-4 py-2.5 bg-rose-950/60 border border-rose-800 rounded-md text-xs text-rose-200 flex items-center justify-between">
            <span>{uploadError}</span>
            <button
              onClick={() => setUploadError(null)}
              className="text-rose-300 hover:text-white underline cursor-pointer"
            >
              {isEn ? 'Close' : 'Kapat'}
            </button>
          </div>
        )}

        <div className="flex flex-col xl:flex-row gap-4 items-start">
          {/* Left Control Rail: Guided Amateur Mode OR Pro Expert JS9 Mode */}
          {mode === 'amateur' ? (
            <AmateurStudioPanel
              panelSection="left"
              lang={lang}
              mode={mode}
              onModeChange={setMode}
              workspaceMode={workspaceMode}
              onWorkspaceModeChange={handleWorkspaceModeChange}
              onBatchUpload={handleBatchUpload}
              isProcessing={isProcessing}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
              autoResult={autoResult}
              matchedStarsCount={matchedStarsCount}
              snrEstimate={processed?.snrEstimate || 0}
              paletteMode={settings.paletteMode}
              onSelectPalette={handleSelectPalette}
              skyDarkness={skyDarkness}
              onSkyDarknessChange={handleSkyDarknessChange}
              nebulaBrightness={nebulaBrightness}
              onNebulaBrightnessChange={handleNebulaBrightnessChange}
              detailSharpness={detailSharpness}
              onDetailSharpnessChange={handleDetailSharpnessChange}
              hdrDustContrast={settings.hdrDustContrast}
              onHdrDustContrastChange={(hdrDustContrast) =>
                setSettings((prev) => ({ ...prev, hdrDustContrast }))
              }
              faintBoost={settings.faintBoost ?? 0}
              onFaintBoostChange={(faintBoost) => setSettings((prev) => ({ ...prev, faintBoost }))}
              upscaleFactor={settings.upscaleFactor}
              onUpscaleFactorChange={(upscaleFactor) =>
                setSettings((prev) => ({ ...prev, upscaleFactor }))
              }
              nativeWidth={rChannel?.width}
              nativeHeight={rChannel?.height}
              onRunAutopilot={handleRunAutopilot}
              isSingleChannel={workspaceMode === 'monochrome' || (!!rChannel && !gChannel && !bChannel)}
              hasMultiChannel={!!gChannel && !!bChannel}
              monoCoreTint={settings.monoCoreTint}
              onMonoCoreTintChange={(monoCoreTint) =>
                setSettings((prev) => ({ ...prev, monoCoreTint }))
              }
              monoOuterTint={settings.monoOuterTint}
              onMonoOuterTintChange={(monoOuterTint) =>
                setSettings((prev) => ({ ...prev, monoOuterTint }))
              }
              onOpenRgbWizard={() => {
                setGuideInitialTab('wizard');
                setIsGuideOpen(true);
              }}
              onOpenSpccReport={() => setIsSpccOpen(true)}
            />
          ) : (
            <ExpertJS9Panel
              mode={mode}
              onModeChange={setMode}
              workspaceMode={workspaceMode}
              onWorkspaceModeChange={handleWorkspaceModeChange}
              rChannel={rChannel}
              gChannel={gChannel}
              bChannel={bChannel}
              lumChannel={lumChannel}
              onSetChannel={handleSetChannel}
              onInspectFitsHeader={(ch) => {
                setSelectedFitsChannel(ch);
                setIsHeaderOpen(true);
              }}
              activeColormap={activeColormap}
              onSetColormap={setActiveColormap}
              lowLimit={lowLimit}
              setLowLimit={setLowLimit}
              highLimit={highLimit}
              setHighLimit={setHighLimit}
              contrast={contrast}
              setContrast={setContrast}
              bias={bias}
              setBias={setBias}
              maxPixelRaw={maxPixelRaw}
              settings={settings}
              setSettings={setSettings}
              gAlign={gAlign}
              setGAlign={setGAlign}
              bAlign={bAlign}
              setBAlign={setBAlign}
              onAutoAlign={handleManualAutoAlign}
              blinkMode={blinkMode}
              onToggleBlink={() => setBlinkMode(!blinkMode)}
              blinkChannel={blinkChannel}
              onResetJS9={() => {
                setLowLimit(0);
                setHighLimit(maxPixelRaw);
                setContrast(0);
                setBias(0);
              }}
              onRunAutopilot={handleRunAutopilot}
              onOpenSpccReport={() => setIsSpccOpen(true)}
              lang={lang}
            />
          )}

          {/* Center Sticky Astronomical Viewport */}
          <div className="w-full flex-1 min-w-0 xl:sticky xl:top-18">
            <SpaceViewport
              processed={processed}
              rChannel={rChannel}
              gChannel={gChannel}
              bChannel={bChannel}
              blinkMode={blinkMode}
              blinkChannel={blinkChannel}
              activeColormap={activeColormap}
              paletteMode={settings.paletteMode}
              stretchAlgorithm={settings.stretchAlgorithm}
              lowLimit={lowLimit}
              highLimit={highLimit}
              contrast={contrast}
              bias={bias}
              maxPixelRaw={maxPixelRaw}
              region={region}
              onRegionChange={setRegion}
              zoom={zoom}
              onZoomChange={setZoom}
              onOpenAnalysis={(t, latestHover) => {
                setAnalysisHoverPixel(latestHover);
                if (t === 'photometry' && !region && processed) {
                  const rawScale = rChannel ? processed.width / Math.max(1, rChannel.width) : 1;
                  setRegion({
                    x: Math.round(processed.width / 2),
                    y: Math.round(processed.height / 2),
                    radius: Math.round(28 * rawScale),
                  });
                }
                setAnalysisType(t);
              }}
              onOpenSpccReport={workspaceMode === 'filtered' ? () => setIsSpccOpen(true) : undefined}
              canvasExportRef={canvasExportRef}
              lang={lang}
            />
          </div>

          {/* Right Control Rail in Amateur Mode: Palettes, Super-Resolution & Fine-Tuning */}
          {mode === 'amateur' && (
            <AmateurStudioPanel
              panelSection="right"
              lang={lang}
              mode={mode}
              onModeChange={setMode}
              workspaceMode={workspaceMode}
              onWorkspaceModeChange={handleWorkspaceModeChange}
              onBatchUpload={handleBatchUpload}
              isProcessing={isProcessing}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
              autoResult={autoResult}
              matchedStarsCount={matchedStarsCount}
              snrEstimate={processed?.snrEstimate || 0}
              paletteMode={settings.paletteMode}
              onSelectPalette={handleSelectPalette}
              skyDarkness={skyDarkness}
              onSkyDarknessChange={handleSkyDarknessChange}
              nebulaBrightness={nebulaBrightness}
              onNebulaBrightnessChange={handleNebulaBrightnessChange}
              detailSharpness={detailSharpness}
              onDetailSharpnessChange={handleDetailSharpnessChange}
              hdrDustContrast={settings.hdrDustContrast}
              onHdrDustContrastChange={(hdrDustContrast) =>
                setSettings((prev) => ({ ...prev, hdrDustContrast }))
              }
              faintBoost={settings.faintBoost ?? 0}
              onFaintBoostChange={(faintBoost) => setSettings((prev) => ({ ...prev, faintBoost }))}
              upscaleFactor={settings.upscaleFactor}
              onUpscaleFactorChange={(upscaleFactor) =>
                setSettings((prev) => ({ ...prev, upscaleFactor }))
              }
              nativeWidth={rChannel?.width}
              nativeHeight={rChannel?.height}
              onRunAutopilot={handleRunAutopilot}
              isSingleChannel={workspaceMode === 'monochrome' || (!!rChannel && !gChannel && !bChannel)}
              hasMultiChannel={!!gChannel && !!bChannel}
              monoCoreTint={settings.monoCoreTint}
              onMonoCoreTintChange={(monoCoreTint) =>
                setSettings((prev) => ({ ...prev, monoCoreTint }))
              }
              monoOuterTint={settings.monoOuterTint}
              onMonoOuterTintChange={(monoOuterTint) =>
                setSettings((prev) => ({ ...prev, monoOuterTint }))
              }
              onOpenRgbWizard={() => {
                setGuideInitialTab('wizard');
                setIsGuideOpen(true);
              }}
              onOpenSpccReport={() => setIsSpccOpen(true)}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <PresetsModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        onSelectPreset={handleSelectPreset}
        lang={lang}
      />

      <OwnPlGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        lang={lang}
        initialTab={guideInitialTab}
        currentR={rChannel}
        currentG={gChannel}
        currentB={bChannel}
        onApplyWizardChannels={handleApplyWizardChannels}
      />

      <FitsHeaderModal
        isOpen={isHeaderOpen}
        onClose={() => setIsHeaderOpen(false)}
        rChannel={rChannel}
        gChannel={gChannel}
        bChannel={bChannel}
        selectedChannel={selectedFitsChannel}
        lang={lang}
      />

      <StackModal
        isOpen={isStackOpen}
        onClose={() => setIsStackOpen(false)}
        onStacked={(channels) => handleBatchUpload([] as unknown as FileList, channels)}
        lang={lang}
      />

      <ExportModal
        getLinearPlanes={() =>
          rChannel
            ? {
                planes: linearPlanes(rChannel, gChannel, bChannel, gAlign, bAlign),
                width: rChannel.width,
                height: rChannel.height,
              }
            : null
        }
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        processed={processed}
        sourceCanvas={canvasExportRef.current}
        rChannel={rChannel}
        gChannel={gChannel}
        bChannel={bChannel}
        detectedObjectName={autoResult?.detectedObject}
        settings={settings}
        lang={lang}
      />

      <JS9AnalysisModals
        type={analysisType}
        onClose={() => setAnalysisType(null)}
        processed={processed}
        rChannel={rChannel}
        hoverPixel={analysisHoverPixel}
        region={region}
        maxPixelRaw={maxPixelRaw}
        lang={lang}
      />

      <SpccReportModal
        isOpen={isSpccOpen}
        onClose={() => setIsSpccOpen(false)}
        rChannel={rChannel}
        gChannel={gChannel}
        bChannel={bChannel}
        processed={processed}
        settings={settings}
        gAlign={gAlign}
        bAlign={bAlign}
        matchedStarsCount={matchedStarsCount}
        objectName={
          autoResult?.detectedObject || rChannel?.name || (isEn ? 'Deep-Sky Target' : 'Derin Uzay Hedefi')
        }
        onApplySpccFix={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        lang={lang}
      />
    </div>
  );
}
