// Pure real-group Lobby Planner (1-4 trainers) wrapping the seeded Monte Carlo engine.
import { MOVES_MAP, POKEMON_MAP } from './gameData';
import { isMegaOrPrimal, MEGA_ALLY_BOOSTS, WEATHER_CONDITIONS } from './modifiers';
import {
  simulateRaidMonteCarlo,
  type MonteCarloResult,
  type MonteCarloRosterSlot,
  type MonteCarloTrainerRoster,
} from './monteCarlo';
import { BATTLE, getRaidTierInfo } from './raidTiers';
import { MAX_LEVEL, MAX_MEGA_LEVEL, MIN_LEVEL } from './stats';
import type { BattleConfig, RaidTier, SavedTeamPokemon, WeatherCondition } from './types';

export interface LobbyTrainerConfig {
  id: string;
  label: string;
  pokemonId: string;
  level: number;
  fastMoveId: string;
  chargedMoveId: string;
  isShadow: boolean;
  useBox?: boolean;
  /** Embedded snapshot of up to 6 Box slots so shared #l= links reproduce identically across browsers. */
  boxSlots?: MonteCarloRosterSlot[];
}

export const LOBBY_SCHEMA_VERSION = 1;

export interface LobbyPlanConfig {
  schemaVersion?: number;
  bossId: string;
  raidTier: RaidTier;
  customHp: number;
  bossFastId: string;
  bossChargedId: string;
  bossShadow: boolean;
  weather: WeatherCondition;
  friendship: number;
  megaLobbyBoost: 1 | 1.1 | 1.3;
  partyPowerEnabled: boolean;
  purifiedGems: number;
  superMegaShields: number;
  trainers: LobbyTrainerConfig[];
}

export type RelobbyAdvice = 'none' | 'staggered' | 'synchronized';

export interface LobbyPlanResult {
  mc: MonteCarloResult;
  relobbyAdvice: RelobbyAdvice;
  effectivePartySize: number;
  bossName: string;
  tierTimer: number;
}

const ALLOWED_FRIENDSHIP = [1, 1.03, 1.05, 1.07, 1.1, 1.12] as const;
const ALLOWED_TIERS: readonly RaidTier[] = ['1', '3', '4', '5', '6', '7', 'custom'];

/** Build a ready-to-run Duo lobby plan from the current Raid Simulator config. */
export function buildDefaultLobbyPlan(config: BattleConfig): LobbyPlanConfig {
  const megaBoost = (MEGA_ALLY_BOOSTS as readonly number[]).includes(config.megaAllyBoost)
    ? (config.megaAllyBoost as 1 | 1.1 | 1.3)
    : 1;
  return {
    schemaVersion: LOBBY_SCHEMA_VERSION,
    bossId: config.defenderId,
    raidTier: config.raidTier,
    customHp: config.customHp,
    bossFastId: config.defFastId,
    bossChargedId: config.defChargedId,
    bossShadow: config.bossShadow,
    weather: config.weather,
    friendship: config.friendship,
    megaLobbyBoost: megaBoost,
    partyPowerEnabled: true,
    purifiedGems: config.bossShadow ? BATTLE.shadowPurifiedGemsRequired : 0,
    superMegaShields: config.raidTier === '7' ? 4 : 0,
    trainers: [
      {
        id: 't1',
        label: 'P1',
        pokemonId: config.attackerId,
        level: config.atkLevel,
        fastMoveId: config.atkFastId,
        chargedMoveId: config.atkChargedId,
        isShadow: config.atkShadow,
        useBox: false,
      },
      {
        id: 't2',
        label: 'P2',
        pokemonId: config.attackerId,
        level: Math.min(config.atkLevel, 35),
        fastMoveId: config.atkFastId,
        chargedMoveId: config.atkChargedId,
        isShadow: false,
        useBox: false,
      },
    ],
  };
}

function snapLevel(lv: number, fallback: number, pokemonId?: string): number {
  const pokemon = pokemonId ? POKEMON_MAP[pokemonId] : undefined;
  const maxLevel = pokemon && isMegaOrPrimal(pokemon) ? MAX_MEGA_LEVEL : MAX_LEVEL;
  if (!Number.isFinite(lv)) return Math.min(maxLevel, fallback);
  return Math.round(Math.min(maxLevel, Math.max(MIN_LEVEL, lv)) * 2) / 2;
}

function clampIv(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 15;
  return Math.min(15, Math.max(0, Math.round(v)));
}

/** Convert up to 6 saved Box entries into a portable MonteCarloRosterSlot snapshot. */
export function savedTeamToBoxSlots(savedTeam: readonly SavedTeamPokemon[]): MonteCarloRosterSlot[] {
  return savedTeam.slice(0, BATTLE.partySize).map((m) => ({
    pokemonId: m.pokemonId,
    level: snapLevel(m.level, 40, m.pokemonId),
    ivs: [clampIv(m.atkIV), clampIv(m.defIV), clampIv(m.staIV)],
    fastMoveId: m.fastMoveId,
    chargedMoveId: m.chargedMoveId,
    isShadow: Boolean(m.isShadow),
  }));
}

function sanitizeBoxSlots(raw: unknown): MonteCarloRosterSlot[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const clean: MonteCarloRosterSlot[] = [];
  for (const item of raw.slice(0, BATTLE.partySize)) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (
      typeof s.pokemonId !== 'string' ||
      !Object.hasOwn(POKEMON_MAP, s.pokemonId) ||
      typeof s.fastMoveId !== 'string' ||
      !Object.hasOwn(MOVES_MAP, s.fastMoveId) ||
      typeof s.chargedMoveId !== 'string' ||
      !Object.hasOwn(MOVES_MAP, s.chargedMoveId)
    ) {
      continue;
    }
    const rawIvs = Array.isArray(s.ivs) ? s.ivs : [];
    clean.push({
      pokemonId: s.pokemonId,
      level: snapLevel(typeof s.level === 'number' ? s.level : 40, 40, s.pokemonId),
      ivs: [clampIv(rawIvs[0]), clampIv(rawIvs[1]), clampIv(rawIvs[2])],
      fastMoveId: s.fastMoveId,
      chargedMoveId: s.chargedMoveId,
      isShadow: typeof s.isShadow === 'boolean' ? s.isShadow : false,
    });
  }
  return clean.length > 0 ? clean : undefined;
}

/** Sanitize untrusted LobbyPlanConfig from URL hashes or storage (D6.03). */
export function sanitizeLobbyPlan(input: unknown, fallback: LobbyPlanConfig): LobbyPlanConfig {
  if (!input || typeof input !== 'object') return fallback;
  const src = input as Record<string, unknown>;
  const bossId =
    typeof src.bossId === 'string' && Object.hasOwn(POKEMON_MAP, src.bossId) ? src.bossId : fallback.bossId;
  const bossFastId =
    typeof src.bossFastId === 'string' && Object.hasOwn(MOVES_MAP, src.bossFastId)
      ? src.bossFastId
      : fallback.bossFastId;
  const bossChargedId =
    typeof src.bossChargedId === 'string' && Object.hasOwn(MOVES_MAP, src.bossChargedId)
      ? src.bossChargedId
      : fallback.bossChargedId;
  const raidTier = ALLOWED_TIERS.includes(src.raidTier as RaidTier) ? (src.raidTier as RaidTier) : fallback.raidTier;
  const customHp =
    typeof src.customHp === 'number' && Number.isFinite(src.customHp)
      ? getRaidTierInfo('custom', src.customHp).hp
      : fallback.customHp;
  const bossShadow = typeof src.bossShadow === 'boolean' ? src.bossShadow : fallback.bossShadow;
  const weather = WEATHER_CONDITIONS.includes(src.weather as WeatherCondition)
    ? (src.weather as WeatherCondition)
    : fallback.weather;
  const rawFriendship = src.friendship;
  const friendship =
    typeof rawFriendship === 'number'
      ? (ALLOWED_FRIENDSHIP.find((v) => Math.abs(v - rawFriendship) < 1e-6) ?? fallback.friendship)
      : fallback.friendship;
  const megaLobbyBoost =
    typeof src.megaLobbyBoost === 'number' && (MEGA_ALLY_BOOSTS as readonly number[]).includes(src.megaLobbyBoost)
      ? (src.megaLobbyBoost as 1 | 1.1 | 1.3)
      : fallback.megaLobbyBoost;
  const partyPowerEnabled =
    typeof src.partyPowerEnabled === 'boolean' ? src.partyPowerEnabled : fallback.partyPowerEnabled;
  const purifiedGems =
    typeof src.purifiedGems === 'number' && Number.isFinite(src.purifiedGems)
      ? Math.min(10, Math.max(0, Math.round(src.purifiedGems)))
      : fallback.purifiedGems;
  const superMegaShields =
    typeof src.superMegaShields === 'number' && Number.isFinite(src.superMegaShields)
      ? Math.min(12, Math.max(0, Math.round(src.superMegaShields)))
      : fallback.superMegaShields;

  const rawTrainers = Array.isArray(src.trainers) ? src.trainers.slice(0, 4) : [];
  const defaultTrainer = fallback.trainers[0];
  const trainers: LobbyTrainerConfig[] = rawTrainers
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, idx) => {
      const pokemonId =
        typeof item.pokemonId === 'string' && Object.hasOwn(POKEMON_MAP, item.pokemonId)
          ? item.pokemonId
          : defaultTrainer.pokemonId;
      const fastMoveId =
        typeof item.fastMoveId === 'string' && Object.hasOwn(MOVES_MAP, item.fastMoveId)
          ? item.fastMoveId
          : defaultTrainer.fastMoveId;
      const chargedMoveId =
        typeof item.chargedMoveId === 'string' && Object.hasOwn(MOVES_MAP, item.chargedMoveId)
          ? item.chargedMoveId
          : defaultTrainer.chargedMoveId;
      const label =
        typeof item.label === 'string' && item.label.trim().length > 0 ? item.label.trim().slice(0, 24) : `P${idx + 1}`;
      const useBox = typeof item.useBox === 'boolean' ? item.useBox : false;
      const boxSlots = useBox ? sanitizeBoxSlots(item.boxSlots) : undefined;
      return {
        id: `t${idx + 1}`,
        label,
        pokemonId,
        level: snapLevel(
          typeof item.level === 'number' ? item.level : defaultTrainer.level,
          defaultTrainer.level,
          pokemonId
        ),
        fastMoveId,
        chargedMoveId,
        isShadow: typeof item.isShadow === 'boolean' ? item.isShadow : false,
        useBox,
        ...(boxSlots ? { boxSlots } : {}),
      };
    });

  return {
    schemaVersion: LOBBY_SCHEMA_VERSION,
    bossId,
    raidTier,
    customHp,
    bossFastId,
    bossChargedId,
    bossShadow,
    weather,
    friendship,
    megaLobbyBoost,
    partyPowerEnabled,
    purifiedGems,
    superMegaShields,
    trainers: trainers.length > 0 ? trainers : fallback.trainers,
  };
}

function toTrainerRoster(trainer: LobbyTrainerConfig, savedTeam?: SavedTeamPokemon[]): MonteCarloTrainerRoster {
  if (trainer.useBox && trainer.boxSlots && trainer.boxSlots.length > 0) {
    return { roster: trainer.boxSlots.slice(0, BATTLE.partySize) };
  }
  if (trainer.useBox && savedTeam && savedTeam.length > 0) {
    return { roster: savedTeamToBoxSlots(savedTeam) };
  }
  return {
    roster: [
      {
        pokemonId: trainer.pokemonId,
        level: trainer.level,
        ivs: [15, 15, 15],
        fastMoveId: trainer.fastMoveId,
        chargedMoveId: trainer.chargedMoveId,
        isShadow: trainer.isShadow,
      },
    ],
  };
}

/** Run seeded Monte Carlo simulation for a real 1-4 trainer lobby plan. */
export function simulateLobbyPlan(
  plan: LobbyPlanConfig,
  options: { savedTeam?: SavedTeamPokemon[]; runs?: number; seed?: number } = {}
): LobbyPlanResult | null {
  const boss = POKEMON_MAP[plan.bossId];
  if (!boss || plan.trainers.length === 0) return null;

  const trainerCount = Math.min(4, Math.max(1, plan.trainers.length));
  const effectivePartySize = plan.partyPowerEnabled && trainerCount >= 2 ? trainerCount : 1;
  const first = plan.trainers[0];
  const simConfig: BattleConfig = {
    attackerId: first.pokemonId,
    defenderId: plan.bossId,
    atkLevel: first.level,
    atkIV: 15,
    defIV: 15,
    staIV: 15,
    atkFastId: first.fastMoveId,
    atkChargedId: first.chargedMoveId,
    atkShadow: first.isShadow,
    defType1: boss.types[0],
    defType2: boss.types[1] ?? '',
    defFastId: plan.bossFastId,
    defChargedId: plan.bossChargedId,
    bossShadow: plan.bossShadow,
    raidTier: plan.raidTier,
    customHp: plan.customHp,
    weather: plan.weather,
    friendship: plan.friendship,
    megaAllyBoost: plan.megaLobbyBoost,
    partyPower: effectivePartySize,
    adventureEffect: 'none',
    dodgeBoss: 1,
  };

  const rosters = plan.trainers.slice(0, trainerCount).map((tr) => toTrainerRoster(tr, options.savedTeam));
  const mc = simulateRaidMonteCarlo({
    config: simConfig,
    trainers: rosters,
    runs: options.runs ?? 160,
    seed: options.seed,
    shadowEnrage: plan.bossShadow,
    purifiedGemsUsed: plan.purifiedGems,
    superMegaShields: plan.superMegaShields,
  });
  if (!mc) return null;

  const relobbyAdvice: RelobbyAdvice =
    mc.avgRelobbiesPerTrainer < 0.35
      ? 'none'
      : trainerCount >= 2 && mc.avgRelobbiesPerTrainer < 1.25
        ? 'staggered'
        : 'synchronized';

  const tier = getRaidTierInfo(plan.raidTier, plan.customHp);
  return {
    mc,
    relobbyAdvice,
    effectivePartySize,
    bossName: boss.name,
    tierTimer: tier.timer,
  };
}
