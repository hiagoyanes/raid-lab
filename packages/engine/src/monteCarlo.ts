// Deterministic seeded Monte Carlo discrete Raid Battle simulator (Overlay G).
// Pure module: zero DOM, network, or Node APIs. Runs identically in Vitest and Web Workers.
import { adventureDefMult, attackerContext, matchupContext } from './battleModel';
import { MOVES_MAP, POKEMON_MAP } from './gameData';
import { getMegaMultiplier, getWeatherMultiplier, isMegaOrPrimal } from './modifiers';
import { BATTLE, getRaidTierInfo } from './raidTiers';
import { computeDamage } from './stats';
import { getEffectiveness, getSTAB } from './typeChart';
import type { BattleConfig, Move, Pokemon } from './types';

export interface MonteCarloRosterSlot {
  pokemonId: string;
  level: number;
  ivs: [number, number, number];
  fastMoveId: string;
  chargedMoveId: string;
  isShadow: boolean;
}

export interface MonteCarloTrainerRoster {
  roster: readonly MonteCarloRosterSlot[];
}

export interface MonteCarloScenario {
  config: BattleConfig;
  /** Optional heterogeneous rosters (1..6 Pokémon per trainer). Defaults to identical copies of config attacker. */
  trainers?: readonly MonteCarloTrainerRoster[];
  /** Number of trainers when `trainers` is omitted (1..20). */
  trainerCount?: number;
  /** Number of Monte Carlo runs (clamped 1..1000, default 200). */
  runs?: number;
  /** Optional deterministic uint32 seed. Derived from scenario hash when omitted. */
  seed?: number;
  /** Model Shadow Raid Enrage (+80% ATK, 3x DEF at <=60% HP). Defaults to config.bossShadow. */
  shadowEnrage?: boolean;
  /** Purified Gems applied during Shadow Enrage (8 subdues enrage). */
  purifiedGemsUsed?: number;
  /** Optional Super Mega shields count (community-measured: reduces damage until broken). */
  superMegaShields?: number;
}

export interface QuantileStats {
  p10: number;
  p50: number;
  p90: number;
  mean: number;
}

export type MonteCarloVerdict = 'comfortable_win' | 'close_win' | 'coinflip' | 'unlikely' | 'loss';

export interface MonteCarloResult {
  runs: number;
  wins: number;
  seed: number;
  trainerCount: number;
  winRate: number;
  /** Remaining timer quantiles computed strictly over winning runs (zeros when wins === 0). */
  timeRemaining: QuantileStats;
  timeToWin: QuantileStats;
  avgFaintsPerTrainer: number;
  avgRelobbiesPerTrainer: number;
  /** Pokébattler-compatible continuous estimated trainers needed. */
  estimator: number;
  verdict: MonteCarloVerdict;
}

/** 32-bit FNV-1a hash for deterministic seed derivation. */
export function hashSeed(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Fast, reproducible mulberry32 PRNG returning values in [0, 1). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CompiledSlot {
  isMega: boolean;
  maxHp: number;
  fastDmg: number;
  chargedDmg: number;
  fastDmgEnraged: number;
  chargedDmgEnraged: number;
  fastEnergy: number;
  chargedEnergy: number;
  fastDurMs: number;
  chargedDurMs: number;
  fastHitMs: number;
  chargedHitMs: number;
  bossFastDmg: number;
  bossChargedDmg: number;
  bossFastDmgEnraged: number;
  bossChargedDmgEnraged: number;
}

interface TrainerState {
  slots: readonly CompiledSlot[];
  slotIndex: number;
  hp: number;
  energy: number;
  nextActionMs: number;
  pendingHitMs: number;
  pendingDmg: number;
  pendingDmgEnraged: number;
  pendingIsFast: boolean;
  pendingFastEnergy: number;
  faints: number;
  relobbies: number;
  partyPowerReady: boolean;
  /** Official Super Mega rule: each trainer can break at most 1 shield (with a Mega/Primal). */
  brokeShield: boolean;
}

const MAX_EVENTS_PER_RUN = 20_000;
const INF_MS = 1_000_000_000;

function toMs(sec: number, minMs = 500): number {
  const ms = Math.round((Number.isFinite(sec) ? sec : minMs / 1000) * 1000);
  return Math.max(minMs, ms);
}

function hitDelayMs(move: Move, durMs: number): number {
  const start =
    typeof move.damageWindowStart === 'number' && Number.isFinite(move.damageWindowStart)
      ? Math.round(move.damageWindowStart * 1000)
      : Math.round(durMs * 0.6);
  return Math.min(durMs, Math.max(100, start));
}

function compileSlot(
  slot: MonteCarloRosterSlot,
  config: BattleConfig,
  defender: Pokemon,
  bossFast: Move,
  bossCharged: Move
): CompiledSlot | null {
  const pokemon = POKEMON_MAP[slot.pokemonId];
  const fast = MOVES_MAP[slot.fastMoveId];
  const charged = MOVES_MAP[slot.chargedMoveId];
  if (!pokemon || !fast || !charged) return null;

  const att = attackerContext(pokemon, slot.level, slot.ivs, slot.isShadow, adventureDefMult(config));
  const ctx = matchupContext(config, defender);
  const fastMult =
    getSTAB(fast.type, pokemon.types) *
    getEffectiveness(fast.type, ctx.defTypes) *
    getWeatherMultiplier(fast.type, ctx.weather) *
    getMegaMultiplier(fast.type, pokemon, ctx.megaAllyBoost) *
    ctx.sharedAtkMult;
  const chargedMult =
    getSTAB(charged.type, pokemon.types) *
    getEffectiveness(charged.type, ctx.defTypes) *
    getWeatherMultiplier(charged.type, ctx.weather) *
    getMegaMultiplier(charged.type, pokemon, ctx.megaAllyBoost) *
    ctx.sharedAtkMult;

  const fastDurMs = toMs(fast.duration, 500);
  const chargedDurMs = toMs(charged.duration, 500);
  const bossFastMult =
    getSTAB(bossFast.type, ctx.defTypes) *
    getEffectiveness(bossFast.type, pokemon.types) *
    getWeatherMultiplier(bossFast.type, ctx.weather);
  const bossChargedMult =
    getSTAB(bossCharged.type, ctx.defTypes) *
    getEffectiveness(bossCharged.type, pokemon.types) *
    getWeatherMultiplier(bossCharged.type, ctx.weather) *
    (ctx.dodging ? BATTLE.dodgeDamageMult : 1);

  return {
    isMega: isMegaOrPrimal(pokemon),
    maxHp: att.hp,
    fastDmg: computeDamage(fast.power, att.atkStat, ctx.bossDef, fastMult),
    chargedDmg: computeDamage(charged.power, att.atkStat, ctx.bossDef, chargedMult),
    fastDmgEnraged: computeDamage(fast.power, att.atkStat, ctx.bossDef * BATTLE.shadowEnrageDefMult, fastMult),
    chargedDmgEnraged: computeDamage(charged.power, att.atkStat, ctx.bossDef * BATTLE.shadowEnrageDefMult, chargedMult),
    fastEnergy: Math.max(0, fast.energy),
    chargedEnergy: Math.max(1, charged.energy || 50),
    fastDurMs,
    chargedDurMs,
    fastHitMs: hitDelayMs(fast, fastDurMs),
    chargedHitMs: hitDelayMs(charged, chargedDurMs),
    bossFastDmg: computeDamage(bossFast.power, ctx.bossAtk, att.defStat, bossFastMult),
    bossChargedDmg: computeDamage(bossCharged.power, ctx.bossAtk, att.defStat, bossChargedMult),
    bossFastDmgEnraged: computeDamage(
      bossFast.power,
      ctx.bossAtk * BATTLE.shadowEnrageAtkMult,
      att.defStat,
      bossFastMult
    ),
    bossChargedDmgEnraged: computeDamage(
      bossCharged.power,
      ctx.bossAtk * BATTLE.shadowEnrageAtkMult,
      att.defStat,
      bossChargedMult
    ),
  };
}

function quantiles(values: number[]): QuantileStats {
  if (values.length === 0) return { p10: 0, p50: 0, p90: 0, mean: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * q)))];
  const mean = sorted.reduce((acc, v) => acc + v, 0) / sorted.length;
  return { p10: pick(0.1), p50: pick(0.5), p90: pick(0.9), mean };
}

function classifyVerdict(winRate: number, p10Remaining: number): MonteCarloVerdict {
  if (winRate >= 0.9 && p10Remaining >= 15) return 'comfortable_win';
  if (winRate >= 0.7) return 'close_win';
  if (winRate >= 0.35) return 'coinflip';
  if (winRate > 0) return 'unlikely';
  return 'loss';
}

export function simulateRaidMonteCarlo(scenario: MonteCarloScenario): MonteCarloResult | null {
  const { config } = scenario;
  const defender = POKEMON_MAP[config.defenderId];
  const bossFast = MOVES_MAP[config.defFastId];
  const bossCharged = MOVES_MAP[config.defChargedId];
  if (!defender || !bossFast || !bossCharged) return null;

  const tier = getRaidTierInfo(config.raidTier, config.customHp);
  const timerMs = tier.timer * 1000;
  const ctx = matchupContext(config, defender);
  const runs = Math.min(1000, Math.max(1, Math.round(Number.isFinite(scenario.runs) ? scenario.runs! : 200)));

  const defaultSlot: MonteCarloRosterSlot = {
    pokemonId: config.attackerId,
    level: config.atkLevel,
    ivs: [config.atkIV, config.defIV, config.staIV],
    fastMoveId: config.atkFastId,
    chargedMoveId: config.atkChargedId,
    isShadow: config.atkShadow,
  };
  const requestedCount = scenario.trainers?.length ?? scenario.trainerCount ?? 1;
  const trainerCount = Math.min(
    BATTLE.maxTrainers,
    Math.max(1, Math.round(Number.isFinite(requestedCount) ? requestedCount : 1))
  );

  const compiledTrainers: CompiledSlot[][] = [];
  for (let i = 0; i < trainerCount; i++) {
    const rawRoster = scenario.trainers?.[i]?.roster?.slice(0, BATTLE.partySize) ?? [defaultSlot];
    const compiled = rawRoster
      .map((s) => compileSlot(s, config, defender, bossFast, bossCharged))
      .filter((s): s is CompiledSlot => s !== null);
    if (compiled.length === 0) return null;
    compiledTrainers.push(compiled);
  }

  const shadowEnrage = scenario.shadowEnrage ?? Boolean(config.bossShadow && config.raidTier !== '1');
  const purifiedGems = Math.max(
    0,
    Math.round(scenario.purifiedGemsUsed ?? (config.bossShadowSubdued ? BATTLE.shadowPurifiedGemsRequired : 0))
  );
  const initialShields = Math.max(0, Math.round(scenario.superMegaShields ?? 0));
  const seed =
    scenario.seed !== undefined && Number.isFinite(scenario.seed)
      ? scenario.seed >>> 0
      : hashSeed(
          JSON.stringify({
            config,
            trainerCount,
            shadowEnrage,
            purifiedGems,
            initialShields,
            r: scenario.trainers?.length ?? 0,
          })
        );
  const rng = createRng(seed);

  const bossFastDurMs = toMs(bossFast.duration, 500);
  const bossChargedDurMs = toMs(bossCharged.duration, 500);
  const bossFastEnergy = Math.max(0, bossFast.energy);
  const bossChargedEnergy = Math.max(1, bossCharged.energy || 50);
  const swapMs = BATTLE.swapSeconds * 1000;
  const relobbyMs = BATTLE.relobbySeconds * 1000;
  const dodgeMs = ctx.dodging ? BATTLE.dodgeSeconds * 1000 : 0;
  const usePartyPower = ctx.partyPower >= 2 && trainerCount >= 2;
  const enrageThreshold = Math.floor(tier.hp * BATTLE.shadowEnrageHpFraction);
  const enrageEndThreshold = Math.floor(tier.hp * BATTLE.shadowEnrageEndHpFraction);

  let wins = 0;
  let totalFaints = 0;
  let totalRelobbies = 0;
  let totalEstimatorSamples = 0;
  const winRemainingList: number[] = [];
  const ttwList: number[] = [];

  for (let run = 0; run < runs; run++) {
    let bossHp = tier.hp;
    let bossEnergy = 0;
    let bossEnraged = false;
    let bossSubdued = false;
    let shields = initialShields;
    let partyFastCount = 0;
    let nextBossMs = 1500 + Math.floor(rng() * 1000);
    let nowMs = 0;
    let events = 0;

    const trainers: TrainerState[] = compiledTrainers.map((slots) => ({
      slots,
      slotIndex: 0,
      hp: slots[0].maxHp,
      energy: 0,
      nextActionMs: 0,
      pendingHitMs: INF_MS,
      pendingDmg: 0,
      pendingDmgEnraged: 0,
      pendingIsFast: false,
      pendingFastEnergy: 0,
      faints: 0,
      relobbies: 0,
      partyPowerReady: false,
      brokeShield: false,
    }));

    while (bossHp > 0 && nowMs < timerMs && events++ < MAX_EVENTS_PER_RUN) {
      let nextMs = Math.min(timerMs, nextBossMs);
      for (const tr of trainers) {
        if (tr.nextActionMs < nextMs) nextMs = tr.nextActionMs;
        if (tr.pendingHitMs < nextMs) nextMs = tr.pendingHitMs;
      }
      nowMs = nextMs;
      if (nowMs >= timerMs) break;

      // 1. Resolve boss attack first (fainting cancels simultaneous pending hits).
      if (nowMs === nextBossMs) {
        const useCharged = bossEnergy >= bossChargedEnergy && rng() < BATTLE.bossChargedChance;
        if (useCharged) {
          bossEnergy = Math.max(0, bossEnergy - bossChargedEnergy);
        } else {
          bossEnergy = Math.min(100, bossEnergy + bossFastEnergy);
        }
        const dur = useCharged ? bossChargedDurMs : bossFastDurMs;
        nextBossMs = nowMs + dur + 1500 + Math.floor(rng() * 1000);

        for (const tr of trainers) {
          if (tr.hp <= 0) continue;
          const slot = tr.slots[tr.slotIndex];
          const dmg = useCharged
            ? bossEnraged
              ? slot.bossChargedDmgEnraged
              : slot.bossChargedDmg
            : bossEnraged
              ? slot.bossFastDmgEnraged
              : slot.bossFastDmg;
          tr.hp -= dmg;
          if (useCharged && dodgeMs > 0) tr.nextActionMs += dodgeMs;
          if (tr.hp <= 0) {
            tr.faints++;
            tr.energy = 0;
            tr.pendingHitMs = INF_MS;
            const partyPos = tr.faints % BATTLE.partySize;
            tr.slotIndex = tr.faints % tr.slots.length;
            tr.hp = tr.slots[tr.slotIndex].maxHp;
            if (partyPos === 0) {
              tr.relobbies++;
              tr.nextActionMs = nowMs + relobbyMs;
            } else {
              tr.nextActionMs = nowMs + swapMs;
            }
          } else {
            tr.energy = Math.min(100, tr.energy + Math.floor(dmg * BATTLE.energyPerHpLost));
          }
        }
      }

      // 2. Resolve trainer pending damage hits.
      for (const tr of trainers) {
        if (tr.pendingHitMs === nowMs) {
          tr.pendingHitMs = INF_MS;
          const baseDmg = bossEnraged ? tr.pendingDmgEnraged : tr.pendingDmg;
          const shieldScale = shields > 0 ? 0.5 : 1;
          const dealt = Math.max(1, Math.floor(baseDmg * shieldScale));
          bossHp = Math.max(0, bossHp - dealt);
          bossEnergy = Math.min(100, bossEnergy + Math.floor(dealt * BATTLE.energyPerHpLost));
          // Official Super Mega rule: only an active Mega/Primal Charged Attack breaks a shield, max 1 per trainer.
          if (shields > 0 && !tr.pendingIsFast && tr.slots[tr.slotIndex].isMega && !tr.brokeShield) {
            shields--;
            tr.brokeShield = true;
          }
          if (tr.pendingIsFast) {
            tr.energy = Math.min(100, tr.energy + tr.pendingFastEnergy);
            if (usePartyPower) {
              partyFastCount++;
              if (partyFastCount >= BATTLE.partyPowerFastMoves) {
                partyFastCount = 0;
                for (const mate of trainers) mate.partyPowerReady = true;
              }
            }
          }
          if (shadowEnrage && !bossSubdued && bossHp > 0) {
            if (!bossEnraged && bossHp <= enrageThreshold && bossHp > enrageEndThreshold) {
              if (purifiedGems >= BATTLE.shadowPurifiedGemsRequired) {
                bossSubdued = true;
              } else {
                bossEnraged = true;
              }
            } else if (bossEnraged && bossHp <= enrageEndThreshold) {
              bossEnraged = false;
              bossSubdued = true;
            }
          }
          if (bossHp === 0) break;
        }
      }
      if (bossHp === 0) break;

      // 3. Queue next trainer actions.
      for (const tr of trainers) {
        if (tr.nextActionMs === nowMs) {
          const slot = tr.slots[tr.slotIndex];
          if (tr.energy >= slot.chargedEnergy) {
            tr.energy -= slot.chargedEnergy;
            const ppMult = tr.partyPowerReady ? 2 : 1;
            tr.partyPowerReady = false;
            tr.pendingDmg = slot.chargedDmg * ppMult;
            tr.pendingDmgEnraged = slot.chargedDmgEnraged * ppMult;
            tr.pendingHitMs = nowMs + slot.chargedHitMs;
            tr.pendingIsFast = false;
            tr.pendingFastEnergy = 0;
            tr.nextActionMs = nowMs + slot.chargedDurMs;
          } else {
            tr.pendingDmg = slot.fastDmg;
            tr.pendingDmgEnraged = slot.fastDmgEnraged;
            tr.pendingHitMs = nowMs + slot.fastHitMs;
            tr.pendingIsFast = true;
            tr.pendingFastEnergy = slot.fastEnergy;
            tr.nextActionMs = nowMs + slot.fastDurMs;
          }
        }
      }
    }

    const won = bossHp === 0 && nowMs <= timerMs;
    const elapsedSec = nowMs / 1000;
    const damageDealt = Math.max(1, tier.hp - bossHp);
    const estTrainers = won ? (trainerCount * elapsedSec) / tier.timer : (trainerCount * tier.hp) / damageDealt;
    totalEstimatorSamples += estTrainers;
    if (won) {
      wins++;
      winRemainingList.push(Math.max(0, tier.timer - elapsedSec));
    }
    ttwList.push(won ? elapsedSec : (tier.timer * tier.hp) / damageDealt);
    for (const tr of trainers) {
      totalFaints += tr.faints;
      totalRelobbies += tr.relobbies;
    }
  }

  const timeRemaining = quantiles(winRemainingList);
  const timeToWin = quantiles(ttwList);
  const winRate = wins / runs;

  return {
    runs,
    wins,
    seed,
    trainerCount,
    winRate,
    timeRemaining,
    timeToWin,
    avgFaintsPerTrainer: totalFaints / (runs * trainerCount),
    avgRelobbiesPerTrainer: totalRelobbies / (runs * trainerCount),
    estimator: totalEstimatorSamples / runs,
    verdict: classifyVerdict(winRate, timeRemaining.p10),
  };
}
