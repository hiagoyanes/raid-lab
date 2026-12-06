// Searchable Pokémon dropdown with type filters, used for both the attacker and the boss.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import type { Pokemon, PokemonType } from '@raid-lab/engine/types';
import { ALL_TYPES, POKEMON_LIST } from '@raid-lab/engine';
import { localizePokemonName, TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { PokemonIcon } from '@raid-lab/ui';
import { TypeIcon, TypeInlineList } from '@raid-lab/ui';
import { openQuickDex } from '../quickDexBus';

interface PokemonPickerProps {
  selected: Pokemon;
  onSelect: (pokemon: Pokemon) => void;
  locale: Locale;
  isShadowActive?: boolean;
  placeholder?: string;
  ariaLabel: string;
  variant?: 'compact' | 'hero';
  heroButtonLabel?: string;
}

export const PokemonPicker: React.FC<PokemonPickerProps> = ({
  selected,
  onSelect,
  locale,
  isShadowActive = false,
  placeholder,
  ariaLabel,
  variant = 'compact',
  heroButtonLabel,
}) => {
  const t = TRANSLATIONS[locale];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<PokemonType | ''>('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.clearTimeout(timer);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = POKEMON_LIST.filter((p) => {
      if (typeFilter && !p.types.includes(typeFilter)) return false;
      if (!q) return true;
      const localized = localizePokemonName(p.name, locale).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        localized.includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.types.some((type) => type.toLowerCase().includes(q) || TYPE_NAMES.pt[type].toLowerCase().includes(q))
      );
    });
    return list.slice(0, 90);
  }, [query, typeFilter, locale]);

  const selectedDisplayName = localizePokemonName(selected.name, locale);

  return (
    <div ref={containerRef} className="relative">
      {variant === 'hero' ? (
        <div className="flex flex-col items-center text-center pt-1 pb-1">
          <button
            type="button"
            onClick={() => openQuickDex(selected.id)}
            aria-label={t.dexDetail.quickDexOpen(selectedDisplayName)}
            title={t.dexDetail.quickDexOpen(selectedDisplayName)}
            className="group relative flex items-center justify-center rounded-full p-2 transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
          >
            <PokemonIcon
              pokemonId={selected.id}
              name={selectedDisplayName}
              primaryType={selected.types[0]}
              size={124}
              isShadow={isShadowActive}
            />
          </button>

          <div className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {selectedDisplayName}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
            <TypeInlineList types={selected.types} iconSize={16} locale={locale} />
            <span className="font-mono text-[11px] tabular-nums text-[#435E61] dark:text-[#96B1B4]">
              · {t.atkShort} {selected.atk} · {t.defShort} {selected.def}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="glass-control group mt-4 flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <Search size={15} className="shrink-0 text-slate-400" />
              <span className="sr-only">{ariaLabel}: </span>
              <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {heroButtonLabel || selectedDisplayName}
              </span>
            </span>
            <ChevronDown
              size={16}
              className={`shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 dark:group-hover:text-slate-200 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="glass-control group flex w-full items-center gap-4 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <PokemonIcon
            pokemonId={selected.id}
            name={selectedDisplayName}
            primaryType={selected.types[0]}
            size={54}
            isShadow={isShadowActive}
          />

          <div className="min-w-0 flex-1">
            <span className="sr-only">{ariaLabel}: </span>
            <div className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {selectedDisplayName}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <TypeInlineList types={selected.types} iconSize={16} locale={locale} />
              <span className="font-mono text-[11px] tabular-nums text-[#435E61] dark:text-[#96B1B4]">
                · {t.atkShort} {selected.atk}
              </span>
              {!selected.released && (
                <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">· {t.unreleased}</span>
              )}
            </div>
          </div>

          <ChevronDown
            size={18}
            className={`shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 dark:group-hover:text-slate-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {open && (
        <div
          className="glass-bar glass-menu absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-[20px] p-3 text-left"
          role="dialog"
          aria-label={ariaLabel}
        >
          {/* Search Input */}
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full rounded-[16px] border border-slate-900/10 dark:border-white/12 bg-white/80 dark:bg-slate-950/60 py-2.5 pl-10 pr-9 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={t.clearSearch}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Interactive Type Filter Bar */}
          <div className="apple-scroll mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('')}
              className={`shrink-0 rounded-[12px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                typeFilter === ''
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              {t.all}
            </button>
            {ALL_TYPES.map((type) => {
              const active = typeFilter === type;
              const typeLabel = TYPE_NAMES[locale][type];
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(active ? '' : type)}
                  title={typeLabel}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-[12px] px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  <TypeIcon type={type} size={15} locale={locale} />
                  <span className="hidden sm:inline">{typeLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Pokemon List */}
          <div className="apple-scroll mt-1.5 max-h-72 overflow-y-auto divide-y divide-slate-900/[0.05] dark:divide-white/[0.06]">
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{t.noPokemonFound}</div>
            ) : (
              filtered.map((p) => {
                const isSelected = p.id === selected.id;
                const displayName = localizePokemonName(p.name, locale);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelect(p);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-sky-500/12 dark:bg-sky-400/15'
                        : 'hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <PokemonIcon
                      pokemonId={p.id}
                      name={displayName}
                      primaryType={p.types[0]}
                      size={38}
                      showBadges={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{displayName}</div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <TypeInlineList types={p.types} iconSize={14} locale={locale} />
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {t.atkShort} {p.atk}
                    </div>
                    {isSelected && <Check size={16} className="shrink-0 text-sky-600 dark:text-sky-400" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
