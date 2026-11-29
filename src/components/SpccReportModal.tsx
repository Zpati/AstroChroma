import React, { useMemo, useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Sparkles, Download } from 'lucide-react';
import {
  ChannelAlignment,
  ColorSettings,
  ImageChannelData,
} from '../types/astronomy';
import { ProcessedImageData } from '../utils/astro-processing';
import { buildSpccVerificationReport } from '../utils/spcc-report';

interface SpccReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  rChannel: ImageChannelData | null;
  gChannel: ImageChannelData | null;
  bChannel: ImageChannelData | null;
  processed: ProcessedImageData | null;
  settings: ColorSettings;
  gAlign: ChannelAlignment;
  bAlign: ChannelAlignment;
  matchedStarsCount: number;
  objectName: string;
  onApplySpccFix: (patch: Partial<ColorSettings>) => void;
  lang?: 'tr' | 'en';
}

export const SpccReportModal: React.FC<SpccReportModalProps> = ({
  isOpen,
  onClose,
  rChannel,
  gChannel,
  bChannel,
  processed,
  settings,
  gAlign,
  bAlign,
  matchedStarsCount,
  objectName,
  onApplySpccFix,
  lang = 'tr',
}) => {
  const isEn = lang === 'en';
  const [appliedFix, setAppliedFix] = useState(false);

  const report = useMemo(() => {
    if (!isOpen || !rChannel) return null;
    return buildSpccVerificationReport({
      rChannel,
      gChannel,
      bChannel,
      processed,
      settings,
      gAlign,
      bAlign,
      matchedStarsCount,
      objectName,
      lang,
    });
  }, [
    isOpen,
    rChannel,
    gChannel,
    bChannel,
    processed,
    settings,
    gAlign,
    bAlign,
    matchedStarsCount,
    objectName,
    lang,
  ]);

  if (!isOpen || !report) return null;

  // Spectral SVG coordinates (wavelength 400 nm -> 720 nm)
  const specW = 460;
  const specH = 155;
  const minNm = 400;
  const maxNm = 720;
  const toSpecX = (nm: number) => 28 + ((nm - minNm) / (maxNm - minNm)) * (specW - 44);

  // Build smooth Gaussian bandpass SVG path for each active channel
  const buildBandPath = (centerNm: number, widthNm: number, peakH: number) => {
    const sigma = Math.max(4, widthNm * 0.45);
    const pts: string[] = [];
    const baseY = specH - 24;
    for (let nm = minNm; nm <= maxNm; nm += 2) {
      const z = (nm - centerNm) / sigma;
      const amp = Math.exp(-0.5 * z * z) * peakH;
      const x = toSpecX(nm);
      const y = baseY - amp;
      pts.push(`${nm === minNm ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return `${pts.join(' ')} L ${toSpecX(maxNm).toFixed(1)} ${baseY} L ${toSpecX(minNm).toFixed(1)} ${baseY} Z`;
  };

  // Planckian B-V Scatter SVG coordinates (B-V from -0.35 to +1.65)
  const bvW = 360;
  const bvH = 155;
  const toBvX = (bv: number) => 30 + ((bv + 0.35) / 2.0) * (bvW - 46);
  const toMagY = (mag: number) => bvH - 24 - Math.min(1, Math.max(0.1, mag)) * (bvH - 42);

  const handleDownloadJsonReport = () => {
    const payload = JSON.stringify(report, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${isEn ? 'spcc_report' : 'spcc_dogrulama'}_${objectName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const passCount = report.checks.filter((c) => c.status === 'pass').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-[#0A0E17] border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0F141F]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {isEn ? 'Color Balance Report (estimated from the image, not a catalog calibration)' : 'Renk Dengesi Raporu (görüntüden tahmin, katalog kalibrasyonu değildir)'}
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-2">
              <span className="text-cyan-300">{report.objectName}</span>
              <span aria-hidden="true">·</span>
              <span>{report.paletteModeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? 'Measured' : 'Ölçüm'} {report.generatedAt}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={isEn ? 'Close' : 'Kapat'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-300">
          {/* Quantitative Telemetry Strip (tabular-nums, unboxed hairline grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-[#0D1119] border border-slate-800 rounded-lg">
              <div className="text-[11px] text-slate-400">{isEn ? 'Checks Passed' : 'Doğrulanan Kriter'}</div>
              <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">
                {passCount} / {report.checks.length}
              </div>
              <div className="text-[11px] text-emerald-400 mt-0.5 font-mono">
                {passCount === report.checks.length ? (isEn ? 'Nominal Calibration' : 'Nominal Kalibrasyon') : (isEn ? 'Fine-Tuning Suggested' : 'İnce Ayar Önerilir')}
              </div>
            </div>

            <div className="p-3 bg-[#0D1119] border border-slate-800 rounded-lg">
              <div className="text-[11px] text-slate-400">{isEn ? 'Planck Star Average' : 'Planck Yıldız Ortalaması'}</div>
              <div className="text-xl font-mono font-bold text-amber-300 tabular-nums mt-1">
                {report.meanStarTempK} <span className="text-xs font-normal text-slate-400">K</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                {isEn ? 'G2V deviation' : 'G2V Sapma'} Δ(B−V): {report.g2vDeviationIndex}
              </div>
            </div>

            <div className="p-3 bg-[#0D1119] border border-slate-800 rounded-lg">
              <div className="text-[11px] text-slate-400">{isEn ? 'Hα / [O III] Flux Ratio' : 'Hα / [O III] Akı Oranı'}</div>
              <div className="text-xl font-mono font-bold text-cyan-300 tabular-nums mt-1">
                {report.haToOiiiRatio.toFixed(2)}×
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                [S II]/Hα: {report.siiToHaRatio.toFixed(2)}×
              </div>
            </div>

            <div className="p-3 bg-[#0D1119] border border-slate-800 rounded-lg">
              <div className="text-[11px] text-slate-400">{isEn ? 'Sky Neutrality Spread' : 'Sky Nötrlük Yayılımı'}</div>
              <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">
                {report.skyNeutralityRmsAdu.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">ADU</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                {isEn
                  ? `Clipped core: ${report.clippedHighlightPct.toFixed(2)}%`
                  : `Kırpılan Çekirdek: %${report.clippedHighlightPct.toFixed(2)}`}
              </div>
            </div>
          </div>

          {/* Spectral Bandpass + Planckian Star Locus Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Spectral Wavelength Response Chart */}
            <div className="lg:col-span-7 p-4 bg-[#0D1119] border border-slate-800 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white">
                  {isEn ? 'Spectral Filter Passbands (400 – 720 nm)' : 'Spektral Filtre Geçiş Bantları (400 – 720 nm)'}
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  Hα 656.3 · [O III] 500.7 · [S II] 672.4 nm
                </span>
              </div>

              <svg
                viewBox={`0 0 ${specW} ${specH}`}
                className="w-full h-40 bg-[#07090E] border border-slate-800/80 rounded"
              >
                {/* Reference emission dashed lines */}
                {[
                  { nm: 500.7, label: 'OIII', color: '#22D3EE' },
                  { nm: 656.3, label: 'Hα', color: '#F43F5E' },
                  { nm: 672.4, label: 'SII', color: '#F59E0B' },
                ].map((ref) => {
                  const rx = toSpecX(ref.nm);
                  return (
                    <g key={ref.label}>
                      <line
                        x1={rx}
                        y1={12}
                        x2={rx}
                        y2={specH - 24}
                        stroke={ref.color}
                        strokeOpacity={0.35}
                        strokeDasharray="3 3"
                      />
                      <text
                        x={rx}
                        y={11}
                        textAnchor="middle"
                        fill={ref.color}
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {ref.label}
                      </text>
                    </g>
                  );
                })}

                {/* Active channel transmission curves scaled by normalized SNR / Gain */}
                {report.channels.map((ch) => {
                  const peakH = Math.max(
                    32,
                    Math.min(102, 55 + ch.appliedGain * 22 + Math.min(20, ch.snr * 0.2))
                  );
                  return (
                    <path
                      key={ch.slot}
                      d={buildBandPath(ch.wavelengthNm, ch.bandwidthNm, peakH)}
                      fill={ch.fillColor}
                      stroke={ch.strokeColor}
                      strokeWidth="1.75"
                    />
                  );
                })}

                {/* Baseline & Wavelength ticks */}
                <line
                  x1={28}
                  y1={specH - 24}
                  x2={specW - 16}
                  y2={specH - 24}
                  stroke="#334155"
                  strokeWidth="1"
                />
                {[420, 480, 540, 600, 660, 700].map((tick) => (
                  <text
                    key={tick}
                    x={toSpecX(tick)}
                    y={specH - 9}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick}nm
                  </text>
                ))}
              </svg>
            </div>

            {/* Empirical Planckian Star Locus Scatter */}
            <div className="lg:col-span-5 p-4 bg-[#0D1119] border border-slate-800 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white">
                  {isEn ? 'Star Temperature Distribution (Planck B−V)' : 'Yıldız Sıcaklık Dağılımı (Planck B−V)'}
                </h3>
                <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                  {report.detectedStars.length} {isEn ? 'stars' : 'yıldız'}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${bvW} ${bvH}`}
                className="w-full h-40 bg-[#07090E] border border-slate-800/80 rounded"
              >
                {/* G2V Solar reference vertical line at B-V = 0.65 */}
                <line
                  x1={toBvX(0.65)}
                  y1={14}
                  x2={toBvX(0.65)}
                  y2={bvH - 24}
                  stroke="#FBBF24"
                  strokeOpacity={0.5}
                  strokeDasharray="3 3"
                />
                <text
                  x={toBvX(0.65)}
                  y={11}
                  textAnchor="middle"
                  fill="#FBBF24"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  G2V (5778K)
                </text>

                {/* Detected stars plotted by actual measured color */}
                {report.detectedStars.map((star, idx) => {
                  const color =
                    star.tempKelvin >= 7400
                      ? '#60A5FA'
                      : star.tempKelvin >= 6000
                      ? '#F8FAFC'
                      : star.tempKelvin >= 4900
                      ? '#FDE047'
                      : '#FB923C';
                  return (
                    <circle
                      key={idx}
                      cx={toBvX(star.bvIndex)}
                      cy={toMagY(star.magProxy)}
                      r={2.5 + star.magProxy * 1.8}
                      fill={color}
                      fillOpacity={0.85}
                    />
                  );
                })}

                <line
                  x1={30}
                  y1={bvH - 24}
                  x2={bvW - 16}
                  y2={bvH - 24}
                  stroke="#334155"
                  strokeWidth="1"
                />
                <text
                  x={toBvX(-0.25)}
                  y={bvH - 9}
                  textAnchor="start"
                  fill="#60A5FA"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {isEn ? 'O/B Blue' : 'O/B Mavi'}
                </text>
                <text
                  x={toBvX(0.65)}
                  y={bvH - 9}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  B−V 0.65
                </text>
                <text
                  x={toBvX(1.55)}
                  y={bvH - 9}
                  textAnchor="end"
                  fill="#FB923C"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {isEn ? 'K/M Orange' : 'K/M Turuncu'}
                </text>
              </svg>

              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>O/B: {report.starClassCounts.hotBlue}</span>
                <span>A/F: {report.starClassCounts.whiteAF}</span>
                <span>G: {report.starClassCounts.solarG}</span>
                <span>K/M: {report.starClassCounts.coolKM}</span>
              </div>
            </div>
          </div>

          {/* Per-Channel Spectral & Photometric Table */}
          <div className="border border-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead className="bg-[#0F141F] border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">{isEn ? 'Channel' : 'Kanal'}</th>
                  <th className="py-2.5 px-3">{isEn ? 'Detected Filter / Gas' : 'Tanımlanan Filtre / Gaz'}</th>
                  <th className="py-2.5 px-3">{isEn ? 'Wavelength' : 'Dalga Boyu'}</th>
                  <th className="py-2.5 px-3">{isEn ? 'Exposure' : 'Pozlama'}</th>
                  <th className="py-2.5 px-3">SNR</th>
                  <th className="py-2.5 px-3">{isEn ? 'Gain' : 'Kazanç'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0D1119]">
                {report.channels.map((ch) => (
                  <tr key={ch.slot} className="hover:bg-slate-900/50">
                    <td className="py-2 px-3 font-semibold text-white">{ch.slot}</td>
                    <td className="py-2 px-3">
                      <div className="text-slate-100">{ch.bandLabel}</div>
                      <div className="text-[10px] text-slate-400 font-sans">{ch.ionSpecies}</div>
                    </td>
                    <td className="py-2 px-3 text-cyan-300">{ch.wavelengthNm} nm</td>
                    <td className="py-2 px-3 text-slate-300">
                      {ch.exptimeSec > 0 ? `${ch.exptimeSec}s` : '—'}
                    </td>
                    <td className="py-2 px-3 text-emerald-400">{ch.snr.toFixed(1)}</td>
                    <td className="py-2 px-3 text-amber-300">×{ch.appliedGain.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verification Checklist (Text-first semantic checks) */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200">
              {isEn ? 'Spectrophotometric Checks' : 'Spektrofotometrik Doğrulama Kontrolleri'}
            </h3>
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#0D1119]">
              {report.checks.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100">{item.title}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      {item.detail}
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 font-mono text-[11px] whitespace-nowrap shrink-0 ${
                      item.status === 'pass' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {item.status === 'pass' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    <span>{item.statusLabel}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-[#0F141F] flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400 font-mono">
            {appliedFix
              ? isEn
                ? 'Star-based color balance gains were applied to the current image.'
                : 'Yıldıza göre renk dengesi düzeltme kazançları aktif görüntüye uygulandı.'
              : isEn
              ? 'Computed from the actual pixels and FITS header.'
              : 'Gerçek piksel ve FITS başlığı spektrumundan hesaplanmıştır.'}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadJsonReport}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isEn ? 'Download JSON Report' : 'JSON Rapor İndir'}</span>
            </button>

            <button
              onClick={() => {
                onApplySpccFix(report.recommendedAdjustments);
                setAppliedFix(true);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isEn ? 'Apply Star-Based Color Balance' : 'Yıldıza Göre Renk Dengesini Uygula'}</span>
            </button>

            <button
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isEn ? 'Close' : 'Kapat'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
