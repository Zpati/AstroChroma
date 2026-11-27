import React from 'react';
import { Sparkles, Telescope, Clock, Layers, ArrowRight, X } from 'lucide-react';
import { PRESET_SAMPLES } from '../utils/synthetic-generator';
import { PresetSample } from '../types/astronomy';

interface PresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPreset: (preset: PresetSample) => void;
  lang: 'tr' | 'en';
}

export const PresetsModal: React.FC<PresetsModalProps> = ({
  isOpen,
  onClose,
  onSelectPreset,
  lang,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#0A0E17] border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0F141F]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'tr'
                  ? 'MicroObservatory Örnek Teleskop Verileri'
                  : 'MicroObservatory Sample Telescope Datasets'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'tr'
                  ? 'Harvard CfA teleskopları ile çekilmiş gerçekçi R, G, B filtre pozlamalarını anında test edin'
                  : 'Instantly test realistic R, G, B filter exposures captured with Harvard CfA telescopes'}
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

        {/* Grid of Presets */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRESET_SAMPLES.map((sample) => (
            <div
              key={sample.id}
              className="group bg-[#0F141F] border border-slate-800 hover:border-cyan-500/60 rounded-lg p-4 flex flex-col justify-between transition-all hover:bg-slate-900/60"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-cyan-400 font-semibold truncate">
                    {sample.catalog}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0">
                    {lang === 'tr' ? sample.categoryTr : sample.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {lang === 'tr' ? sample.nameTr : sample.name}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                    {lang === 'tr' ? sample.descriptionTr : sample.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-1 font-mono text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5 truncate">
                    <Telescope className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate" title={sample.telescope}>
                      {sample.telescope}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{sample.exposureInfo}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>3 Kanal (R + G + B FITS)</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  onSelectPreset(sample);
                  onClose();
                }}
                className="mt-4 w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-cyan-500 hover:text-black rounded transition-all cursor-pointer"
              >
                <span>{lang === 'tr' ? 'Bu Veriyi Yükle' : 'Load Dataset'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
