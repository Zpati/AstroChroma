import React, { useState } from 'react';
import { ImageChannelData } from '../types/astronomy';
import { loadAstronomicalFile, createChannelThumbnail } from '../utils/image-loader';
import { detectNarrowband } from '../utils/fits-parser';
import { masterFrame, stackFrames, CalibrationMasters } from '../utils/calibration-stack';

interface StackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStacked: (channels: ImageChannelData[]) => void;
  lang: 'tr' | 'en';
}

type Slot = 'lights' | 'darks' | 'flats' | 'bias';

const groupKey = (c: ImageChannelData) =>
  detectNarrowband(c.fitsHeader?.filter || '', c.name) ?? c.filter;

const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 30));

export const StackModal: React.FC<StackModalProps> = ({ isOpen, onClose, onStacked, lang }) => {
  const isEn = lang === 'en';
  const [files, setFiles] = useState<Record<Slot, File[]>>({ lights: [], darks: [], flats: [], bias: [] });
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  if (!isOpen) return null;

  const slots: Array<[Slot, string]> = [
    ['lights', isEn ? 'Light frames (required, all filters)' : 'Işık kareleri (zorunlu, tüm filtreler)'],
    ['darks', isEn ? 'Dark frames (optional)' : 'Dark kareleri (isteğe bağlı)'],
    ['flats', isEn ? 'Flat frames (optional, per filter)' : 'Flat kareleri (isteğe bağlı, filtreye göre)'],
    ['bias', isEn ? 'Bias frames (optional)' : 'Bias kareleri (isteğe bağlı)'],
  ];

  const run = async () => {
    setBusy(true);
    const messages: string[] = [];
    const say = async (m: string) => {
      messages.push(m);
      setLog([...messages]);
      await yieldToUi();
    };
    try {
      const load = async (list: File[]) => {
        const out: ImageChannelData[] = [];
        for (const f of list) out.push(await loadAstronomicalFile(f));
        return out;
      };
      await say(isEn ? 'Reading files…' : 'Dosyalar okunuyor…');
      const lights = await load(files.lights);
      const darks = await load(files.darks);
      const flats = await load(files.flats);
      const bias = masterFrame(await load(files.bias));
      const dark = masterFrame(darks);
      const darkExptime = darks[0]?.fitsHeader?.exptime;

      const groups = new Map<string, ImageChannelData[]>();
      for (const l of lights) groups.set(groupKey(l), [...(groups.get(groupKey(l)) || []), l]);

      const results: ImageChannelData[] = [];
      for (const [key, group] of groups) {
        const flatGroup = flats.filter((f) => groupKey(f) === key);
        if (flats.length && !flatGroup.length) {
          await say(`${key}: ${isEn ? 'no matching flat, skipped flat correction' : 'uygun flat yok, flat uygulanmadı'}`);
        }
        const masters: CalibrationMasters = { bias, dark, darkExptime, flat: masterFrame(flatGroup) };
        await say(`${key}: ${group.length} ${isEn ? 'frames stacking…' : 'kare birleştiriliyor…'}`);
        const res = stackFrames(group, masters);
        res.channel.previewUrl = createChannelThumbnail(res.channel);
        results.push(res.channel);
        await say(
          `${key}: ${res.used}/${group.length} ${isEn ? 'used' : 'kare kullanıldı'}` +
            (res.rejected.length ? ` (${isEn ? 'not aligned' : 'hizalanamadı'}: ${res.rejected.join(', ')})` : '')
        );
      }
      onStacked(results);
    } catch (err) {
      await say(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-xl border border-slate-700 bg-[#0B101B] p-5 text-slate-100">
        <h2 className="text-base font-bold mb-1">{isEn ? 'Calibrate & Stack' : 'Kalibrasyon ve Birleştirme'}</h2>
        <p className="text-xs text-slate-400 mb-3">
          {isEn
            ? 'FITS only. Corrects shifts, not rotation.'
            : 'Yalnızca FITS. Kaymayı düzeltir, dönmeyi düzeltmez.'}
        </p>
        {slots.map(([slot, label]) => (
          <label key={slot} className="block mb-3 text-xs">
            <span className="block mb-1 font-medium">
              {label} — {files[slot].length}
            </span>
            <input
              type="file"
              multiple
              accept=".fits,.fit,.fts"
              disabled={busy}
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                setFiles((prev) => ({ ...prev, [slot]: list }));
              }}
            />
          </label>
        ))}
        {log.length > 0 && (
          <ul className="mb-3 text-[11px] font-mono text-slate-300 space-y-0.5">
            {log.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="px-3 py-2 text-xs rounded-md border border-slate-700 cursor-pointer">
            {isEn ? 'Close' : 'Kapat'}
          </button>
          <button
            onClick={run}
            disabled={busy || !files.lights.length}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-400 text-slate-950 disabled:opacity-40 cursor-pointer"
          >
            {busy ? (isEn ? 'Working…' : 'İşleniyor…') : isEn ? 'Stack' : 'Birleştir'}
          </button>
        </div>
      </div>
    </div>
  );
};
