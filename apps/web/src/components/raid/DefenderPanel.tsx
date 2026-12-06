// Simulator tab, right card: the raid boss, its types, moves and raid tier.
import React, { useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { BattleConfig, Move, Pokemon, PokemonType, RaidTier } from '@raid-lab/engine/types';
import { ALL_TYPES, getRaidBossHp } from '@raid-lab/engine';
import { getRaidTierLabel, TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { PokemonPicker } from './PokemonPicker';
import { MovePicker } from './MovePicker';
import { FieldLabel, GlassSelect, InfoTip, RaidEggIcon, ShadowAuraIcon, TypeIcon } from '@raid-lab/ui';

interface DefenderPanelProps {
  defender: Pokemon;
  defFast: Move;
  defCharged: Move;
  config: BattleConfig;
  locale: Locale;
  onSelectPokemon: (pokemon: Pokemon) => void;
  onChange: (patch: Partial<BattleConfig>) => void;
}

const RAID_TIER_IDS: RaidTier[] = ['1', '3', '4', '5', '6', '7', 'custom'];

export const DefenderPanel: React.FC<DefenderPanelProps> = ({
  defender,
  defFast,
  defCharged,
  config,
  locale,
  onSelectPokemon,
  onChange,
}) => {
  const t = TRANSLATIONS[locale];
  const [typeEditorOpen, setTypeEditorOpen] = useState(false);

  const bossHp = getRaidBossHp(config.raidTier, config.customHp);
  const activeTierMeta = getRaidTierLabel(config.raidTier, locale);

  const defaultType1 = defender.types[0] || 'Normal';
  const defaultType2 = defender.types[1] || '';
  const isTypeOverridden = config.defType1 !== defaultType1 || config.defType2 !== defaultType2;

  return (
    <section className="glass-panel relative z-10 has-[[aria-expanded=true]]:z-40 h-full p-6 flex flex-col gap-5">
      {/* Clean Section Header */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{t.defenderTitle}</h2>
        <div className="text-right">
          <div className="inline-flex items-center gap-1.5 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
            <RaidEggIcon tier={config.raidTier} size={18} />
            <span>
              {bossHp.toLocaleString(t.numberLocale)} {t.hp}
            </span>
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{activeTierMeta.name}</div>
        </div>
      </div>

      {/* Centered Large Raid Boss Showcase + Dropdown Picker below */}
      <div className="flex-1 flex flex-col justify-center gap-3">
        <PokemonPicker
          variant="hero"
          selected={defender}
          onSelect={onSelectPokemon}
          locale={locale}
          isShadowActive={config.bossShadow}
          placeholder={t.searchDefender}
          heroButtonLabel={t.changeBossButton}
          ariaLabel={t.defenderTitle}
        />

        {/* Compact Utility Row: Manual Type Override + Shadow Raid Boss Toggle */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => setTypeEditorOpen((prev) => !prev)}
            aria-expanded={typeEditorOpen}
            className={`inline-flex items-center gap-2 rounded-[14px] border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isTypeOverridden
                ? 'border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                : 'border-slate-900/9 dark:border-white/12 bg-white/55 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-white/85 dark:hover:bg-white/[0.08]'
            }`}
          >
            <SlidersHorizontal size={13} className="shrink-0" />
            <span>{isTypeOverridden ? t.overrideTypesActive : t.overrideTypesBtn}</span>
            <span className="inline-flex items-center gap-1">
              <TypeIcon type={config.defType1} size={14} locale={locale} />
              {config.defType2 && <TypeIcon type={config.defType2} size={14} locale={locale} />}
            </span>
            <ChevronDown
              size={13}
              className={`shrink-0 transition-transform duration-200 ${typeEditorOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={config.bossShadow}
            onClick={() =>
              onChange({
                bossShadow: !config.bossShadow,
                ...(config.bossShadow ? { bossShadowSubdued: false } : {}),
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-[14px] border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
              config.bossShadow
                ? 'border-purple-500/45 bg-purple-500/14 text-purple-700 dark:text-purple-300'
                : 'border-slate-900/9 dark:border-white/12 bg-white/55 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-white/85 dark:hover:bg-white/[0.08]'
            }`}
          >
            <ShadowAuraIcon size={14} />
            <span>{config.bossShadow ? t.shadowRaidActive : t.shadowRaidBtn}</span>
          </button>

          {config.bossShadow && config.raidTier !== '1' && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(config.bossShadowSubdued)}
                onClick={() => onChange({ bossShadowSubdued: !config.bossShadowSubdued })}
                className={`inline-flex items-center gap-1.5 rounded-[14px] border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  config.bossShadowSubdued
                    ? 'border-emerald-500/45 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-900/9 dark:border-white/12 bg-white/55 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-white/85 dark:hover:bg-white/[0.08]'
                }`}
              >
                <span>{config.bossShadowSubdued ? t.purifiedGemsActive : t.purifiedGemsBtn}</span>
              </button>
              <InfoTip text={t.purifiedGemsInfo} label={t.purifiedGemsBtn} />
            </div>
          )}

          {isTypeOverridden && (
            <button
              type="button"
              onClick={() => onChange({ defType1: defaultType1, defType2: defaultType2 })}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 px-1.5 transition-colors"
            >
              {t.resetTypesBtn}
            </button>
          )}
        </div>

        {/* Collapsible Defensive Type Selectors (GlassSelect per ui-conventions.md) */}
        {typeEditorOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="space-y-1">
              <FieldLabel label={t.type1} />
              <GlassSelect
                value={config.defType1}
                ariaLabel={t.type1}
                onChange={(defType1) => onChange({ defType1 })}
                options={ALL_TYPES.map((tp) => ({
                  value: tp,
                  label: TYPE_NAMES[locale][tp],
                  icon: <TypeIcon type={tp} size={18} locale={locale} />,
                }))}
              />
            </div>

            <div className="space-y-1">
              <FieldLabel label={t.type2} />
              <GlassSelect
                value={config.defType2}
                ariaLabel={t.type2}
                onChange={(defType2) => onChange({ defType2 })}
                options={[
                  {
                    value: '' as PokemonType | '',
                    label: t.none,
                    icon: (
                      <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-dashed border-slate-400/60 text-[10px] text-slate-400">
                        —
                      </span>
                    ),
                  },
                  ...ALL_TYPES.map((tp) => ({
                    value: tp as PokemonType | '',
                    label: TYPE_NAMES[locale][tp],
                    icon: <TypeIcon type={tp} size={18} locale={locale} />,
                  })),
                ]}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Aligned Controls: Boss Moves + Raid Tier Dropdown */}
      <div className="mt-auto space-y-4">
        <div className="border-t border-slate-900/[0.07] dark:border-white/[0.08] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <MovePicker
            label={t.bossFastAttack}
            info={t.info.bossMoves}
            category="fast"
            pokemon={defender}
            selectedMove={defFast}
            locale={locale}
            onSelect={(defFastId) => onChange({ defFastId })}
          />
          <MovePicker
            label={t.bossChargedAttack}
            info={t.info.bossMoves}
            category="charged"
            pokemon={defender}
            selectedMove={defCharged}
            locale={locale}
            onSelect={(defChargedId) => onChange({ defChargedId })}
          />
        </div>

        {/* Raid tier */}
        <div className="border-t border-slate-900/[0.07] dark:border-white/[0.08] pt-4 space-y-1.5">
          <FieldLabel label={t.raidTierLabel} info={t.info.raidTier} />
          <GlassSelect
            value={config.raidTier}
            ariaLabel={t.raidTierLabel}
            onChange={(raidTier) => onChange({ raidTier })}
            options={RAID_TIER_IDS.map((tierId) => {
              const meta = getRaidTierLabel(tierId, locale);
              return {
                value: tierId,
                label: meta.name,
                icon: <RaidEggIcon tier={tierId} size={22} />,
                detail:
                  tierId === 'custom' ? `${config.customHp.toLocaleString(t.numberLocale)} ${t.hp}` : meta.hpLabel,
              };
            })}
          />

          {config.raidTier === 'custom' && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-[16px] border border-sky-500/30 bg-sky-500/8 px-4 py-2.5">
              <label htmlFor="custom-hp-input" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t.customHpLabel}
              </label>
              <input
                id="custom-hp-input"
                type="number"
                min={100}
                step={500}
                value={config.customHp}
                onChange={(e) => onChange({ customHp: parseInt(e.target.value, 10) || 0 })}
                className="glass-control w-32 px-3 py-1.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
