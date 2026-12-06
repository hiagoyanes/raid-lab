// Searchable Pokédex directory island receiving a compact index (no moves payload)
// with National Pokédex numbers (#0001), generation/region filters, form category tabs, and sorting.
import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type { PokemonType } from '@raid-lab/engine/types';
import {
  formatDexNumber,
  getPokemonGeneration,
  isMegaOrPrimal,
  isShadowForm,
  type PokemonGeneration,
} from '@raid-lab/engine';
import { TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { PokemonIcon, TYPE_META, TypeIcon, TypeInlineList } from '@raid-lab/ui';
import { DexFiltersTray } from './DexFiltersTray';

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

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const PAGE_SIZE = 72;

export const DexIndex: React.FC<DexIndexProps> = ({ items, locale }) => {
  const t = TRANSLATIONS[locale];
  const containerRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PokemonType | ''>('');
  const [selectedGen, setSelectedGen] = useState<'all' | PokemonGeneration>('all');
  const [formCategory, setFormCategory] = useState<FormCategory>('all');
  const [sortBy, setSortBy] = useState<DexSort>('cp');
  const [includeUnreleased, setIncludeUnreleased] = useState(false);
  const [includeAltForms, setIncludeAltForms] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const formCountsByDex = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of items) {
      if (!item.dex) continue;
      if (!includeUnreleased && !item.released) continue;
      counts.set(item.dex, (counts.get(item.dex) ?? 0) + 1);
    }
    return counts;
  }, [items, includeUnreleased]);

  const { filtered, shouldGroupBase } = useMemo(() => {
    const q = normalize(query.trim());
    const numQuery = q.replace(/^#0*/, '');
    const explicitFormSearch =
      /\b(mega|primal|shadow|sombroso|alola|galar|hisui|paldea|origin|origem|crowned|coroado|armored|armadura)\b/.test(
        q
      );
    const groupBase = formCategory === 'all' && !includeAltForms && !explicitFormSearch;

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

    const deduped = groupBase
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

    const sorted = deduped.sort((a, b) => {
      if (sortBy === 'dex') return (a.dex ?? 9999) - (b.dex ?? 9999) || b.maxCp - a.maxCp;
      if (sortBy === 'atk') return b.atk - a.atk || b.maxCp - a.maxCp;
      return b.maxCp - a.maxCp || (a.dex ?? 9999) - (b.dex ?? 9999);
    });
    return { filtered: sorted, shouldGroupBase: groupBase };
  }, [items, query, selectedType, selectedGen, formCategory, sortBy, includeUnreleased, includeAltForms]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const activeExtraCount = (selectedGen !== 'all' ? 1 : 0) + (selectedType ? 1 : 0);

  const goToPage = (nextPage: number, scrollTop: boolean) => {
    setPage(Math.max(1, Math.min(totalPages, nextPage)));
    if (scrollTop && containerRef.current) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      containerRef.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const renderPagination = (scrollOnChange: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-slate-900/[0.07] dark:border-white/[0.08] bg-white/45 dark:bg-white/[0.02] px-3 py-2">
      <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
        {t.dex.pageRange(pageStart + 1, pageStart + pageItems.length, filtered.length, safePage, totalPages)}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => goToPage(safePage - 1, scrollOnChange)}
          disabled={safePage <= 1}
          aria-label={t.dex.prevPage}
          className="glass-control inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/90 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => goToPage(safePage + 1, scrollOnChange)}
          disabled={safePage >= totalPages}
          aria-label={t.dex.nextPage}
          className="glass-control inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/90 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <section ref={containerRef} className="glass-panel p-4 sm:p-7 space-y-5">
      {/* Top Search + Form Category + Sort */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            aria-label={t.dex.searchLabel}
            placeholder={t.dex.searchPlaceholder}
            className="glass-control w-full py-2 pl-9 pr-8 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(1);
              }}
              aria-label={t.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={t.dex.filterByCategory}
            className="flex flex-wrap items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1"
          >
            {(
              [
                ['all', t.dex.catAll],
                ['standard', t.dex.catStandard],
                ['mega', t.dex.catMega],
                ['shadow', t.dex.catShadow],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={formCategory === id}
                onClick={() => {
                  setFormCategory(id);
                  setPage(1);
                }}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-all ${
                  formCategory === id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label={t.teamSortLabel}
            className="flex items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1"
          >
            {(
              [
                ['cp', t.dex.sortMaxCp],
                ['dex', t.dex.sortDexNum],
                ['atk', t.dex.sortAtk],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={sortBy === id}
                onClick={() => {
                  setSortBy(id);
                  setPage(1);
                }}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-semibold transition-all ${
                  sortBy === id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Checkboxes + Collapsible "More Filters" (Generations & Types with Icons) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className={`glass-control inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              filtersOpen || activeExtraCount > 0
                ? 'border-sky-500/45 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal size={14} />
            <span>{t.dex.moreFilters}</span>
            {activeExtraCount > 0 && (
              <span className="rounded-full bg-sky-700 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white">
                {activeExtraCount}
              </span>
            )}
            <ChevronDown size={14} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>

          {!filtersOpen && selectedGen !== 'all' && (
            <button
              type="button"
              onClick={() => {
                setSelectedGen('all');
                setPage(1);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-slate-900"
            >
              <span>{t.dex.generations[selectedGen]}</span>
              <X size={12} />
            </button>
          )}
          {!filtersOpen && selectedType && (
            <button
              type="button"
              onClick={() => {
                setSelectedType('');
                setPage(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white"
            >
              <TypeIcon type={selectedType} size={14} locale={locale} />
              <span>{TYPE_NAMES[locale][selectedType]}</span>
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAltForms}
              onChange={(e) => {
                setIncludeAltForms(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>{t.dex.includeAltForms}</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeUnreleased}
              onChange={(e) => {
                setIncludeUnreleased(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>{t.dex.includeUnreleased}</span>
          </label>
        </div>
      </div>

      {filtersOpen && (
        <DexFiltersTray
          locale={locale}
          selectedGen={selectedGen}
          selectedType={selectedType}
          onSelectGen={(gen) => {
            setSelectedGen(gen);
            setPage(1);
          }}
          onSelectType={(tp) => {
            setSelectedType(tp);
            setPage(1);
          }}
        />
      )}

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
              setPage(1);
            }}
            className="glass-control px-4 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {t.clearFilters}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {renderPagination(false)}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((p) => {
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
                      {shouldGroupBase && p.dex && (formCountsByDex.get(p.dex) ?? 1) > 1 && (
                        <span className="rounded-full bg-[#EAF2F0] dark:bg-[#17262A] px-2 py-0.5 font-sans text-[10px] font-bold text-[#0A5C50] dark:text-[#2DD4BF]">
                          +{(formCountsByDex.get(p.dex) ?? 1) - 1} {locale === 'pt' ? 'formas' : 'forms'}
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              );
            })}
          </div>

          {renderPagination(true)}
        </div>
      )}
    </section>
  );
};
