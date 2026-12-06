// Searchable Moves database table with official pt-BR + EN search and PvE metrics.
import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Move, PokemonType } from '@raid-lab/engine/types';
import { ALL_TYPES, normalizeType } from '@raid-lab/engine';
import { localizeMoveName, TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { TypeIcon } from '@raid-lab/ui';

interface MovesIndexProps {
  moves: Move[];
  locale: Locale;
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const MovesIndex: React.FC<MovesIndexProps> = ({ moves, locale }) => {
  const t = TRANSLATIONS[locale];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'fast' | 'charged'>('all');
  const [selectedType, setSelectedType] = useState<PokemonType | ''>('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return moves.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      const normType = normalizeType(m.type);
      if (selectedType && normType !== selectedType) return false;
      if (!q) return true;
      return (
        normalize(m.name).includes(q) ||
        normalize(localizeMoveName(m.id, m.name, 'pt')).includes(q) ||
        normalize(TYPE_NAMES[locale][normType]).includes(q)
      );
    });
  }, [moves, query, category, selectedType, locale]);

  return (
    <section className="glass-panel p-4 sm:p-7 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t.movesCatalog.searchLabel}
            placeholder={t.movesCatalog.searchPlaceholder}
            className="glass-control w-full py-2 pl-9 pr-8 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label={t.movesCatalog.filterByCategory}
          className="flex items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1"
        >
          {(
            [
              { id: 'all', label: t.all },
              { id: 'fast', label: t.movesCatalog.catFast },
              { id: 'charged', label: t.movesCatalog.catCharged },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={category === opt.id}
              onClick={() => setCategory(opt.id)}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                category === opt.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
          className={`glass-control inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            filtersOpen || selectedType
              ? 'border-sky-500/45 text-sky-700 dark:text-sky-300'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          <SlidersHorizontal size={14} />
          <span>{t.dex.moreFilters}</span>
          {selectedType && (
            <span className="rounded-full bg-sky-700 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white">1</span>
          )}
          <ChevronDown size={14} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
        </button>

        {!filtersOpen && selectedType && (
          <button
            type="button"
            onClick={() => setSelectedType('')}
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white"
          >
            <TypeIcon type={selectedType} size={14} locale={locale} />
            <span>{TYPE_NAMES[locale][selectedType]}</span>
            <X size={12} />
          </button>
        )}
      </div>

      {filtersOpen && (
        <div className="go-tray p-4 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.dex.filterByType}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.dex.filterByType}>
            <button
              type="button"
              aria-pressed={selectedType === ''}
              onClick={() => setSelectedType('')}
              className={`rounded-full px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                selectedType === '' ? 'bg-sky-700 text-white' : 'glass-control text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.all}
            </button>
            {ALL_TYPES.map((tp) => (
              <button
                key={tp}
                type="button"
                aria-pressed={selectedType === tp}
                onClick={() => setSelectedType(selectedType === tp ? '' : tp)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  selectedType === tp ? 'bg-sky-700 text-white' : 'glass-control text-slate-600 dark:text-slate-300'
                }`}
              >
                <TypeIcon type={tp} size={15} locale={locale} />
                <span>{TYPE_NAMES[locale][tp]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t.movesCatalog.emptyFiltered}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
              setSelectedType('');
            }}
            className="glass-control px-4 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {t.clearFilters}
          </button>
        </div>
      ) : (
        <div
          className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-[12px]"
          tabIndex={0}
          role="region"
          aria-label={t.portal.navMoves}
        >
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/[0.07] dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">{t.movesCatalog.colMove}</th>
                <th className="py-2.5 px-3">{t.movesCatalog.colCategory}</th>
                <th className="py-2.5 px-3 text-right">{t.movesCatalog.colPower}</th>
                <th className="py-2.5 px-3 text-right">{t.movesCatalog.colEnergy}</th>
                <th className="py-2.5 px-3 text-right">{t.movesCatalog.colDuration}</th>
                <th className="py-2.5 pl-3 text-right">DPS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.06]">
              {filtered.map((m) => {
                const dps = m.duration > 0 ? m.power / m.duration : 0;
                return (
                  <tr key={m.id} className="hover:bg-white/50 dark:hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <TypeIcon type={m.type} size={18} locale={locale} />
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {localizeMoveName(m.id, m.name, locale)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                      {m.category === 'fast' ? t.movesCatalog.catFast : t.movesCatalog.catCharged}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{m.power}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{m.energy}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{m.duration.toFixed(1)}s</td>
                    <td className="py-2.5 pl-3 text-right font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                      {dps.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
