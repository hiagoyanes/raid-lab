// Raid tier stats and the battle constants shared by the model.
import type { RaidTier } from './types';

export interface RaidTierInfo {
  /** Boss HP. */
  hp: number;
  /** Boss CP multiplier (raid bosses use 15/15/15 IVs). */
  cpm: number;
  /** Battle timer in seconds. */
  timer: number;
}

// Boss HP, CPM and timers are server-side (not in the game master); these are
// the values the community has measured. Tier 7 (Super Mega) HP is unverified.
export const RAID_TIERS: Record<Exclude<RaidTier, 'custom'>, RaidTierInfo> = {
  '1': { hp: 600, cpm: 0.5974, timer: 180 },
  '3': { hp: 3600, cpm: 0.73, timer: 180 },
  '4': { hp: 9000, cpm: 0.79, timer: 300 },
  '5': { hp: 15000, cpm: 0.79, timer: 300 },
  '6': { hp: 22500, cpm: 0.79, timer: 300 },
  '7': { hp: 25000, cpm: 0.79, timer: 300 },
};

export function getRaidTierInfo(tier: RaidTier, customHp: number): RaidTierInfo {
  if (tier === 'custom') {
    if (!Number.isFinite(customHp) || customHp === 0) {
      return { hp: 25000, cpm: 0.79, timer: 300 };
    }
    return { hp: Math.max(100, Math.round(customHp)), cpm: 0.79, timer: 300 };
  }
  return RAID_TIERS[tier] ?? RAID_TIERS['5'];
}

export function getRaidBossHp(tier: RaidTier, customHp: number): number {
  return getRaidTierInfo(tier, customHp).hp;
}

// ---------------------------------------------------------------------------
// Battle constants (game master BATTLE_SETTINGS unless noted)
// ---------------------------------------------------------------------------

export const BATTLE = {
  /** enemyAttackInterval is 1.5s; bosses wait 1.5–2.5s between moves, 2.0s on average. */
  bossAttackDelay: 2.0,
  /** Chance the boss uses its charged move when it can (it has spare energy all raid long). */
  bossChargedChance: 0.5,
  /** energyDeltaPerHealthLost */
  energyPerHpLost: 0.5,
  /** dodgeDurationMs */
  dodgeSeconds: 0.5,
  /** 1 - dodgeDamageReductionPercent */
  dodgeDamageMult: 0.25,
  /** swapDurationMs: switching to the next Pokémon after a faint. */
  swapSeconds: 1,
  /** Rejoining the lobby after the whole party of 6 has fainted (measured, not in the GM). */
  relobbySeconds: 10,
  /** Average swap + relobby downtime per attacker life: (5 * 1s + 10s) / 6 = 2.5s (community-measured). */
  avgLifeOverheadSeconds: ((6 - 1) * 1 + 10) / 6,
  /** Total party Fast Attacks required to charge Party Power (community-measured: 18 total). */
  partyPowerFastMoves: 18,
  /** Shadow Raid Enrage parameters (community-measured: triggers at <= 60% HP until 15% HP or 8 Purified Gems). */
  shadowEnrageHpFraction: 0.6,
  /** Shadow Raid Enrage automatically ends when the boss reaches 15% HP (community-measured). */
  shadowEnrageEndHpFraction: 0.15,
  shadowEnrageAtkMult: 1.8,
  shadowEnrageDefMult: 3.0,
  shadowPurifiedGemsRequired: 8,
  partySize: 6,
  maxTrainers: 20,
  shadowAtkMult: 1.2,
  shadowDefMult: 0.8333333,
} as const;
