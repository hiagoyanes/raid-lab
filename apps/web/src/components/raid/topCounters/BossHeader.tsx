// Top Counters header: the boss, its moves, HP and type weaknesses.
import React from 'react';
import type { BattleConfig, Move, Pokemon, PokemonType } from '@raid-lab/engine/types';
import { getBossMovesets, getDefensiveWeaknesses, getRaidBossHp } from '@raid-lab/engine';
import {
  getRaidTierLabel,
  localizeMoveName,
  localizePokemonName,
  TRANSLATIONS,
  TYPE_NAMES,
  type Locale,
} from '@raid-lab/i18n';
import { ClickablePokemonAvatar } from '../../ClickablePokemonAvatar';
import { TypeIcon, TypeInlineList } from '@raid-lab/ui';
import { ShadowAuraIcon } from '@raid-lab/ui';
import { PokemonPicker } from '../PokemonPicker';
import { InfoTip } from '@raid-lab/ui';

interface TopCountersBossHeaderProps {
  defender: Pokemon;
  defTypes: PokemonType[];
  defFast: Move;
  defCharged: Move;
  config: BattleConfig;
  locale: Locale;
  onSelectDefender: (pokemon: Pokemon) => void;
  onChange?: (patch: Partial<BattleConfig>) => void;
}

/** Boss card on top of the Top Counters tab: who, tier, moves, weaknesses, and a boss switcher. */
export const TopCountersBossHeader: React.FC<TopCountersBossHeaderProps> = ({
  defender,
  defTypes,
  defFast,
  defCharged,
  config,
  locale,
  onSelectDefender,
  onChange,
}) => {
  const t = TRANSLATIONS[locale];
  const defenderName = localizePokemonName(defender.name, locale);
  const tierInfo = getRaidTierLabel(config.raidTier, locale);
  const bossHp = getRaidBossHp(config.raidTier, config.customHp);
  const bossMovesetCount = getBossMovesets(defender).length;
  const { doubleWeakTypes, weakTypes } = getDefensiveWeaknesses(defTypes);

  return (
    <section className="glass-panel relative z-30 has-[[aria-expanded=true]]:z-40 p-6 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Selected Raid Boss */}
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <div className="shrink-0">
            <ClickablePokemonAvatar
              pokemonId={defender.id}
              name={defenderName}
              primaryType={defTypes[0]}
              size={84}
              locale={locale}
              isShadow={config.bossShadow}
              variant="artwork"
              dex={defender.dex}
            />
          </div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <span className="truncate">{t.topCountersTitle(defenderName)}</span>
              <InfoTip text={t.info.topCounters} label={t.navTopCounters} />
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <TypeInlineList types={defTypes} iconSize={15} locale={locale} />
              <span>·</span>
              <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {tierInfo.short} ({bossHp.toLocaleString(t.numberLocale)} {t.hp})
              </span>
              {config.bossShadow && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-purple-400">
                    <ShadowAuraIcon size={13} />
                    {t.shadowRaidActive}
                  </span>
                  {config.raidTier !== '1' && onChange && (
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(config.bossShadowSubdued)}
                        onClick={() => onChange({ bossShadowSubdued: !config.bossShadowSubdued })}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          config.bossShadowSubdued
                            ? 'border-emerald-500/45 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-900/12 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        {config.bossShadowSubdued ? t.purifiedGemsActive : t.purifiedGemsBtn}
                      </button>
                      <InfoTip text={t.purifiedGemsInfo} label={t.purifiedGemsBtn} />
                    </span>
                  )}
                </>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <TypeIcon type={defFast.type} size={13} locale={locale} />
                {localizeMoveName(defFast.id, defFast.name, locale)}
              </span>
              <span>/</span>
              <span className="inline-flex items-center gap-1">
                <TypeIcon type={defCharged.type} size={13} locale={locale} />
                {localizeMoveName(defCharged.id, defCharged.name, locale)}
              </span>
              {bossMovesetCount > 1 && (
                <>
                  <span>·</span>
                  <span className="font-medium text-sky-700 dark:text-sky-300">
                    {t.raidV2.topCountersAvgMovesets(bossMovesetCount)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Boss Switcher */}
        <div className="w-full lg:w-[320px] shrink-0">
          <PokemonPicker
            selected={defender}
            onSelect={onSelectDefender}
            locale={locale}
            isShadowActive={config.bossShadow}
            placeholder={t.searchDefender}
            ariaLabel={t.defenderTitle}
          />
        </div>
      </div>

      {/* Weaknesses Strip */}
      {(doubleWeakTypes.length > 0 || weakTypes.length > 0) && (
        <div className="mt-5 pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <span className="font-semibold text-slate-600 dark:text-slate-300">{t.weaknessesLabel}:</span>
          {doubleWeakTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">2.56×</span>
              {doubleWeakTypes.map((type) => (
                <span
                  key={type}
                  className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-100"
                >
                  <TypeIcon type={type} size={15} locale={locale} />
                  <span>{TYPE_NAMES[locale][type]}</span>
                </span>
              ))}
            </div>
          )}
          {weakTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">1.6×</span>
              {weakTypes.map((type) => (
                <span
                  key={type}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200"
                >
                  <TypeIcon type={type} size={15} locale={locale} />
                  <span>{TYPE_NAMES[locale][type]}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
