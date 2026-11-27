import React, { useState } from 'react';
import { X, Search, FileCode, Layers } from 'lucide-react';
import { ImageChannelData } from '../types/astronomy';

interface FitsHeaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  rChannel: ImageChannelData | null;
  gChannel: ImageChannelData | null;
  bChannel: ImageChannelData | null;
  selectedChannel?: ImageChannelData | null;
  lang: 'tr' | 'en';
}

export const FitsHeaderModal: React.FC<FitsHeaderModalProps> = ({
  isOpen,
  onClose,
  rChannel,
  gChannel,
  bChannel,
  selectedChannel,
  lang,
}) => {
  const [activeFilter, setActiveFilter] = useState<'Red' | 'Green' | 'Blue'>(
    selectedChannel?.filter === 'Green' ? 'Green' : selectedChannel?.filter === 'Blue' ? 'Blue' : 'Red'
  );
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const currentChannel =
    activeFilter === 'Red' ? rChannel : activeFilter === 'Green' ? gChannel : bChannel;
  const header = currentChannel?.fitsHeader;

  const cards = header?.rawCards || [
    { key: 'SIMPLE', value: 'T', comment: 'Standard FITS format' },
    { key: 'BITPIX', value: String(header?.bitpix || 16), comment: 'Bits per pixel' },
    { key: 'NAXIS', value: '2', comment: '2-dimensional image array' },
    { key: 'NAXIS1', value: String(header?.naxis1 || currentChannel?.width || 640), comment: 'Width in pixels' },
    { key: 'NAXIS2', value: String(header?.naxis2 || currentChannel?.height || 480), comment: 'Height in pixels' },
    { key: 'BZERO', value: String(header?.bzero ?? 32768), comment: 'Physical offset = BZERO + BSCALE * raw' },
    { key: 'BSCALE', value: String(header?.bscale ?? 1), comment: 'Linear scaling factor' },
    { key: 'TELESCOP', value: header?.telescope || 'MicroObservatory (Donald / Ben / Cecilia)', comment: 'Telescope identifier' },
    { key: 'INSTRUME', value: header?.instrument || 'KAF-0401E CCD', comment: 'Camera model' },
    { key: 'OBJECT', value: header?.object || 'Target Object', comment: 'Astronomical celestial target' },
    { key: 'FILTER', value: header?.filter || activeFilter, comment: 'Optical bandpass filter' },
    { key: 'EXPTIME', value: String(header?.exptime || 60), comment: 'Exposure time (seconds)' },
    { key: 'DATE-OBS', value: header?.dateObs || new Date().toISOString(), comment: 'UTC timestamp of observation' },
    { key: 'OBSERVER', value: header?.observer || 'Harvard-Smithsonian CfA Own.pl', comment: 'Principal observer' },
  ];

  const filteredCards = cards.filter(
    (c) =>
      c.key.toLowerCase().includes(search.toLowerCase()) ||
      c.value.toLowerCase().includes(search.toLowerCase()) ||
      (c.comment && c.comment.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-[#0A0E17] border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0F141F]">
          <div className="flex items-center gap-2.5">
            <FileCode className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'tr' ? 'FITS Başlık ve Metaveri İnceleyici' : 'FITS Header & Metadata Inspector'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'tr'
                  ? 'Astronomik dosyadaki teleskop, pozlama süresi ve sensör parametreleri'
                  : 'Telescope parameters, sensor calibration, and observation metadata'}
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

        {/* Channel selector and search */}
        <div className="px-6 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-[#080B11]">
          {/* Channel buttons */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              {lang === 'tr' ? 'Kanal:' : 'Channel:'}
            </span>
            <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800">
              <button
                onClick={() => setActiveFilter('Red')}
                disabled={!rChannel}
                className={`px-3 py-1 text-xs font-mono rounded transition-colors cursor-pointer disabled:opacity-40 ${
                  activeFilter === 'Red'
                    ? 'bg-red-950 text-red-300 font-semibold border border-red-800/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                R ({rChannel ? 'Yüklü' : 'Boş'})
              </button>
              <button
                onClick={() => setActiveFilter('Green')}
                disabled={!gChannel}
                className={`px-3 py-1 text-xs font-mono rounded transition-colors cursor-pointer disabled:opacity-40 ${
                  activeFilter === 'Green'
                    ? 'bg-emerald-950 text-emerald-300 font-semibold border border-emerald-800/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                G ({gChannel ? 'Yüklü' : 'Boş'})
              </button>
              <button
                onClick={() => setActiveFilter('Blue')}
                disabled={!bChannel}
                className={`px-3 py-1 text-xs font-mono rounded transition-colors cursor-pointer disabled:opacity-40 ${
                  activeFilter === 'Blue'
                    ? 'bg-cyan-950 text-cyan-300 font-semibold border border-cyan-800/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                B ({bChannel ? 'Yüklü' : 'Boş'})
              </button>
            </div>
          </div>

          {/* Search box */}
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={lang === 'tr' ? 'Anahtar kelime ara...' : 'Search keyword...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-500 font-mono"
            />
          </div>
        </div>

        {/* FITS Cards Table */}
        <div className="flex-1 overflow-y-auto p-6 font-mono text-xs">
          {currentChannel ? (
            <div className="border border-slate-800 rounded-lg overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-[#0F141F] border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4 w-32">Keyword</th>
                    <th className="py-2.5 px-4 w-52">Value</th>
                    <th className="py-2.5 px-4">Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredCards.map((card, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-2 px-4 font-bold text-amber-300">{card.key}</td>
                      <td className="py-2 px-4 text-cyan-300 truncate max-w-xs">{card.value}</td>
                      <td className="py-2 px-4 text-slate-400">{card.comment || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              {lang === 'tr'
                ? 'Bu kanal için FITS verisi henüz yüklenmedi.'
                : 'No FITS data loaded for this channel yet.'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#0F141F] flex justify-between items-center text-xs text-slate-400">
          <span>
            {currentChannel?.name || '—'} ({currentChannel?.width}×{currentChannel?.height} px)
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
          >
            {lang === 'tr' ? 'Kapat' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
