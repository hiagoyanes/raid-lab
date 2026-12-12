// Zero-Friction Box utility strip: 1-click Lobby Search String + local JSON backup export/import.
import React, { useRef, useState } from 'react';
import { Copy, Download, ShieldCheck, Upload } from 'lucide-react';
import { buildLobbySearchString, type SavedTeamPokemon } from '@raid-lab/engine';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { parseBoxJson, serializeBoxJson } from './boxJson';

interface BoxUtilityBarProps {
  team: SavedTeamPokemon[];
  locale: Locale;
  onImport: (members: SavedTeamPokemon[]) => void;
}

export const BoxUtilityBar: React.FC<BoxUtilityBarProps> = ({ team, locale, onImport }) => {
  const r = TRANSLATIONS[locale].roi;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const f = TRANSLATIONS[locale].field;
  const [code, setCode] = useState('');
  async function exportCode() {
    try {
      if (team.length > 500) throw Error();
      const stream = new Blob([serializeBoxJson(team)]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      const text = 'RL1.' + btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join(''));
      setCode(text);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        /* Manual copy remains available. */
      }
    } catch {
      setStatusMsg(f.retry);
    }
  }
  async function importCode() {
    try {
      if (!code.startsWith('RL1.') || code.length > 700000) throw Error();
      const bytes = Uint8Array.from(atob(code.slice(4)), (c) => c.charCodeAt(0));
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const decoder = new TextDecoder('utf-8', { fatal: true });
      let text = '',
        length = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 512000) {
          await reader.cancel();
          throw Error();
        }
        text += decoder.decode(value, { stream: true });
      }
      const parsed = parseBoxJson(text + decoder.decode());
      if (!parsed?.length) throw Error();
      onImport(parsed);
      setStatusMsg(r.boxImportedCount(parsed.length));
      setCode('');
    } catch {
      setStatusMsg(r.boxImportError);
    }
  }
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const searchString = buildLobbySearchString(
    team.map((m) => m.pokemonId),
    { locale }
  );

  const handleExport = () => {
    const blob = new Blob([serializeBoxJson(team)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'raidlab-box.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512000) {
      setStatusMsg(r.boxImportError);
      return;
    }
    const text = await file.text();
    const parsed = parseBoxJson(text);
    if (!parsed || parsed.length === 0) {
      setStatusMsg(r.boxImportError);
      return;
    }
    onImport(parsed);
    setStatusMsg(r.boxImportedCount(parsed.length));
    window.setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[16px] border border-slate-900/[0.07] dark:border-white/[0.08] bg-slate-900/[0.02] dark:bg-white/[0.02] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {searchString && (
          <button
            type="button"
            data-copy-text={searchString}
            className="rounded-[12px] bg-sky-700 px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
          >
            <Copy size={13} />
            <span>{r.boxCopySearch}</span>
          </button>
        )}
        {team.length > 0 && (
          <button
            type="button"
            onClick={handleExport}
            className="glass-control inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <Download size={13} />
            <span>{r.boxExportJson}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="glass-control inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <Upload size={13} />
          <span>{r.boxImportJson}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFile}
          className="hidden"
        />
        <details className="w-full">
          <summary>{f.backup}</summary>
          <textarea
            aria-label={f.backup}
            className="glass-control w-full"
            value={code}
            maxLength={700000}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCode(e.target.value.trim())}
          />
          <button disabled={!team.length} className="glass-control px-3" onClick={exportCode}>
            {f.backup} ↓
          </button>
          <button className="glass-control px-3" disabled={!code} onClick={importCode}>
            {f.restore}
          </button>
        </details>
        {statusMsg && <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{statusMsg}</span>}
      </div>

      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
        <span>{r.boxLocalBadge}</span>
      </span>
    </div>
  );
};
