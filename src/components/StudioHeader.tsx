import React from 'react';
import { Download } from 'lucide-react';

interface StudioHeaderProps {
  activeSection: 'studio' | 'catalog' | 'guide' | 'header';
  onOpenStudio: () => void;
  onOpenCatalog: () => void;
  onOpenGuide: () => void;
  onOpenFitsHeader: () => void;
  onExport: () => void;
  hasImage: boolean;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeSection,
  onOpenStudio,
  onOpenCatalog,
  onOpenGuide,
  onOpenFitsHeader,
  onExport,
  hasImage,
}) => {
  return (
    <header className="h-14 border-b border-slate-800 bg-[#080B11] px-6 flex items-center justify-between gap-8 sticky top-0 z-40">
      {/* Zone 1: Single-element Brand Wordmark */}
      <button
        onClick={onOpenStudio}
        className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-cyan-300 transition-colors"
      >
        AstroChroma
      </button>

      {/* Zone 2: Clean Single-Line Navigation Links */}
      <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
        <button
          onClick={onOpenStudio}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
            activeSection === 'studio'
              ? 'text-white border-cyan-400'
              : 'border-transparent hover:text-slate-100 hover:border-slate-700'
          }`}
        >
          Stüdyo
        </button>

        <button
          onClick={onOpenCatalog}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
            activeSection === 'catalog'
              ? 'text-white border-cyan-400'
              : 'border-transparent hover:text-slate-100 hover:border-slate-700'
          }`}
        >
          Teleskop Kataloğu
        </button>

        <button
          onClick={onOpenGuide}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
            activeSection === 'guide'
              ? 'text-white border-cyan-400'
              : 'border-transparent hover:text-slate-100 hover:border-slate-700'
          }`}
        >
          Own.pl Rehberi
        </button>

        <button
          onClick={onOpenFitsHeader}
          disabled={!hasImage}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 disabled:opacity-40 disabled:cursor-not-allowed ${
            activeSection === 'header'
              ? 'text-white border-cyan-400'
              : 'border-transparent hover:text-slate-100 hover:border-slate-700'
          }`}
        >
          FITS Bilgisi
        </button>
      </nav>

      {/* Zone 3: Single Primary Action CTA */}
      <div className="shrink-0">
        <button
          onClick={onExport}
          disabled={!hasImage}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Yüksek Kalite İndir</span>
        </button>
      </div>
    </header>
  );
};
