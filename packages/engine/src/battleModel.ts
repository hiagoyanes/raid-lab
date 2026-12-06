// The battle model: boss pressure, attacker energy/DPS, solo and group timelines.
// docs/dps-model.md explains every step; keep the two in sync.
import { getMegaMultiplier, getWeatherMultiplier } from './modifiers';
import { BATTLE, getRaidTierInfo } from './raidTiers';
import { computeDamage, getCPM } from './stats';
import { getEffectiveness, getSTAB } from './typeChart';
import type { BattleConfig, Move, Pokemon, PokemonType, WeatherCondition } from './types';

/** Boss damage per second against one attacker, and how often it fires charged moves. */
export function bossPressure(
  bossAtk: number,
  attackerDef: number,
  attackerTypes: PokemonType[],
  bossFast: Move,
  bossCharged: Move,
  weather: WeatherCondition,
  dodging: boolean,
  bossTypes: PokemonType[] = [],
  refPlayerDps?: number
): {
  dps: number;
  fastDmg: number;
  chargedDmg: number;
  chargedPerSec: number;
  fastEff: number;
  chargedEff: number;
  avgHit: number;
  avgInterval: number;
  chargedChance: number;
} {
  const fastEff = getEffectiveness(bossFast.type, attackerTypes);
  const chargedEff = getEffectiveness(bossCharged.type, attackerTypes);
  const fastStab = getSTAB(bossFast.type, bossTypes);
  const chargedStab = getSTAB(bossCharged.type, bossTypes);
  const fastDmg = computeDamage(
    bossFast.power,
    bossAtk,
    attackerDef,
    fastStab * fastEff * getWeatherMultiplier(bossFast.type, weather)
  );
  const chargedDmg = computeDamage(
    bossCharged.power,
    bossAtk,
    attackerDef,
    chargedStab * chargedEff * getWeatherMultiplier(bossCharged.type, weather) * (dodging ? BATTLE.dodgeDamageMult : 1)
  );
  const tFast = Math.max(0.1, bossFast.duration) + BATTLE.bossAttackDelay;
  const tCharged = Math.max(0.1, bossCharged.duration) + BATTLE.bossAttackDelay;
  let p: number = BATTLE.bossChargedChance;
  if (typeof refPlayerDps === 'number' && Number.isFinite(refPlayerDps) && refPlayerDps > 0) {
    const ceB = Math.max(1, bossCharged.energy || 50);
    const eFast = Math.max(0, bossFast.energy) + BATTLE.energyPerHpLost * refPlayerDps * tFast;
    const eCharged = Math.min(100, BATTLE.energyPerHpLost * refPlayerDps * tCharged);
    const needed = Math.max(0, ceB - eCharged);
    const chargeFasts = eFast > 0 ? needed / eFast : 0;
    const waitFasts = 1 / BATTLE.bossChargedChance - 1;
    p = 1 / (1 + chargeFasts + waitFasts);
  }
  const avgInterval = (1 - p) * tFast + p * tCharged;
  const avgHit = (1 - p) * fastDmg + p * chargedDmg;
  return {
    dps: avgHit / avgInterval,
    fastDmg,
    chargedDmg,
    chargedPerSec: p / avgInterval,
    fastEff,
    chargedEff,
    avgHit,
    avgInterval,
    chargedChance: p,
  };
}

/**
 * Attacker DPS in steady state. Energy comes from fast moves and from damage
 * taken (0.5 per HP lost); leftover energy carries over, so the rates are
 * continuous rather than whole cycles. Time spent dodging is time not attacking.
 */
export function attackerRates(
  fastMove: Move,
  fastDmg: number,
  chargedMove: Move,
  chargedDmg: number,
  incomingDps: number,
  dodgeTimeFraction: number
): { dps: number; fastPerSec: number; chargedPerSec: number; energyFromDamage: number } {
  const available = Math.max(0, 1 - dodgeTimeFraction);
  const fe = Math.max(0, fastMove.energy);
  const ce = Math.max(1, chargedMove.energy || 50);
  const fd = Math.max(0.1, fastMove.duration);
  const cd = Math.max(0.1, chargedMove.duration);
  const energyFromDamage = BATTLE.energyPerHpLost * incomingDps;

  let fastPerSec = (available - (energyFromDamage * cd) / ce) / (fd + (fe * cd) / ce);
  let chargedPerSec: number;
  if (fastPerSec <= 0) {
    // Damage taken alone fills the bar faster than charged moves can be thrown.
    fastPerSec = 0;
    chargedPerSec = available / cd;
  } else {
    chargedPerSec = (fastPerSec * fe + energyFromDamage) / ce;
  }
  return {
    dps: fastPerSec * fastDmg + chargedPerSec * chargedDmg,
    fastPerSec,
    chargedPerSec,
    energyFromDamage,
  };
}

/** Time to beat `hp` with one trainer's chain of attackers, including swaps and relobbies. */
export function soloTimeline(
  hp: number,
  dps: number,
  tdo: number
): { pokemonUsed: number; faints: number; fightTime: number; overhead: number; total: number } {
  const safeHp = Number.isFinite(hp) && hp > 0 ? hp : 1;
  const safeDps = Number.isFinite(dps) && dps > 0.01 ? dps : 0.01;
  const safeTdo = Number.isFinite(tdo) && tdo > 1 ? tdo : 1;
  const pokemonUsed = Math.max(1, Math.ceil(safeHp / safeTdo));
  const faints = pokemonUsed - 1;
  const relobbies = Math.floor(faints / BATTLE.partySize);
  const overhead = (faints - relobbies) * BATTLE.swapSeconds + relobbies * BATTLE.relobbySeconds;
  const fightTime = safeHp / safeDps;
  return { pokemonUsed, faints, fightTime, overhead, total: fightTime + overhead };
}

/** Smallest group of identical trainers that beats the boss before the timer runs out. */
export function trainersNeeded(
  hp: number,
  dps: number,
  tdo: number,
  timer: number
): { trainers: number; faints: number; time: number } {
  let last = soloTimeline(hp, dps, tdo);
  for (let n = 1; n <= BATTLE.maxTrainers; n++) {
    last = soloTimeline(hp / n, dps, tdo);
    if (last.total <= timer) return { trainers: n, faints: last.faints, time: last.total };
  }
  return { trainers: BATTLE.maxTrainers, faints: last.faints, time: last.total };
}

export interface AttackerContext {
  pokemon: Pokemon;
  atkStat: number;
  defStat: number;
  hp: number;
}

export interface MatchupContext {
  bossAtk: number;
  bossDef: number;
  defTypes: PokemonType[];
  weather: WeatherCondition;
  dodging: boolean;
  /** friendship × adventure effect */
  sharedAtkMult: number;
  /** Boost from a Mega ally: 1 (none), 1.1 or 1.3. */
  megaAllyBoost: number;
  partyPower: number;
  /** True when the boss is an unsubdued Shadow Raid Boss (enrages from 60% down to 15% HP). */
  shadowEnrage?: boolean;
}

export type BossPressure = ReturnType<typeof bossPressure>;

/**
 * Effective average charged-move multiplier from Party Power (1..2).
 * Community-measured: 18 total party Fast Attacks charge Party Power (9/trainer
 * in duo, 6 in trio, 4.5 in quad), doubling the next Charged Attack.
 */
export function computePartyPowerMultiplier(fastPerSec: number, chargedPerSec: number, partySize: number): number {
  if (!Number.isFinite(partySize) || partySize <= 1) return 1;
  const clampedParty = Math.min(4, Math.max(2, partySize));
  const fastsPerTrainer = BATTLE.partyPowerFastMoves / clampedParty;
  const chargesPerSec = Math.max(0, fastPerSec) / fastsPerTrainer;
  const boostedShare = chargedPerSec > 0 ? Math.min(1, Math.max(0, chargesPerSec / chargedPerSec)) : 0;
  return 1 + boostedShare;
}

/** Normalize Party Power player count (1 = off, 2..4 = party size), migrating legacy fractional values. */
export function normalizePartyPower(value: number): number {
  if (!Number.isFinite(value) || value <= 1) return 1;
  if (Math.abs(value - 4 / 3) < 1e-4) return 2;
  if (Math.abs(value - 1.5) < 1e-4) return 3;
  return Math.min(4, Math.max(1, Math.round(value)));
}

function evaluateSinglePhase(
  att: AttackerContext,
  fastMove: Move,
  chargedMove: Move,
  bossFast: Move,
  bossCharged: Move,
  ctx: MatchupContext,
  precomputedBoss?: BossPressure
) {
  const fastEff = getEffectiveness(fastMove.type, ctx.defTypes);
  const chargedEff = getEffectiveness(chargedMove.type, ctx.defTypes);
  const fastSTAB = getSTAB(fastMove.type, att.pokemon.types);
  const chargedSTAB = getSTAB(chargedMove.type, att.pokemon.types);
  const fastWeather = getWeatherMultiplier(fastMove.type, ctx.weather);
  const chargedWeather = getWeatherMultiplier(chargedMove.type, ctx.weather);
  const fastMega = getMegaMultiplier(fastMove.type, att.pokemon, ctx.megaAllyBoost);
  const chargedMega = getMegaMultiplier(chargedMove.type, att.pokemon, ctx.megaAllyBoost);

  const fastDmg = computeDamage(
    fastMove.power,
    att.atkStat,
    ctx.bossDef,
    fastSTAB * fastEff * fastWeather * fastMega * ctx.sharedAtkMult
  );
  const chargedDmgBase = computeDamage(
    chargedMove.power,
    att.atkStat,
    ctx.bossDef,
    chargedSTAB * chargedEff * chargedWeather * chargedMega * ctx.sharedAtkMult
  );

  const fe = Math.max(0, fastMove.energy);
  const ce = Math.max(1, chargedMove.energy || 50);
  const fd = Math.max(0.1, fastMove.duration);
  const cd = Math.max(0.1, chargedMove.duration);
  const fastsPerBar = Math.max(1, ce / Math.max(1, fe));
  const basePlayerDps = (fastsPerBar * fastDmg + chargedDmgBase) / (fastsPerBar * fd + cd);

  const boss =
    precomputedBoss ??
    bossPressure(
      ctx.bossAtk,
      att.defStat,
      att.pokemon.types,
      bossFast,
      bossCharged,
      ctx.weather,
      ctx.dodging,
      ctx.defTypes,
      basePlayerDps
    );
  const dodgeTimeFraction = ctx.dodging ? Math.min(0.5, boss.chargedPerSec * BATTLE.dodgeSeconds) : 0;
  const available = Math.max(0, 1 - dodgeTimeFraction);

  // Calibrated lifetime model:
  // 1) Initial boss attack delay + exclude final lethal hit overkill from usable HP/energy.
  // 2) Deduct average cancelled in-flight move animation on faint (~0.5 * weighted hit delay).
  // 3) Deduct expected death energy loss (0.5 * CE) under exact time+energy conservation.
  const usableHp = Math.max(0, att.hp - 0.5 * boss.avgHit);
  const ttf = Math.max(0.5, BATTLE.bossAttackDelay + usableHp / Math.max(boss.dps, 0.01));
  const fHit = Math.min(fd, Math.max(0.1, fastMove.damageWindowStart ?? fd * 0.6));
  const cHit = Math.min(cd, Math.max(0.1, chargedMove.damageWindowStart ?? cd * 0.6));
  const avgHitWin = (fastsPerBar * fHit + cHit) / (fastsPerBar + 1);
  const effTime = Math.max(0, ttf * available - 0.5 * avgHitWin);

  const dmgEnergy = BATTLE.energyPerHpLost * usableHp;
  const maxFastEnergy = (effTime / fd) * fe;

  let effectiveChargedCasts = 0;
  if (ttf * available >= cHit && maxFastEnergy + dmgEnergy >= ce) {
    effectiveChargedCasts = (maxFastEnergy + dmgEnergy - 0.5 * ce) / (ce + (cd / fd) * fe);
    effectiveChargedCasts = Math.max(0, Math.min(effTime / cd, effectiveChargedCasts));
  }
  const effectiveFastCasts = Math.max(0, (effTime - effectiveChargedCasts * cd) / fd);
  const fastPerSec = effectiveFastCasts / ttf;
  const chargedPerSec = effectiveChargedCasts / ttf;

  const effectivePartyMult = computePartyPowerMultiplier(fastPerSec, chargedPerSec, ctx.partyPower);
  const chargedDmg = chargedDmgBase * effectivePartyMult;
  const tdo = effectiveFastCasts * fastDmg + effectiveChargedCasts * chargedDmg;
  const dps = tdo / ttf;
  const edps = tdo / (ttf + BATTLE.avgLifeOverheadSeconds);
  const rates = {
    dps,
    fastPerSec,
    chargedPerSec,
    energyFromDamage: dmgEnergy / ttf,
  };

  return {
    fastDmg,
    chargedDmgBase,
    chargedDmg,
    effectivePartyMult,
    fastEff,
    chargedEff,
    fastSTAB,
    chargedSTAB,
    fastWeather,
    chargedWeather,
    fastMega,
    chargedMega,
    boss,
    rates,
    dodgeTimeFraction,
    dps,
    edps,
    ttf,
    tdo,
  };
}

export function evaluate(
  att: AttackerContext,
  fastMove: Move,
  chargedMove: Move,
  bossFast: Move,
  bossCharged: Move,
  ctx: MatchupContext,
  precomputedBoss?: BossPressure
) {
  if (!ctx.shadowEnrage) {
    return evaluateSinglePhase(att, fastMove, chargedMove, bossFast, bossCharged, ctx, precomputedBoss);
  }
  const fEnr = BATTLE.shadowEnrageHpFraction - BATTLE.shadowEnrageEndHpFraction;
  const fNorm = 1 - fEnr;
  const evN = evaluateSinglePhase(
    att,
    fastMove,
    chargedMove,
    bossFast,
    bossCharged,
    { ...ctx, shadowEnrage: false },
    precomputedBoss
  );
  const evE = evaluateSinglePhase(att, fastMove, chargedMove, bossFast, bossCharged, {
    ...ctx,
    bossAtk: ctx.bossAtk * BATTLE.shadowEnrageAtkMult,
    bossDef: ctx.bossDef * BATTLE.shadowEnrageDefMult,
    shadowEnrage: false,
  });

  const dps = 1 / (fNorm / Math.max(evN.dps, 1e-6) + fEnr / Math.max(evE.dps, 1e-6));
  const edps = 1 / (fNorm / Math.max(evN.edps, 1e-6) + fEnr / Math.max(evE.edps, 1e-6));
  const tdo = 1 / (fNorm / Math.max(evN.tdo, 1e-6) + fEnr / Math.max(evE.tdo, 1e-6));
  const ttf = tdo / Math.max(dps, 1e-6);
  const wN = (fNorm / Math.max(evN.dps, 1e-6)) * dps;
  const wE = 1 - wN;

  return {
    ...evN,
    effectivePartyMult: wN * evN.effectivePartyMult + wE * evE.effectivePartyMult,
    dodgeTimeFraction: wN * evN.dodgeTimeFraction + wE * evE.dodgeTimeFraction,
    boss: {
      ...evN.boss,
      dps: wN * evN.boss.dps + wE * evE.boss.dps,
    },
    rates: {
      dps,
      fastPerSec: wN * evN.rates.fastPerSec + wE * evE.rates.fastPerSec,
      chargedPerSec: wN * evN.rates.chargedPerSec + wE * evE.rates.chargedPerSec,
      energyFromDamage: wN * evN.rates.energyFromDamage + wE * evE.rates.energyFromDamage,
    },
    dps,
    edps,
    ttf,
    tdo,
  };
}

export function attackerContext(
  pokemon: Pokemon,
  level: number,
  ivs: [number, number, number],
  shadow: boolean,
  defMult: number
): AttackerContext {
  const cpm = getCPM(level);
  const clampIv = (v: number) => (Number.isFinite(v) ? Math.min(15, Math.max(0, v)) : 0);
  const safeDefMult = Number.isFinite(defMult) && defMult > 0 ? defMult : 1;
  let atkStat = (pokemon.atk + clampIv(ivs[0])) * cpm;
  let defStat = (pokemon.def + clampIv(ivs[1])) * cpm * safeDefMult;
  if (shadow) {
    atkStat *= BATTLE.shadowAtkMult;
    defStat *= BATTLE.shadowDefMult;
  }
  const hp = Math.max(10, Math.floor((pokemon.sta + clampIv(ivs[2])) * cpm));
  return { pokemon, atkStat, defStat, hp };
}

export function matchupContext(config: BattleConfig, defender: Pokemon): MatchupContext {
  const tier = getRaidTierInfo(config.raidTier, config.customHp);
  const defTypes: PokemonType[] = [config.defType1];
  if (config.defType2 && config.defType2 !== config.defType1) defTypes.push(config.defType2);
  const adventureAtkMult = config.adventureEffect === 'blade' ? 1.1 : 1;
  const safeFriendship = Number.isFinite(config.friendship) ? Math.min(1.5, Math.max(1, config.friendship)) : 1;
  const safeMegaAlly = Number.isFinite(config.megaAllyBoost) ? Math.min(1.5, Math.max(1, config.megaAllyBoost)) : 1;
  const safePartyPower = normalizePartyPower(config.partyPower);
  return {
    bossAtk: (defender.atk + 15) * tier.cpm * (config.bossShadow ? BATTLE.shadowAtkMult : 1),
    bossDef: (defender.def + 15) * tier.cpm,
    defTypes,
    weather: config.weather,
    dodging: Number.isFinite(config.dodgeBoss) && config.dodgeBoss > 0 && config.dodgeBoss < 1,
    sharedAtkMult: safeFriendship * adventureAtkMult,
    megaAllyBoost: safeMegaAlly,
    partyPower: safePartyPower,
    shadowEnrage: Boolean(config.bossShadow && !config.bossShadowSubdued && config.raidTier !== '1'),
  };
}

export const adventureDefMult = (config: BattleConfig) => (config.adventureEffect === 'bash' ? 1.1 : 1);
