import { useState } from 'react';
import {
  auditMaxChargerSpeed,
  estimateMaxPhase,
  getMaxFutureProofAlert,
  normalizeType,
  simulateMaxFight,
  type MaxFighter,
  type Move,
  type MaxAttackTurns,
  type MaxBoss,
  type MaxMoveKind,
  type MaxMoveLevel,
  type PokemonType,
} from '@raid-lab/engine';
import { TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { FieldLabel, GlassSelect, PokedexIcon, PokemonIcon, TypeIcon } from '@raid-lab/ui';
import { PokemonQuickDexModal } from '../PokemonQuickDexModal';
import { openQuickDex } from '../quickDexBus';
import { BattleProtocolCard } from '../raid/BattleProtocolCard';
import { MaxTacticalStudio } from './MaxTacticalStudio';

type PlannerMove = Pick<Move, 'id' | 'power' | 'duration'> & { label: string; type: PokemonType };

export interface PlannerBoss extends MaxBoss {
  baseAttack: number;
  attackCpm: number;
  moves: PlannerMove[];
  id: string;
  label: string;
}

export interface PlannerPokemon {
  id: string;
  label: string;
  atk: number;
  def: number;
  sta: number;
  types: PokemonType[];
  kind: MaxMoveKind;
  signature?: PokemonType;
  moves: PlannerMove[];
}

const moveLevels = [1, 2, 3] as const;
const turnOptions = moveLevels.map((value) => ({ value, label: String(value) }));
const levelOptions = [20, 25, 30, 35, 40, 45, 50, 51].map((value) => ({ value, label: String(value) }));

interface SlotSelection {
  guardLevel?: MaxMoveLevel;
  pokemonId: string;
  level: number;
  moveId: string;
  moveLevel: MaxMoveLevel;
}

function fighterFor(selection: SlotSelection, roster: PlannerPokemon[]): MaxFighter & { fastMove: PlannerMove } {
  const pokemon = roster.find(({ id }) => id === selection.pokemonId) ?? roster[0];
  const fastMove = pokemon.moves.find(({ id }) => id === selection.moveId) ?? pokemon.moves[0];
  return {
    pokemon,
    fastMove,
    guardLevel: selection.guardLevel,
    type: pokemon.signature ?? fastMove.type,
    level: selection.level,
    attackIv: 15,
    kind: pokemon.kind,
    moveLevel: selection.moveLevel,
  };
}

interface SlotProps {
  slot: number;
  locale: Locale;
  roster: PlannerPokemon[];
  boss: PlannerBoss;
  attacks: MaxAttackTurns;
  selection: SlotSelection;
  onChange: (selection: SlotSelection) => void;
}

function TeamSlot({ slot, locale, roster, boss, attacks, selection, onChange }: SlotProps) {
  const t = TRANSLATIONS[locale].maxLab;
  const { pokemonId, level, moveLevel } = selection;
  const pokemon = roster.find(({ id }) => id === pokemonId) ?? roster[0];
  const fighter = fighterFor(selection, roster);
  const result = estimateMaxPhase(fighter, boss, attacks);
  const numberLocale = TRANSLATIONS[locale].numberLocale;
  const percent = new Intl.NumberFormat(numberLocale, { style: 'percent', maximumFractionDigits: 1 });
  const pokemonLabel = `${t.slot} ${slot}`;

  return (
    <fieldset className="glass-panel relative min-w-0 space-y-4 border-rose-700/30 p-4 focus-within:z-20 dark:border-rose-300/30">
      <legend className="flex items-center gap-1.5 px-1 text-sm font-bold">
        <span>{pokemonLabel}</span>
        <button
          type="button"
          onClick={() => openQuickDex(pokemon.id)}
          title={TRANSLATIONS[locale].dexDetail.quickDexOpen(pokemon.label)}
          aria-label={TRANSLATIONS[locale].dexDetail.quickDexOpen(pokemon.label)}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md hover:bg-slate-900/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <PokedexIcon size={14} />
        </button>
      </legend>
      <p className="text-sm font-bold">{TRANSLATIONS[locale].field.roles[slot - 1]}</p>
      {pokemonId === 'zamazenta_crowned_shield' && (
        <GlassSelect
          ariaLabel={TRANSLATIONS[locale].maxStudio.maxMoveGuard}
          value={selection.guardLevel ?? 0}
          options={[0, 1, 2, 3].map((value) => ({
            value,
            label: TRANSLATIONS[locale].maxStudio.maxMoveGuard + ' · ' + value,
          }))}
          onChange={(n) => onChange({ ...selection, guardLevel: n === 0 ? undefined : (n as MaxMoveLevel) })}
        />
      )}
      <GlassSelect
        value={pokemonId}
        options={roster.map(({ id, label, types }) => ({
          value: id,
          label,
          icon: <PokemonIcon pokemonId={id} name={label} primaryType={types[0]} size={34} showBadges={false} />,
        }))}
        ariaLabel={pokemonLabel}
        onChange={(id) => onChange({ ...selection, pokemonId: id, moveId: '' })}
      />
      <div className="space-y-1">
        <FieldLabel label={t.fastMove} />
        <GlassSelect
          value={fighter.fastMove.id}
          options={pokemon.moves.map(({ id, label, type }) => ({
            value: id,
            label,
            icon: <TypeIcon type={type} size={18} locale={locale} />,
          }))}
          ariaLabel={`${t.fastMove} · ${slot}`}
          onChange={(moveId) => onChange({ ...selection, moveId })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.level} />
          <GlassSelect
            value={level}
            options={levelOptions}
            ariaLabel={`${t.level} · ${slot}`}
            onChange={(level) => onChange({ ...selection, level })}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.moveLevel} />
          <GlassSelect
            value={moveLevel}
            options={turnOptions}
            ariaLabel={`${t.moveLevel} · ${slot}`}
            onChange={(moveLevel) => onChange({ ...selection, moveLevel })}
          />
        </div>
      </div>
      <dl className="space-y-2 border-t border-rose-700/20 pt-3 text-sm dark:border-rose-300/20">
        <div className="flex flex-wrap justify-between gap-x-2">
          <dt>
            {t.perAttack} · {TYPE_NAMES[locale][normalizeType(fighter.type)]}
          </dt>
          <dd className="font-semibold tabular-nums">{result.perAttack.toLocaleString(numberLocale)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-2">
          <dt>{t.phaseDamage}</dt>
          <dd className="font-bold tabular-nums text-rose-800 dark:text-rose-200" data-max-phase-damage>
            {result.phaseDamage.toLocaleString(numberLocale)}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-2">
          <dt>{t.bossHp}</dt>
          <dd className="font-semibold tabular-nums">{percent.format(result.bossHpShare)}</dd>
        </div>
      </dl>
      {(() => {
        const ms = TRANSLATIONS[locale].maxStudio;
        const speed = auditMaxChargerSpeed(fighter.fastMove.duration);
        const gmaxAlert = getMaxFutureProofAlert(pokemon.id, pokemon.kind);
        const speedCls =
          speed === 'optimal'
            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
            : speed === 'moderate'
              ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30'
              : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30';
        const speedLabel =
          speed === 'optimal' ? ms.speedOptimal : speed === 'moderate' ? ms.speedModerate : ms.speedSlow;
        return (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${speedCls}`}>{speedLabel}</span>
            {gmaxAlert.hasGmaxPowercreep && (
              <span className="rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                {ms.gmaxWarning(gmaxAlert.powerGapPct)}
              </span>
            )}
          </div>
        );
      })()}
    </fieldset>
  );
}

export function MaxPlanner({
  locale,
  bosses,
  roster,
}: {
  locale: Locale;
  bosses: PlannerBoss[];
  roster: PlannerPokemon[];
}) {
  const t = TRANSLATIONS[locale].maxLab;
  const [bossId, setBossId] = useState(bosses[0].id);
  const [attacks, setAttacks] = useState<MaxAttackTurns>(3);
  const [slots, setSlots] = useState(() =>
    roster.slice(0, 3).map(({ id }): SlotSelection => ({
      pokemonId: id,
      level: 40,
      moveId: '',
      moveLevel: 3,
    }))
  );
  const boss = bosses.find(({ id }) => id === bossId) ?? bosses[0];
  const party = [fighterFor(slots[0], roster), fighterFor(slots[1], roster), fighterFor(slots[2], roster)] as const;
  return (
    <div className="mt-5 space-y-5">
      <section className="glass-panel relative z-30 grid gap-4 border-rose-700/30 p-4 sm:grid-cols-2 sm:p-5 dark:border-rose-300/30">
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.boss} />
          <GlassSelect
            value={bossId}
            options={bosses.map(({ id, label, types }) => ({
              value: id,
              label,
              icon: <PokemonIcon pokemonId={id} name={label} primaryType={types[0]} size={36} showBadges={false} />,
            }))}
            ariaLabel={t.boss}
            onChange={setBossId}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.attacks} />
          <GlassSelect value={attacks} options={turnOptions} ariaLabel={t.attacks} onChange={setAttacks} />
        </div>
      </section>
      <section aria-label={t.team} className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {slots.map((selection, index) => (
          <TeamSlot
            key={index}
            slot={index + 1}
            locale={locale}
            roster={roster}
            boss={boss}
            attacks={attacks}
            selection={selection}
            onChange={(changed) => setSlots((current) => current.map((item, i) => (i === index ? changed : item)))}
          />
        ))}
      </section>
      <MaxTacticalStudio
        locale={locale}
        boss={boss}
        party={party}
        partyNames={[
          roster.find((p) => p.id === slots[0].pokemonId)?.label ?? roster[0].label,
          roster.find((p) => p.id === slots[1].pokemonId)?.label ?? roster[0].label,
          roster.find((p) => p.id === slots[2].pokemonId)?.label ?? roster[0].label,
        ]}
        selectedKind={party[0].kind}
      />
      <SoloScenario key={boss.id} locale={locale} boss={boss} party={party} attacks={attacks} />
      <BattleProtocolCard mode="max" locale={locale} />
      <PokemonQuickDexModal locale={locale} />
    </div>
  );
}

function SoloScenario({
  locale,
  boss,
  party,
  attacks,
}: {
  locale: Locale;
  boss: PlannerBoss;
  party: readonly [MaxFighter, MaxFighter, MaxFighter];
  attacks: MaxAttackTurns;
}) {
  const t = TRANSLATIONS[locale].maxLab;
  const numberLocale = TRANSLATIONS[locale].numberLocale;
  const [moveId, setMoveId] = useState(boss.moves[0].id);
  const [meterPerHit, setMeterPerHit] = useState(1);
  const [bossInterval, setBossInterval] = useState(7);
  const [support, setSupport] = useState<'guard' | 'spirit'>('guard');
  const [supportLevel, setSupportLevel] = useState<MaxMoveLevel>(3);
  const bossMove = boss.moves.find(({ id }) => id === moveId) ?? boss.moves[0];
  const result = simulateMaxFight({
    boss,
    bossMove,
    party,
    attackTurns: attacks,
    support,
    supportLevel,
    meterPerHit,
    bossInterval,
    timeLimit: 300,
  });
  const options = (numbers: number[]) => numbers.map((value) => ({ value, label: String(value) }));
  const metrics = [
    [t.outcome, t.outcomes[result.outcome]],
    [t.elapsed, `${result.timeSeconds.toLocaleString(numberLocale)} s`],
    [t.remainingHp, result.bossHp.toLocaleString(numberLocale)],
    [t.phases, result.phases.toLocaleString(numberLocale)],
    [t.switches, result.switches.toLocaleString(numberLocale)],
    [t.remainingParty, result.remaining.toLocaleString(numberLocale)],
  ];
  return (
    <section className="glass-panel p-4 sm:p-5" aria-labelledby="max-solo-heading">
      <h2 id="max-solo-heading" className="text-lg font-bold">
        {t.solo}
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.assumptions}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.bossMove} />
          <GlassSelect
            value={moveId}
            options={boss.moves.map(({ id, label }) => ({ value: id, label }))}
            onChange={setMoveId}
            ariaLabel={t.bossMove}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.meterPerHit} />
          <GlassSelect
            value={meterPerHit}
            options={options([1, 2, 4])}
            onChange={setMeterPerHit}
            ariaLabel={t.meterPerHit}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <FieldLabel label={t.bossInterval} />
          <GlassSelect
            value={bossInterval}
            options={options([5, 7, 10])}
            onChange={setBossInterval}
            ariaLabel={t.bossInterval}
          />
        </div>
        {attacks < 3 && (
          <>
            <div className="min-w-0 space-y-1">
              <FieldLabel label={t.support} />
              <GlassSelect
                value={support}
                options={[
                  { value: 'guard', label: t.guard },
                  { value: 'spirit', label: t.spirit },
                ]}
                onChange={setSupport}
                ariaLabel={t.support}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <FieldLabel label={t.supportLevel} />
              <GlassSelect
                value={supportLevel}
                options={turnOptions}
                onChange={setSupportLevel}
                ariaLabel={t.supportLevel}
              />
            </div>
          </>
        )}
      </div>
      <dl
        className="mt-4 grid grid-cols-2 gap-3 border-t border-rose-700/20 pt-4 text-sm sm:grid-cols-3"
        aria-live="polite"
      >
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="font-bold tabular-nums text-rose-800 dark:text-rose-200">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
