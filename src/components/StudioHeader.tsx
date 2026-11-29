import React from 'react';
import { Download, Sparkles } from 'lucide-react';

interface StudioHeaderProps {
  activeSection: 'studio' | 'catalog' | 'guide' | 'header';
  onOpenStudio: () => void;
  onOpenCatalog: () => void;
  onOpenGuide: () => void;
  onOpenFitsHeader: () => void;
  onExport: () => void;
  onOpenStack: () => void;
  hasImage: boolean;
  lang: 'tr' | 'en';
  onLangChange: (lang: 'tr' | 'en') => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeSection,
  onOpenStudio,
  onOpenCatalog,
  onOpenGuide,
  onOpenFitsHeader,
  onExport,
  onOpenStack,
  hasImage,
  lang,
  onLangChange,
}) => {
  const isEn = lang === 'en';
  return (
    <header className="h-14 border-b border-slate-800/80 bg-[#070A12]/85 backdrop-blur-md px-6 flex items-center justify-between gap-8 sticky top-0 z-40 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
      {/* Zone 1: Brand Emblem & Gradient Wordmark */}
      <button
        onClick={onOpenStudio}
        className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
      >
        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400/20 via-indigo-500/20 to-rose-500/20 border border-cyan-400/40 flex items-center justify-center shadow-[0_0_14px_rgba(34,211,238,0.2)] group-hover:border-cyan-300 transition-colors">
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
        </span>
        <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
          AstroChroma
        </span>
        <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
          Studio
        </span>
      </button>

      {/* Zone 2: Pill Navigation Links */}
      <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-lg bg-[#0B101B]/80 border border-slate-800/80 text-xs font-medium text-slate-400">
        <button
          onClick={onOpenStudio}
          className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
            activeSection === 'studio'
              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 shadow-[0_0_12px_rgba(34,211,238,0.12)]'
              : 'border border-transparent hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          {isEn ? 'Studio' : 'Stüdyo'}
        </button>

        <button
          onClick={onOpenCatalog}
          className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
            activeSection === 'catalog'
              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 shadow-[0_0_12px_rgba(34,211,238,0.12)]'
              : 'border border-transparent hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          {isEn ? 'Telescope Catalog' : 'Teleskop Kataloğu'}
        </button>

        <button
          onClick={onOpenGuide}
          className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
            activeSection === 'guide'
              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 shadow-[0_0_12px_rgba(34,211,238,0.12)]'
              : 'border border-transparent hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          {isEn ? 'Own.pl Guide' : 'Own.pl Rehberi'}
        </button>

        <button
          onClick={onOpenFitsHeader}
          disabled={!hasImage}
          className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            activeSection === 'header'
              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 shadow-[0_0_12px_rgba(34,211,238,0.12)]'
              : 'border border-transparent hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          {isEn ? 'FITS Header' : 'FITS Bilgisi'}
        </button>
      </nav>

      {/* Zone 3: Language Switcher + Primary Action CTA */}
      <div className="shrink-0 flex items-center gap-2.5">
        <div
          className="flex items-center p-0.5 rounded-lg bg-[#0B101B] border border-slate-800/90 text-[11px] font-mono"
          role="group"
          aria-label="Language"
        >
          <button
            onClick={() => onLangChange('tr')}
            className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
              lang === 'tr' ? 'bg-cyan-500/20 text-cyan-200 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            TR
          </button>
          <button
            onClick={() => onLangChange('en')}
            className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
              lang === 'en' ? 'bg-cyan-500/20 text-cyan-200 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            EN
          </button>
        </div>

        <button
          onClick={onOpenStack}
          className="px-3 py-2 text-xs font-semibold text-cyan-200 border border-cyan-500/40 hover:border-cyan-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isEn ? 'Stack Frames' : 'Kare Birleştir'}
        </button>

        <button
          onClick={onExport}
          disabled={!hasImage}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 rounded-lg transition-all shadow-[0_0_18px_rgba(34,211,238,0.22)] hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] disabled:shadow-none whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isEn ? 'Export High-Res' : 'Yüksek Kalite İndir'}</span>
        </button>
      </div>
    </header>
  );
};
