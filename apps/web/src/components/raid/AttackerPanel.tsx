// Simulator tab, left card: the attacker, its level, IVs, moves and shadow bonus.
import React from 'react';
import { BookmarkCheck, BookmarkPlus } from 'lucide-react';
import { MAX_LEVEL, MAX_MEGA_LEVEL } from '@raid-lab/engine';
import type { BattleConfig, Move, Pokemon } from '@raid-lab/engine/types';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { PokemonPicker } from './PokemonPicker';
import { MovePicker } from './MovePicker';
import { BestBuddyRibbonIcon, FieldLabel, InfoTip, MegaHelixIcon, PokedexIcon, ShadowAuraIcon } from '@raid-lab/ui';
import { openQuickDex } from '../quickDexBus';

interface AttackerPanelProps {
  attacker: Pokemon;
  fastMove: Move;
  chargedMove: Move;
  attackerCp: number;
  config: BattleConfig;
  locale: Locale;
  onSelectPokemon: (pokemon: Pokemon) => void;
  onChange: (patch: Partial<BattleConfig>) => void;
  onSaveToTeam: () => void;
  justSavedToTeam: boolean;
}

const LEVEL_PRESETS = [30, 40, 50, 51];

export const AttackerPanel: React.FC<AttackerPanelProps> = ({
  attacker,
  fastMove,
  chargedMove,
  attackerCp,
  config,
  locale,
  onSelectPokemon,
  onChange,
  onSaveToTeam,
  justSavedToTeam,
}) => {
  const t = TRANSLATIONS[locale];
  const isMega = attacker.id.includes('_mega') || attacker.id.includes('_primal');
  const maxLevel = isMega ? MAX_MEGA_LEVEL : MAX_LEVEL;
  const presets = isMega ? [...LEVEL_PRESETS, MAX_MEGA_LEVEL] : LEVEL_PRESETS;
  const clampIv = (val: number) => Math.max(0, Math.min(15, Number.isNaN(val) ? 0 : Math.round(val)));
  const isHundo = config.atkIV === 15 && config.defIV === 15 && config.staIV === 15;

  return (
    <section className="glass-panel relative z-10 has-[[aria-expanded=true]]:z-40 h-full p-6 flex flex-col gap-5">
      {/* Clean Section Header (no subtitle clutter) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{t.attackerTitle}</h2>
          <button
            type="button"
            onClick={onSaveToTeam}
            title={justSavedToTeam ? t.savedToTeamBtn : t.saveToTeamBtn}
            className={`glass-control inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              justSavedToTeam
                ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {justSavedToTeam ? <BookmarkCheck size={13} /> : <BookmarkPlus size={13} />}
            <span>{justSavedToTeam ? t.savedToTeamBtn : t.saveToTeamBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickDex(attacker.id)}
            title={t.dexDetail.quickDexOpen(attacker.name)}
            aria-label={t.dexDetail.quickDexOpen(attacker.name)}
            className="glass-control inline-flex h-7 w-7 items-center justify-center text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <PokedexIcon size={15} />
          </button>
        </div>
        <div className="text-right">
          <div className="inline-flex items-center gap-1.5 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
            {config.atkLevel >= 50.5 && <BestBuddyRibbonIcon size={17} />}
            <span>
              {t.cp} {attackerCp.toLocaleString(t.numberLocale)}
            </span>
          </div>
          <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {t.lvShort} {config.atkLevel.toFixed(config.atkLevel % 1 === 0 ? 0 : 1)} · {config.atkIV}/{config.defIV}/
            {config.staIV}
          </div>
        </div>
      </div>

      {/* Pokemon Picker */}
      <PokemonPicker
        selected={attacker}
        onSelect={onSelectPokemon}
        locale={locale}
        isShadowActive={config.atkShadow}
        placeholder={t.searchAttacker}
        ariaLabel={t.attackerTitle}
      />

      {/* Level & IV Controls */}
      <div className="border-t border-slate-900/[0.07] dark:border-white/[0.08] pt-4 space-y-4">
        {/* Level slider + presets */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <FieldLabel label={t.levelLabel} info={t.info.level} />
            <div className="flex items-center gap-1">
              {presets.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  aria-label={lv === 51 ? '51★' : lv === 53 ? 'Mega 53' : String(lv)}
                  onClick={() => onChange({ atkLevel: lv })}
                  className={`inline-flex items-center gap-1 rounded-[10px] px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                    config.atkLevel === lv
                      ? lv === 53
                        ? 'go-mega-pill'
                        : 'bg-[#0E7C6B] text-white'
                      : 'text-[#435E61] hover:bg-[#EAF2F0] dark:text-[#96B1B4] dark:hover:bg-[#17262A]'
                  }`}
                >
                  {lv === 51 && <BestBuddyRibbonIcon size={13} />}
                  {lv === 53 && <MegaHelixIcon size={12} />}
                  <span>{lv}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              id="atk-level-slider"
              type="range"
              min={1}
              max={maxLevel}
              step={0.5}
              value={Math.min(config.atkLevel, maxLevel)}
              onChange={(e) => onChange({ atkLevel: parseFloat(e.target.value) })}
              aria-label={t.levelLabel}
              className="apple-slider flex-1"
            />
            <input
              type="number"
              min={1}
              max={maxLevel}
              step={0.5}
              value={Math.min(config.atkLevel, maxLevel)}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) onChange({ atkLevel: Math.max(1, Math.min(maxLevel, v)) });
              }}
              aria-label={t.levelAria}
              className="glass-control w-20 px-2.5 py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* IVs */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <FieldLabel label={t.ivsLabel} info={t.info.ivs} />
            {!isHundo && (
              <button
                type="button"
                onClick={() => onChange({ atkIV: 15, defIV: 15, staIV: 15 })}
                className="font-mono text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
              >
                {t.setHundo}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { key: 'atkIV', label: t.atkIv, val: config.atkIV },
                { key: 'defIV', label: t.defIv, val: config.defIV },
                { key: 'staIV', label: t.staIv, val: config.staIV },
              ] as const
            ).map((iv) => (
              <label
                key={iv.key}
                className="glass-control flex items-center justify-between px-3 py-2 focus-within:ring-2 focus-within:ring-sky-500"
              >
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{iv.label}</span>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={iv.val}
                  onChange={(e) =>
                    onChange({ [iv.key]: clampIv(parseInt(e.target.value, 10)) } as Partial<BattleConfig>)
                  }
                  className="w-11 bg-transparent text-right font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Aligned Controls: Moves + Shadow Toggle */}
      <div className="mt-auto space-y-4">
        <div className="border-t border-slate-900/[0.07] dark:border-white/[0.08] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <MovePicker
            label={t.fastAttack}
            info={t.info.fastAttack}
            category="fast"
            pokemon={attacker}
            selectedMove={fastMove}
            locale={locale}
            onSelect={(atkFastId) => onChange({ atkFastId })}
          />
          <MovePicker
            label={t.chargedAttack}
            info={t.info.chargedAttack}
            category="charged"
            pokemon={attacker}
            selectedMove={chargedMove}
            locale={locale}
            onSelect={(atkChargedId) => onChange({ atkChargedId })}
          />
        </div>

        {/* Shadow Toggle Switch */}
        <div className="border-t border-slate-900/[0.07] dark:border-white/[0.08] pt-4">
          <div
            onClick={() => onChange({ atkShadow: !config.atkShadow })}
            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border px-4 py-3 transition-all ${
              config.atkShadow
                ? 'border-purple-500/35 bg-purple-500/10 dark:bg-purple-500/16'
                : 'border-slate-900/8 dark:border-white/10 bg-white/45 dark:bg-white/[0.03] hover:bg-white/75 dark:hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-3">
              <ShadowAuraIcon size={22} />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{t.shadowTitle}</span>
              <InfoTip text={t.info.shadow} label={t.shadowTitle} />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={config.atkShadow}
              aria-label={t.shadowTitle}
              onClick={(e) => {
                e.stopPropagation();
                onChange({ atkShadow: !config.atkShadow });
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                config.atkShadow ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  config.atkShadow ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
