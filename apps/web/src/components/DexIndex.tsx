// Searchable Pokédex directory island receiving a compact index (no moves payload)
// with National Pokédex numbers (#0001), generation/region filters, form category tabs, and sorting.
import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { PokemonType } from '@raid-lab/engine/types';
import {
  ALL_TYPES,
  formatDexNumber,
  getPokemonGeneration,
  isMegaOrPrimal,
  isShadowForm,
  type PokemonGeneration,
} from '@raid-lab/engine';
import { TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { PokemonIcon, TYPE_META, TypeInlineList } from '@raid-lab/ui';

export interface DexIndexItem {
  id: string;
  dex?: number;
  name: string;
  englishName: string;
  types: PokemonType[];
  atk: number;
  def: number;
  sta: number;
  maxCp: number;
  released: boolean;
}

interface DexIndexProps {
  items: DexIndexItem[];
  locale: Locale;
}

type FormCategory = 'all' | 'standard' | 'mega' | 'shadow';
type DexSort = 'cp' | 'dex' | 'atk';

const GENERATIONS: ('all' | PokemonGeneration)[] = [
  'all',
  'gen1',
  'gen2',
  'gen3',
  'gen4',
  'gen5',
  'gen6',
  'gen7',
  'gen8',
  'gen9',
];

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const DexIndex: React.FC<DexIndexProps> = ({ items, locale }) => {
  const t = TRANSLATIONS[locale];
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PokemonType | ''>('');
  const [selectedGen, setSelectedGen] = useState<'all' | PokemonGeneration>('all');
  const [formCategory, setFormCategory] = useState<FormCategory>('all');
  const [sortBy, setSortBy] = useState<DexSort>('cp');
  const [includeUnreleased, setIncludeUnreleased] = useState(false);

  const formCountsByDex = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of items) {
      if (!item.dex) continue;
      if (!includeUnreleased && !item.released) continue;
      counts.set(item.dex, (counts.get(item.dex) ?? 0) + 1);
    }
    return counts;
  }, [items, includeUnreleased]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const numQuery = q.replace(/^#0*/, '');
    const explicitFormSearch =
      /\b(mega|primal|shadow|sombroso|alola|galar|hisui|paldea|origin|origem|crowned|coroado|armored|armadura)\b/.test(
        q
      );
    const shouldGroupBase = formCategory === 'all' && !explicitFormSearch;

    const matched = items.filter((p) => {
      if (!includeUnreleased && !p.released) return false;
      if (selectedType && !p.types.includes(selectedType)) return false;
      if (selectedGen !== 'all' && getPokemonGeneration(p.dex) !== selectedGen) return false;
      if (formCategory === 'mega' && !isMegaOrPrimal(p)) return false;
      if (formCategory === 'shadow' && !isShadowForm(p)) return false;
      if (formCategory === 'standard' && (isMegaOrPrimal(p) || isShadowForm(p))) return false;
      if (!q) return true;
      const dexStr = p.dex ? String(p.dex) : '';
      return (
        normalize(p.name).includes(q) ||
        normalize(p.englishName).includes(q) ||
        (numQuery.length > 0 && dexStr === numQuery)
      );
    });

    const deduped = shouldGroupBase
      ? (() => {
          const byDex = new Map<number, DexIndexItem>();
          const unindexed: DexIndexItem[] = [];
          for (const p of matched) {
            if (!p.dex) {
              unindexed.push(p);
              continue;
            }
            const prev = byDex.get(p.dex);
            if (!prev) {
              byDex.set(p.dex, p);
              continue;
            }
            const score = (x: DexIndexItem) => (isShadowForm(x) ? 100 : 0) + (isMegaOrPrimal(x) ? 50 : 0) + x.id.length;
            if (score(p) < score(prev)) byDex.set(p.dex, p);
          }
          return [...byDex.values(), ...unindexed];
        })()
      : matched;

    return deduped
      .sort((a, b) => {
        if (sortBy === 'dex') return (a.dex ?? 9999) - (b.dex ?? 9999) || b.maxCp - a.maxCp;
        if (sortBy === 'atk') return b.atk - a.atk || b.maxCp - a.maxCp;
        return b.maxCp - a.maxCp || (a.dex ?? 9999) - (b.dex ?? 9999);
      })
      .slice(0, 72);
  }, [items, query, selectedType, selectedGen, formCategory, sortBy, includeUnreleased]);

  return (
    <section className="glass-panel p-4 sm:p-7 space-y-5">
      {/* Top Search + Form Category + Unreleased Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t.dex.searchLabel}
            placeholder={t.dex.searchPlaceholder}
            className="glass-control w-full py-2 pl-9 pr-8 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Form Category Pill Group */}
          <div
            role="group"
            aria-label={t.dex.filterByCategory}
            className="flex flex-wrap items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1"
          >
            {(
              [
                { id: 'all', label: t.dex.catAll },
                { id: 'standard', label: t.dex.catStandard },
                { id: 'mega', label: t.dex.catMega },
                { id: 'shadow', label: t.dex.catShadow },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={formCategory === cat.id}
                onClick={() => setFormCategory(cat.id)}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-all ${
                  formCategory === cat.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Sort Pill Group */}
          <div
            role="group"
            aria-label={t.teamSortLabel}
            className="flex items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1"
          >
            {(
              [
                { id: 'cp', label: t.dex.sortMaxCp },
                { id: 'dex', label: t.dex.sortDexNum },
                { id: 'atk', label: t.dex.sortAtk },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={sortBy === s.id}
                onClick={() => setSortBy(s.id)}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-all ${
                  sortBy === s.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeUnreleased}
              onChange={(e) => setIncludeUnreleased(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>{t.dex.includeUnreleased}</span>
          </label>
        </div>
      </div>

      {/* Generation / Region Filter Bar */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.dex.filterByGen}>
        {GENERATIONS.map((gen) => (
          <button
            key={gen}
            type="button"
            aria-pressed={selectedGen === gen}
            onClick={() => setSelectedGen(selectedGen === gen && gen !== 'all' ? 'all' : gen)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              selectedGen === gen
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'glass-control text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
            }`}
          >
            {t.dex.generations[gen]}
          </button>
        ))}
      </div>

      {/* Type Filter Bar */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.dex.filterByType}>
        <button
          type="button"
          aria-pressed={selectedType === ''}
          onClick={() => setSelectedType('')}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            selectedType === ''
              ? 'bg-sky-700 text-white'
              : 'glass-control text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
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
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              selectedType === tp
                ? 'bg-sky-700 text-white'
                : 'glass-control text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
            }`}
          >
            {TYPE_NAMES[locale][tp]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t.dex.emptyFiltered}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedType('');
              setSelectedGen('all');
              setFormCategory('all');
            }}
            className="glass-control px-4 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {t.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const typeColor = TYPE_META[p.types[0]]?.color ?? '#0284c7';
            return (
              <a
                key={p.id}
                href={`/${locale}/dex/${p.id}`}
                style={{ borderLeft: `3px solid ${typeColor}` }}
                className="group relative min-w-0 overflow-hidden rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.09] bg-white/55 dark:bg-white/[0.03] hover:bg-white/85 dark:hover:bg-white/[0.07] p-3.5 flex items-center gap-3.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <PokemonIcon
                  pokemonId={p.id}
                  name={p.name}
                  primaryType={p.types[0]}
                  size={56}
                  isShadow={p.id.endsWith('_shadow')}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
                      {p.name}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                      {formatDexNumber(p.dex)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <TypeInlineList types={p.types} iconSize={14} locale={locale} showText={false} />
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                      {t.cp} {p.maxCp.toLocaleString(t.numberLocale)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <span>
                        {t.atkShort} {p.atk}
                      </span>
                      <span>·</span>
                      <span>
                        {t.defShort} {p.def}
                      </span>
                      <span>·</span>
                      <span>
                        {t.staShort} {p.sta}
                      </span>
                    </div>
                    {formCategory === 'all' && p.dex && (formCountsByDex.get(p.dex) ?? 1) > 1 && (
                      <span className="rounded-full bg-[#EAF2F0] dark:bg-[#17262A] px-2 py-0.5 font-sans text-[10px] font-bold text-[#0E7C6B] dark:text-[#2DD4BF]">
                        +{(formCountsByDex.get(p.dex) ?? 1) - 1} {locale === 'pt' ? 'formas' : 'forms'}
                      </span>
                    )}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
};
