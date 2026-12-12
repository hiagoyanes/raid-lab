// One row of the Top Counters table: Pokémon, best moveset, DPS, ER, TDO, time to win and actions.
import React from 'react';
import { ArrowRight, BookmarkCheck, BookmarkPlus } from 'lucide-react';
import type { Move, Pokemon, TopCounterEntry, TopCounterSort } from '@raid-lab/engine/types';
import { calculatePowerUpCost, isEliteMove } from '@raid-lab/engine';
import { localizeMoveName, localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { ClickablePokemonAvatar } from '../../ClickablePokemonAvatar';
import { EnergyBarIndicator, LegacyBadge, TypeIcon, TypeInlineList } from '@raid-lab/ui';

interface TopCounterRowProps {
  level: number;
  owned: boolean;
  entry: TopCounterEntry;
  rank: number;
  sortBy: TopCounterSort;
  /** Score of the #1 entry for the active sort, for the "% of best" hint. */
  bestScore: number;
  isCurrentAttacker: boolean;
  isSaved: boolean;
  locale: Locale;
  onSave: () => void;
  onUse: () => void;
}

/** Super-effective tag next to a move; nothing for neutral or resisted. */
function EffectivenessTag({ eff }: { eff: number }) {
  if (eff >= 2.5) {
    return <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">2.56×</span>;
  }
  if (eff >= 1.5) {
    return (
      <span className="font-mono text-[10px] font-semibold text-emerald-600/90 dark:text-emerald-400/90">1.6×</span>
    );
  }
  return null;
}

/** One move of the moveset column: type icon, name, Elite/STAB badges, effectiveness. */
function CounterMoveLine({
  pokemon,
  move,
  stab,
  eff,
  nameClassName,
  locale,
  isCharged = false,
}: {
  pokemon: Pokemon;
  move: Move;
  stab: number;
  eff: number;
  nameClassName: string;
  locale: Locale;
  isCharged?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <TypeIcon type={move.type} size={15} locale={locale} />
      <span className={nameClassName}>{localizeMoveName(move.id, move.name, locale)}</span>
      {isCharged && <EnergyBarIndicator energy={move.energy} size="sm" />}
      {isEliteMove(pokemon, move.id) && <LegacyBadge locale={locale} />}
      {stab > 1 && <span className="text-[10px] font-bold text-[#0369A1] dark:text-[#38BDF8]">STAB</span>}
      <EffectivenessTag eff={eff} />
    </div>
  );
}

/** A numeric column (DPS, ER, TDO); highlighted with "% of best" and proportional bar when it is the active sort. */
function MetricCell({
  value,
  active,
  pctOfBest,
  activeClassName,
  idleClassName,
}: {
  value: string;
  active: boolean;
  pctOfBest: number;
  activeClassName: string;
  idleClassName: string;
}) {
  const clampedPct = Math.max(0, Math.min(100, pctOfBest));
  return (
    <td className="py-3.5 px-3 text-right">
      <div className={`font-mono tabular-nums ${active ? activeClassName : idleClassName}`}>{value}</div>
      {active && (
        <div className="mt-1 flex flex-col items-end gap-0.5">
          <div className="h-1 w-14 overflow-hidden rounded-full bg-[#CFE0DD] dark:bg-[#23383D]">
            <div
              className="h-full rounded-full bg-[#0E7C6B] dark:bg-[#2DD4BF]"
              style={{ width: `${clampedPct.toFixed(0)}%` }}
            />
          </div>
          <span className="font-mono text-[10px] tabular-nums text-[#435E61] dark:text-[#96B1B4]">
            {pctOfBest.toFixed(0)}%
          </span>
        </div>
      )}
    </td>
  );
}

/** One ranked counter in the Top Counters table. */
export const TopCounterRow: React.FC<TopCounterRowProps> = ({
  entry,
  level,
  owned,
  rank,
  sortBy,
  bestScore,
  isCurrentAttacker,
  isSaved,
  locale,
  onSave,
  onUse,
}) => {
  const t = TRANSLATIONS[locale];
  const idx = rank - 1;
  const cost = calculatePowerUpCost(20, level, entry.isShadow ? 'shadow' : 'normal');
  const pName = localizePokemonName(entry.pokemon.name, locale);
  const metricVal =
    sortBy === 'edps' ? entry.edps : sortBy === 'dps' ? entry.dps : sortBy === 'tdo' ? entry.tdo : entry.er;
  const pctOfBest = (metricVal / bestScore) * 100;
  const activeMetric = 'font-bold text-[#0E7C6B] dark:text-[#2DD4BF]';

  return (
    <tr
      className={`transition-colors ${
        isCurrentAttacker ? 'bg-sky-500/10 dark:bg-sky-400/12' : 'hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]'
      }`}
    >
      {/* Rank */}
      <td className="py-3.5 pr-2 font-mono text-xs font-bold tabular-nums">
        <span
          className={
            idx === 0
              ? 'text-amber-500 dark:text-amber-400'
              : idx <= 2
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-[#435E61] dark:text-[#96B1B4]'
          }
        >
          {idx + 1}
        </span>
      </td>

      {/* Counter Pokemon */}
      <td className="py-3.5 px-3">
        <div className="flex items-center gap-3 min-w-0">
          <ClickablePokemonAvatar
            pokemonId={entry.pokemon.id}
            name={pName}
            primaryType={entry.pokemon.types[0]}
            size={44}
            locale={locale}
            isShadow={entry.isShadow}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-900 dark:text-white truncate">{pName}</span>
              {!entry.pokemon.released && (
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">({t.unreleased})</span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              {owned && <strong>✓ {t.field.mine}</strong>}
              <TypeInlineList types={entry.pokemon.types} iconSize={14} locale={locale} showText={false} />
              <span className="font-mono tabular-nums">
                {t.cp} {entry.attackerCp.toLocaleString(t.numberLocale)}
              </span>
            </div>
          </div>
        </div>
      </td>

      {/* Optimal Moveset */}
      <td className="py-3.5 px-3">
        <div className="flex flex-col gap-1 text-xs">
          <CounterMoveLine
            pokemon={entry.pokemon}
            move={entry.fastMove}
            stab={entry.fastSTAB}
            eff={entry.fastEff}
            nameClassName="font-medium text-slate-800 dark:text-slate-100"
            locale={locale}
          />
          <CounterMoveLine
            pokemon={entry.pokemon}
            move={entry.chargedMove}
            stab={entry.chargedSTAB}
            eff={entry.chargedEff}
            nameClassName="font-semibold text-slate-900 dark:text-white"
            locale={locale}
            isCharged
          />
          <div className="go-tray rounded-full px-2 py-1 text-xs tabular-nums flex items-center gap-1">
            {20}→{level}
            {[cost.stardust, cost.candy, cost.xlCandy].map((v, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                <img
                  width={16}
                  height={16}
                  alt={[t.roi.dustCost, t.roi.candyCost, t.roi.xlCandyCost][i]}
                  src={'/assets/go/icons/' + ['stardust.webp', 'candy.webp', 'candy-xl.svg'][i]}
                />
                {v.toLocaleString(t.numberLocale)}
              </span>
            ))}
          </div>
          {entry.partyPowerShifted && (
            <span
              title={t.raidV2.partyPowerShiftTooltip}
              className="mt-0.5 inline-flex w-fit items-center rounded-full border border-sky-500/30 bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300"
            >
              {t.raidV2.partyPowerShiftBadge}
            </span>
          )}
        </div>
      </td>

      <MetricCell
        value={entry.edps.toFixed(1)}
        active={sortBy === 'edps'}
        pctOfBest={pctOfBest}
        activeClassName={activeMetric}
        idleClassName="font-bold text-slate-900 dark:text-white"
      />
      <MetricCell
        value={entry.dps.toFixed(1)}
        active={sortBy === 'dps' || sortBy === 'er'}
        pctOfBest={pctOfBest}
        activeClassName={activeMetric}
        idleClassName="font-bold text-slate-700 dark:text-slate-300"
      />
      <MetricCell
        value={entry.tdo.toFixed(0)}
        active={sortBy === 'tdo'}
        pctOfBest={pctOfBest}
        activeClassName={activeMetric}
        idleClassName="text-slate-700 dark:text-slate-300"
      />

      {/* TTW & Trainers */}
      <td className="py-3.5 px-3 text-right">
        <div className="font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
          {entry.totalTimeWithRelobby.toFixed(0)}s
        </div>
        <div className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
          {entry.canSolo ? 'Solo' : `${entry.recommended}+ tr.`}
        </div>
      </td>

      {/* Actions */}
      <td className="py-3.5 pl-3 text-right">
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSave}
            title={isSaved ? t.addedToTeamTooltip : t.addToTeamTooltip}
            aria-label={isSaved ? t.addedToTeamTooltip : t.addToTeamTooltip}
            className={`glass-control inline-flex h-8 w-8 items-center justify-center transition-colors ${
              isSaved
                ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/40'
                : 'text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400'
            }`}
          >
            {isSaved ? <BookmarkCheck size={14} /> : <BookmarkPlus size={14} />}
          </button>
          <button
            type="button"
            onClick={onUse}
            className="glass-control inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-500/40"
          >
            <span>{t.useAsAttacker}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
};
