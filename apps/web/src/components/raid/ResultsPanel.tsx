// Simulator tab results: DPS, TDO, time to win, trainers needed and the damage breakdown.
import React from 'react';
import { BookmarkPlus, CheckCircle2, Users } from 'lucide-react';
import type { BattleConfig, CalculationResult } from '@raid-lab/engine/types';
import {
  formatLocalizedEffectiveness,
  localizeMoveName,
  localizePokemonName,
  TRANSLATIONS,
  type Locale,
} from '@raid-lab/i18n';
import { EnergyBarIndicator, FieldLabel, TypeIcon } from '@raid-lab/ui';
import { ClickablePokemonAvatar } from '../ClickablePokemonAvatar';
import { RaidClockBar } from './RaidClockBar';
import { useMonteCarloWorker } from './useMonteCarloWorker';
import { MonteCarloSummaryCard } from './MonteCarloSummaryCard';
import { AssumptionsDrawer } from './AssumptionsDrawer';
import { BattleProtocolCard } from './BattleProtocolCard';

interface ResultsPanelProps {
  result: CalculationResult;
  config: BattleConfig;
  locale: Locale;
  onPinComparison: () => void;
  justPinned: boolean;
}

export const ResultsPanel: React.FC<ResultsPanelProps> = ({ result, config, locale, onPinComparison, justPinned }) => {
  const t = TRANSLATIONS[locale];
  const { result: mcResult, isUpdating: mcUpdating } = useMonteCarloWorker(config, result.recommended, 200);
  const fastEffInfo = formatLocalizedEffectiveness(result.fastEff, locale);
  const chargedEffInfo = formatLocalizedEffectiveness(result.chargedEff, locale);

  const teamTotalTime = result.teamTime;

  const attackerName = localizePokemonName(result.attacker.name, locale);
  const defenderName = localizePokemonName(result.defender.name, locale);

  const effColor = (tone: 'super' | 'neutral' | 'resist') => {
    if (tone === 'super') return 'text-emerald-600 dark:text-emerald-400';
    if (tone === 'resist') return 'text-rose-600 dark:text-rose-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  const hasWeaknesses = result.doubleWeakTypes.length > 0 || result.weakTypes.length > 0;

  return (
    <section className="glass-panel relative z-0 p-6 sm:p-7" aria-live="polite">
      {/* Matchup Duel Header with Large HD Pokémon Showcase */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="go-tray flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl p-1.5">
            <ClickablePokemonAvatar
              pokemonId={result.attacker.id}
              name={attackerName}
              primaryType={result.attacker.types[0]}
              size={64}
              locale={locale}
              isShadow={config.atkShadow}
            />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg sm:text-xl font-extrabold tracking-tight text-[#1A3538] dark:text-[#E8F3F4]">
              {attackerName} <span className="font-normal text-[#435E61] dark:text-[#96B1B4]">vs</span> {defenderName}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <div
                className={`inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm ${
                  result.canSolo ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {result.canSolo ? (
                  <>
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>{t.soloYes}</span>
                  </>
                ) : (
                  <>
                    <Users size={16} className="shrink-0" />
                    <span>{t.needsTrainers(result.recommended)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="go-tray hidden sm:flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl p-1.5">
            <ClickablePokemonAvatar
              pokemonId={result.defender.id}
              name={defenderName}
              primaryType={result.defender.types[0]}
              size={64}
              locale={locale}
              isShadow={config.bossShadow}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPinComparison}
            className="glass-control inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <BookmarkPlus size={15} className="text-sky-600 dark:text-sky-400" />
            <span>{justPinned ? t.pinnedToCompare : t.pinToCompare}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Hero KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-900/[0.07] dark:divide-white/[0.08] py-6 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
        <div className="pb-4 lg:pb-0 lg:pr-6">
          <FieldLabel label={t.raidV2.edpsLabel} info={t.raidV2.edpsInfo} />
          <div className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-[#0E7C6B] dark:text-[#2DD4BF]">
            {result.edps.toFixed(1)}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            DPS {result.dps.toFixed(1)} · {result.cycleDmg.toFixed(0)} {t.dmgShort} / {result.cycleTime.toFixed(2)}s
          </div>
        </div>

        <div className="pb-4 pl-4 lg:pb-0 lg:px-6">
          <FieldLabel label={t.tdoLabel} info={t.info.tdo} />
          <div className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {result.tdo.toFixed(0)}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {t.survives(result.ttf.toFixed(1))}
          </div>
        </div>

        <div className="pt-4 lg:pt-0 lg:px-6">
          <FieldLabel label={t.timeToWin} info={t.info.timeToWin} />
          <div className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {result.timeToWin.toFixed(1)}s
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {t.withRelobby(result.totalTimeWithRelobby.toFixed(1))}
          </div>
        </div>

        <div className="pt-4 pl-4 lg:pt-0 lg:pl-6">
          <FieldLabel label={t.recommendedTrainers} info={t.info.trainers} />
          <div className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {result.recommended}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {t.inGroupOf(teamTotalTime.toFixed(0), result.teamSize)}
          </div>
        </div>
      </div>

      {/* 300s Raid Clock Bar + Monte Carlo Summary + Boss Weaknesses Row */}
      <div className="py-5 border-b border-slate-900/[0.07] dark:border-white/[0.08] space-y-4">
        <RaidClockBar result={result} locale={locale} />
        <MonteCarloSummaryCard mc={mcResult} isUpdating={mcUpdating} locale={locale} />
        <AssumptionsDrawer config={config} mc={mcResult} locale={locale} />

        {hasWeaknesses && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">{t.weaknessesLabel}:</span>
            {result.doubleWeakTypes.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">2.56×</span>
                {result.doubleWeakTypes.map((type) => (
                  <TypeIcon key={type} type={type} size={18} locale={locale} />
                ))}
              </span>
            )}
            {result.weakTypes.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">1.6×</span>
                {result.weakTypes.map((type) => (
                  <TypeIcon key={type} type={type} size={18} locale={locale} />
                ))}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Detailed Metrics 2-Column Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
        <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
          <MetricRow label={t.ttfLabel} value={`${result.ttf.toFixed(1)}s`} />
          <MetricRow label={t.dmgPerCycleLabel} value={`${result.cycleDmg.toFixed(0)}`} />
          <MetricRow
            label={t.cycleTimeLabel}
            value={`${result.cycleTime.toFixed(2)}s (${t.cycleFormula(result.fastsNeeded)})`}
          />
          <MetricRow label={t.bossHpLabel} value={result.bossHp.toLocaleString(t.numberLocale)} />
        </div>

        <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07] border-t md:border-t-0 border-slate-900/[0.06] dark:border-white/[0.07]">
          <MetricRow label={t.faintsSoloLabel} value={`${result.faintsSolo}`} />
          <MetricRow label={t.faintsTeamLabel(result.teamSize)} value={`${result.faintsTeam}`} />
          <MetricRow label={t.totalRelobbyLabel} value={`${result.totalTimeWithRelobby.toFixed(1)}s`} />
          <MetricRow label={t.bossDpsLabel} value={`${result.bossDps.toFixed(1)}`} />
          <MetricRow label={t.energyFromDamageLabel} value={`${result.energyFromDamagePerSec.toFixed(2)}/s`} />
          {result.dodgeTimeFraction > 0 && (
            <MetricRow label={t.dodgeTimeLabel} value={`${(result.dodgeTimeFraction * 100).toFixed(1)}%`} />
          )}
        </div>
      </div>

      {/* Move Damage & Multipliers Breakdown */}
      <div className="pt-5 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <TypeIcon type={result.fastMove.type} size={24} locale={locale} />
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.fastAttack} ·{' '}
                <span className={`font-semibold ${effColor(fastEffInfo.tone)}`}>{fastEffInfo.label}</span>
                {result.fastSTAB > 1 && ' · STAB'}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {localizeMoveName(result.fastMove.id, result.fastMove.name, locale)}{' '}
                <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  ({result.fastDmg} {t.dmgShort})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <TypeIcon type={result.chargedMove.type} size={24} locale={locale} />
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.chargedAttack} ·{' '}
                <span className={`font-semibold ${effColor(chargedEffInfo.tone)}`}>{chargedEffInfo.label}</span>
                {result.chargedSTAB > 1 && ' · STAB'}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>{localizeMoveName(result.chargedMove.id, result.chargedMove.name, locale)}</span>
                <EnergyBarIndicator energy={result.chargedMove.energy} size="sm" />
                <span className="font-mono tabular-nums text-[#0E7C6B] dark:text-[#2DD4BF]">
                  ({result.chargedDmg.toFixed(0)} {t.dmgShort})
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>
            {t.weatherShort}: {t.weatherNames[config.weather]}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.friendshipShort}: {config.friendship}×
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.megaShort}: {result.fastMega}× / {result.chargedMega}×
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.partyShort}: {result.effectivePartyMult.toFixed(2)}×
          </span>
          {config.adventureEffect !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {t.adventureShort}: {config.adventureEffect === 'blade' ? t.adventureBlade : t.adventureBash}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {t.dodgeShort}: {config.dodgeBoss < 1 ? t.yesDodge : t.no}
          </span>
        </div>

        {config.raidTier === '7' && <BattleProtocolCard mode="superMega" locale={locale} />}
        {config.bossShadow && <BattleProtocolCard mode="shadow" locale={locale} />}
      </div>
    </section>
  );
};

const MetricRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
    <span className="text-slate-600 dark:text-slate-400">{label}</span>
    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{value}</span>
  </div>
);
