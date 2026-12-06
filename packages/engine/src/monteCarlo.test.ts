import { describe, expect, it } from 'vitest';
import { createRng, hashSeed, simulateRaidMonteCarlo } from './monteCarlo';
import { machampVsTyranitar } from './testFixtures';

describe('Monte Carlo deterministic seeded simulator (Overlay G)', () => {
  it('reproduces identical results for the same seed and scenario', () => {
    const scenario = { config: machampVsTyranitar(), trainerCount: 2, runs: 80, seed: 1337 };
    const a = simulateRaidMonteCarlo(scenario)!;
    const b = simulateRaidMonteCarlo(scenario)!;
    expect(a).toEqual(b);
    expect(a.seed).toBe(1337);
    expect(a.runs).toBe(80);
    expect(a.winRate).toBeGreaterThanOrEqual(0);
    expect(a.winRate).toBeLessThanOrEqual(1);
    expect(a.timeRemaining.p10).toBeLessThanOrEqual(a.timeRemaining.p50);
    expect(a.timeRemaining.p50).toBeLessThanOrEqual(a.timeRemaining.p90);
    expect(a.timeToWin.p10).toBeLessThanOrEqual(a.timeToWin.p50);
    expect(a.timeToWin.p50).toBeLessThanOrEqual(a.timeToWin.p90);
  });

  it('produces uniform PRNG values in [0, 1) and deterministic FNV-1a seeds', () => {
    const s1 = hashSeed('raidlab-test');
    const s2 = hashSeed('raidlab-test');
    expect(s1).toBe(s2);
    const rng = createRng(s1);
    for (let i = 0; i < 50; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('supports heterogeneous 6-Pokémon rosters and relobby cycling', () => {
    const roster = [
      {
        pokemonId: 'machamp',
        level: 40,
        ivs: [15, 15, 15] as [number, number, number],
        fastMoveId: 'COUNTER',
        chargedMoveId: 'DYNAMIC_PUNCH',
        isShadow: false,
      },
      {
        pokemonId: 'lucario',
        level: 40,
        ivs: [15, 15, 15] as [number, number, number],
        fastMoveId: 'FORCE_PALM',
        chargedMoveId: 'AURA_SPHERE',
        isShadow: false,
      },
    ];
    const res = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ raidTier: '5' }),
      trainers: [{ roster }, { roster }],
      runs: 60,
      seed: 42,
    })!;
    expect(res.trainerCount).toBe(2);
    expect(res.winRate).toBeGreaterThan(0.5);
    expect(res.estimator).toBeGreaterThan(0);
    expect(res.estimator).toBeLessThan(3);
  });

  it('improves duo clear speed with Party Power enabled', () => {
    const off = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ partyPower: 1 }),
      trainerCount: 2,
      runs: 80,
      seed: 99,
    })!;
    const duo = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ partyPower: 2 }),
      trainerCount: 2,
      runs: 80,
      seed: 99,
    })!;
    expect(duo.timeToWin.mean).toBeLessThan(off.timeToWin.mean);
    expect(duo.estimator).toBeLessThan(off.estimator);
  });

  it('models Shadow Raid Enrage penalty and 8 Purified Gems subduing', () => {
    const enraged = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ bossShadow: true }),
      trainerCount: 2,
      runs: 60,
      seed: 7,
      shadowEnrage: true,
      purifiedGemsUsed: 0,
    })!;
    const subdued = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ bossShadow: true }),
      trainerCount: 2,
      runs: 60,
      seed: 7,
      shadowEnrage: true,
      purifiedGemsUsed: 8,
    })!;
    expect(subdued.timeToWin.mean).toBeLessThan(enraged.timeToWin.mean);
    // Enrage automatically ends at 15% HP, so unsubdued TTW stays well below a permanent 3x DEF multiplier.
    expect(enraged.timeToWin.mean).toBeLessThan(subdued.timeToWin.mean * 2.2);
  });

  it('enforces official Super Mega shield rule (Mega-eligible only, max 1 per trainer)', () => {
    const megaConfig = machampVsTyranitar({
      raidTier: '5',
      attackerId: 'lucario_mega',
      atkFastId: 'FORCE_PALM',
      atkChargedId: 'AURA_SPHERE',
    });
    const nonMegaShielded = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ raidTier: '5' }),
      trainerCount: 2,
      runs: 40,
      seed: 12,
      superMegaShields: 2,
    })!;
    const nonMegaNoShield = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ raidTier: '5' }),
      trainerCount: 2,
      runs: 40,
      seed: 12,
      superMegaShields: 0,
    })!;
    // Non-Mega cannot break shields, so TTW rises substantially (~2x).
    expect(nonMegaShielded.timeToWin.mean).toBeGreaterThan(nonMegaNoShield.timeToWin.mean * 1.5);

    // 2 Mega trainers can break 2 shields (1 each), but cannot break 4 shields (2 remain unbroken).
    const megaTwoShields = simulateRaidMonteCarlo({
      config: megaConfig,
      trainerCount: 2,
      runs: 40,
      seed: 12,
      superMegaShields: 2,
    })!;
    const megaFourShields = simulateRaidMonteCarlo({
      config: megaConfig,
      trainerCount: 2,
      runs: 40,
      seed: 12,
      superMegaShields: 4,
    })!;
    expect(megaFourShields.timeToWin.mean).toBeGreaterThan(megaTwoShields.timeToWin.mean * 1.4);
  });

  it('computes timeRemaining strictly over winning runs and zeroes it when wins === 0', () => {
    const guaranteedLoss = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ raidTier: '6', atkLevel: 20 }),
      trainerCount: 1,
      runs: 20,
      seed: 5,
    })!;
    expect(guaranteedLoss.wins).toBe(0);
    expect(guaranteedLoss.winRate).toBe(0);
    expect(guaranteedLoss.timeRemaining).toEqual({ p10: 0, p50: 0, p90: 0, mean: 0 });
  });

  it('returns null for invalid IDs and stays finite under degenerate inputs', () => {
    expect(simulateRaidMonteCarlo({ config: machampVsTyranitar({ defenderId: 'nope' }) })).toBeNull();
    expect(simulateRaidMonteCarlo({ config: machampVsTyranitar({ attackerId: 'nope' }) })).toBeNull();
    const clamped = simulateRaidMonteCarlo({
      config: machampVsTyranitar({ dodgeBoss: 0.25 }),
      trainerCount: 1,
      runs: 5,
    })!;
    expect(Number.isFinite(clamped.estimator)).toBe(true);
    expect(Number.isFinite(clamped.winRate)).toBe(true);
  });
});
