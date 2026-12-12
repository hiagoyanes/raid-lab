// Top Counters tab: ranks every Pokémon against the boss in a Web Worker with saved filters and search.
import React, { useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import type {
  BattleConfig,
  Move,
  Pokemon,
  PokemonType,
  SavedTeamPokemon,
  TopCounterEntry,
  TopCounterFilters,
  TopCounterSort,
} from '@raid-lab/engine/types';
import { topCountersInputKey } from '@raid-lab/engine';
import { FieldFilters } from './FieldFilters';
import { AssumptionsDrawer } from './AssumptionsDrawer';
import { DEFAULT_TOP_COUNTERS_PREFS, loadTopCountersPrefs, saveTopCountersPrefs } from '../../state/topCountersPrefs';
import { searchTopCounters } from './topCounters/counterSearch';
import { useTopCountersWorker } from './topCounters/useTopCountersWorker';
import { localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { MegaHelixIcon, ShadowAuraIcon } from '@raid-lab/ui';
import { TopCountersBossHeader } from './topCounters/BossHeader';
import { TopCounterRow } from './topCounters/CounterRow';
import { InfoTip } from '@raid-lab/ui';

interface TopCountersPanelProps {
  team: SavedTeamPokemon[];
  onChange: (patch: Partial<BattleConfig>) => void;
  defender: Pokemon;
  defFast: Move;
  defCharged: Move;
  config: BattleConfig;
  locale: Locale;
  onSelectDefender: (pokemon: Pokemon) => void;
  onUseCounter: (entry: TopCounterEntry, counterLevel: number) => void;
  onSaveCounterToTeam: (entry: TopCounterEntry, counterLevel: number) => void;
}

type FilterKey = 'includeMega' | 'oneMega' | 'includeElite' | 'includeShadow' | 'includeUnreleased';

const TOGGLE_TONES = {
  sky: 'border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  emerald: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  purple: 'border-purple-500/40 bg-purple-500/12 text-purple-700 dark:text-purple-300',
  amber: 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300',
} as const;

/** Pill button that turns one Top Counters filter on or off. */
function FilterToggle({
  active,
  onToggle,
  tone,
  label,
  icon,
  title,
  disabled,
}: {
  active: boolean;
  onToggle: () => void;
  tone: keyof typeof TOGGLE_TONES;
  label: string;
  icon?: React.ReactNode;
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-[14px] border px-3 py-1.5 text-xs font-semibold transition-all disabled:opacity-40 ${
        active
          ? TOGGLE_TONES[tone]
          : 'border-slate-900/10 dark:border-white/10 bg-white/40 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export const TopCountersPanel: React.FC<TopCountersPanelProps> = ({
  team,
  onChange,
  defender,
  defFast,
  defCharged,
  config,
  locale,
  onSelectDefender,
  onUseCounter,
  onSaveCounterToTeam,
}) => {
  const t = TRANSLATIONS[locale];
  const [initialPrefs] = useState(loadTopCountersPrefs);
  const [sortBy, setSortBy] = useState<TopCounterSort>(initialPrefs.sortBy);
  const [counterLevel, setCounterLevel] = useState<number>(initialPrefs.counterLevel);
  const [filters, setFilters] = useState<TopCounterFilters>(initialPrefs.filters);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const toggle = (key: FilterKey) => setFilters((f) => ({ ...f, [key]: !f[key] }));

  const defTypes: PokemonType[] = useMemo(() => {
    const arr: PokemonType[] = [config.defType1];
    if (config.defType2 && config.defType2 !== config.defType1) {
      arr.push(config.defType2);
    }
    return arr;
  }, [config.defType1, config.defType2]);

  useEffect(() => saveTopCountersPrefs({ filters, sortBy, counterLevel }), [filters, sortBy, counterLevel]);

  // Ranking every Pokémon is the slowest step in the app. Re-run it in a Web
  // Worker only when something it reads changes (not the simulator's attacker).
  const inputKey = topCountersInputKey(config);
  const [rankingInput, setRankingInput] = useState({ key: inputKey, config });
  if (rankingInput.key !== inputKey) setRankingInput({ key: inputKey, config });

  const {
    failed,
    entries: allCounters,
    sortBy: resolvedSort,
    isUpdating,
  } = useTopCountersWorker(rankingInput.config, filters, sortBy, counterLevel);

  const [owned, setOwned] = useState(false);
  const ownedIds = useMemo(
    () =>
      new Set(
        team.map((m) => (m.isShadow && !m.pokemonId.endsWith('_shadow') ? m.pokemonId + '_shadow' : m.pokemonId))
      ),
    [team]
  );
  const [budget, setBudget] = useState(false);
  const displayedCounters = useMemo(
    () =>
      searchTopCounters(
        allCounters.filter(
          (e) =>
            (!owned || ownedIds.has(e.pokemon.id)) &&
            (!budget ||
              (!e.isShadow &&
                !e.usesElite &&
                !/_mega|_primal|necrozma_d|kyurem_(black|white)|_crowned_|_fusion/.test(e.pokemon.id)))
        ),
        searchQuery,
        (name) => localizePokemonName(name, locale),
        30
      ),
    [allCounters, searchQuery, locale, budget, owned, ownedIds]
  );

  const bestScore = allCounters[0]
    ? resolvedSort === 'edps'
      ? allCounters[0].edps
      : resolvedSort === 'dps'
        ? allCounters[0].dps
        : resolvedSort === 'tdo'
          ? allCounters[0].tdo
          : allCounters[0].er
    : 1;

  const handleSave = (entry: TopCounterEntry) => {
    onSaveCounterToTeam(entry, counterLevel);
    const key = `${entry.pokemon.id}-${entry.fastMove.id}-${entry.chargedMove.id}`;
    setSavedIds((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setSavedIds((prev) => ({ ...prev, [key]: false }));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Boss Context Header Card (elevated z-30 for Boss picker dropdown) */}
      <TopCountersBossHeader
        defender={defender}
        defTypes={defTypes}
        defFast={defFast}
        defCharged={defCharged}
        config={config}
        locale={locale}
        onSelectDefender={onSelectDefender}
      />

      {/* Main Ranked Counters Glass Panel */}
      <section
        aria-busy={isUpdating}
        className={`glass-panel relative z-10 p-6 sm:p-7 transition-opacity ${isUpdating ? 'opacity-70' : ''}`}
      >
        <div className="flex flex-wrap gap-2">
          <button
            className={budget ? 'go-cta px-3' : 'glass-control px-3'}
            aria-pressed={budget}
            onClick={() => {
              setBudget(!budget);
              if (!budget) {
                setFilters({
                  ...DEFAULT_TOP_COUNTERS_PREFS.filters,
                  includeMega: false,
                  includeShadow: false,
                  includeElite: false,
                });
                setCounterLevel(50);
              } else setFilters(initialPrefs.filters);
            }}
          >
            {t.field.budget}
          </button>
          <button
            aria-pressed={owned}
            className={owned ? 'go-cta px-3' : 'glass-control px-3'}
            onClick={() => setOwned(!owned)}
          >
            {t.field.mine} · {ownedIds.size}
          </button>
        </div>
        {failed && (
          <div role="alert">
            {t.field.retry}
            <button className="glass-control" onClick={() => location.reload()}>
              ↻ {t.resetTooltip}
            </button>
          </div>
        )}
        <FieldFilters
          config={config}
          locale={locale}
          onChange={onChange}
          level={counterLevel}
          setLevel={setCounterLevel}
        >
          <div className="my-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Sort & Level Segmented Controls */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Sort Segmented */}
                <div className="flex items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1">
                  {(
                    [
                      { id: 'edps', label: t.raidV2.edpsLabel },
                      { id: 'dps', label: t.sortDps },
                      { id: 'er', label: t.sortEr },
                      { id: 'tdo', label: t.sortTdo },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                        sortBy === opt.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <InfoTip text={t.raidV2.edpsInfo} label={t.raidV2.edpsLabel} />
              </div>{' '}
              {/* Filter Toggles + Search */}
              <div className="flex flex-wrap items-center gap-2">
                <FilterToggle
                  active={filters.includeMega}
                  onToggle={() => toggle('includeMega')}
                  tone="sky"
                  icon={<MegaHelixIcon size={14} />}
                  label={t.filterMega}
                />
                <FilterToggle
                  active={filters.oneMega && filters.includeMega}
                  onToggle={() => toggle('oneMega')}
                  tone="sky"
                  label={t.filterOneMega}
                  title={t.filterOneMegaNote}
                  disabled={!filters.includeMega}
                />
                <FilterToggle
                  active={filters.includeElite}
                  onToggle={() => toggle('includeElite')}
                  tone="emerald"
                  label={t.filterElite}
                  title={t.filterEliteNote}
                />
                <FilterToggle
                  active={filters.includeShadow}
                  onToggle={() => toggle('includeShadow')}
                  tone="purple"
                  icon={<ShadowAuraIcon size={14} />}
                  label={t.filterShadow}
                />
                <FilterToggle
                  active={filters.includeUnreleased}
                  onToggle={() => toggle('includeUnreleased')}
                  tone="amber"
                  icon={<Sparkles size={13} />}
                  label={t.filterUnreleased}
                />

                {/* Inline Search */}
                <div className="relative flex-1 sm:flex-initial sm:w-52">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.filterSearchPlaceholder}
                    className="glass-control w-full py-1.5 pl-8 pr-7 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t.clearSearch}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </FieldFilters>
        <AssumptionsDrawer
          config={{ ...config, atkLevel: counterLevel, atkIV: 15, defIV: 15, staIV: 15 }}
          mc={null}
          locale={locale}
        />
        {isUpdating && <div className="h-12 my-2 bg-slate-400/20 motion-safe:animate-pulse rounded-xl" />}
        {/* Counters Table */}
        {displayedCounters.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {!isUpdating && (
              <>
                {t.topCountersEmpty}
                <button
                  className="go-cta px-4 block mx-auto"
                  onClick={() => {
                    setSearchQuery('');
                    setFilters(DEFAULT_TOP_COUNTERS_PREFS.filters);
                    setOwned(false);
                    setBudget(false);
                  }}
                >
                  {t.clearFilters}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-900/[0.07] dark:border-white/[0.08] text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-2 w-10">#</th>
                  <th className="py-3 px-3">{t.colCounter}</th>
                  <th className="py-3 px-3">{t.colBestMoveset}</th>
                  <th className="py-3 px-3 text-right">{t.raidV2.edpsLabel}</th>
                  <th className="py-3 px-3 text-right">DPS</th>
                  <th className="py-3 px-3 text-right">TDO</th>
                  <th className="py-3 px-3 text-right">TTW</th>
                  <th className="py-3 pl-3 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.06] text-sm">
                {displayedCounters.map(({ entry, rank }) => {
                  const key = `${entry.pokemon.id}-${entry.fastMove.id}-${entry.chargedMove.id}`;
                  return (
                    <TopCounterRow
                      key={entry.pokemon.id}
                      entry={entry}
                      level={counterLevel}
                      owned={ownedIds.has(entry.pokemon.id)}
                      rank={rank}
                      sortBy={resolvedSort}
                      bestScore={bestScore}
                      isCurrentAttacker={
                        entry.pokemon.id === config.attackerId &&
                        entry.fastMove.id === config.atkFastId &&
                        entry.chargedMove.id === config.atkChargedId
                      }
                      isSaved={Boolean(savedIds[key])}
                      locale={locale}
                      onSave={() => handleSave(entry)}
                      onUse={() => onUseCounter(entry, counterLevel)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
