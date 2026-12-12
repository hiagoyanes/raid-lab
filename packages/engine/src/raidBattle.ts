// Full result for one attacker vs one boss (the main calculator screen).
import {
  adventureDefMult,
  attackerContext,
  megaScenario,
  evaluate,
  matchupContext,
  soloTimeline,
  rejoin,
  trainersNeeded,
} from './battleModel';
import { bossMovesetScenarios } from './bossScenarios';
import { MOVES_MAP, POKEMON_MAP } from './gameData';
import { getRaidTierInfo } from './raidTiers';
import { computeCp } from './stats';
import { getDefensiveWeaknesses } from './typeChart';
import type { BattleConfig, CalculationResult } from './types';

export function calculateRaidBattle(config: BattleConfig): CalculationResult | null {
  const attacker = POKEMON_MAP[config.attackerId];
  const defender = POKEMON_MAP[config.defenderId];
  const fastMove = MOVES_MAP[config.atkFastId];
  const chargedMove = MOVES_MAP[config.atkChargedId];
  const defFast = MOVES_MAP[config.defFastId];
  const defCharged = MOVES_MAP[config.defChargedId];

  if (!attacker || !defender || !fastMove || !chargedMove || !defFast || !defCharged) {
    return null;
  }

  const att = attackerContext(
    attacker,
    config.atkLevel,
    [config.atkIV, config.defIV, config.staIV],
    config.atkShadow,
    adventureDefMult(config),
    config.superMegaLevel
  );
  const ctx = matchupContext(config, defender);
  const tier = getRaidTierInfo(config.raidTier, config.customHp);
  const ev = evaluate(att, fastMove, chargedMove, defFast, defCharged, ctx);
  const { doubleWeakTypes, weakTypes } = getDefensiveWeaknesses(ctx.defTypes);

  const solo = soloTimeline(tier.hp, ev.dps, ev.tdo, rejoin(config, attacker));
  const group = trainersNeeded(tier.hp, ev.dps, ev.tdo, tier.timer, rejoin(config, attacker));

  // A whole cycle (enough fast moves for one charged move, ignoring damage-taken
  // energy) is still shown as a readable breakdown.
  const fastsNeeded = Math.ceil(Math.max(1, chargedMove.energy || 50) / Math.max(1, fastMove.energy || 1));
  const cycleTime = fastsNeeded * fastMove.duration + chargedMove.duration;
  const cycleDmg = fastsNeeded * ev.fastDmg + ev.chargedDmg;

  return {
    attacker,
    defender,
    fastMove,
    chargedMove,
    defFast,
    defCharged,
    attackerCp: computeCp(
      attacker,
      megaScenario(attacker, config.atkLevel, config.superMegaLevel).level,
      config.atkIV,
      config.defIV,
      config.staIV
    ),
    atkStat: att.atkStat,
    defStat: att.defStat,
    staStat: att.hp,
    fastDmg: ev.fastDmg,
    chargedDmgBase: ev.chargedDmgBase,
    chargedDmg: ev.chargedDmg,
    fastEff: ev.fastEff,
    chargedEff: ev.chargedEff,
    fastSTAB: ev.fastSTAB,
    chargedSTAB: ev.chargedSTAB,
    fastWeather: ev.fastWeather,
    chargedWeather: ev.chargedWeather,
    fastMega: ev.fastMega,
    chargedMega: ev.chargedMega,
    bossFastEff: ev.boss.fastEff,
    bossChargedEff: ev.boss.chargedEff,
    fastsNeeded,
    cycleDmg,
    cycleTime,
    dps: ev.dps,
    edps: ev.edps,
    effectivePartyMult: ev.effectivePartyMult,
    bossDps: ev.boss.dps,
    ttf: ev.ttf,
    tdo: ev.tdo,
    bossHp: tier.hp,
    timeToWin: solo.fightTime,
    faintsSolo: solo.faints,
    faintsTeam: group.faints,
    teamSize: group.trainers,
    teamTime: group.time,
    dodgeTimeFraction: ev.dodgeTimeFraction,
    energyFromDamagePerSec: ev.rates.energyFromDamage,
    totalTimeWithRelobby: solo.total,
    raidTime: tier.timer,
    canSolo: solo.total <= tier.timer,
    recommended: group.trainers,
    doubleWeakTypes,
    weakTypes,
    bossScenarios: bossMovesetScenarios(att, fastMove, chargedMove, defender, ctx, tier.hp),
  };
}
