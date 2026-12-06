import { describe, expect, it } from 'vitest';
import { POKEMON_MAP } from './gameData';
import { evaluatePvpSpread, rankPvpSpread } from './pvpRank';

describe('pvpRank', () => {
  it('ranks 15/15/15 as Rank 1 in Master League', () => {
    const groudon = POKEMON_MAP['groudon'];
    const res = rankPvpSpread(groudon, 15, 15, 15, 'master', 50, 0);
    expect(res.rank).toBe(1);
    expect(res.totalSpreads).toBe(4096);
    expect(res.percentOfMax).toBeCloseTo(100, 3);
    expect(res.spread.level).toBe(50);
  });

  it('finds low-attack high-bulk Rank 1 spreads in Great League (1500 CP cap)', () => {
    const azumarill = POKEMON_MAP['azumarill'];
    const hundo = rankPvpSpread(azumarill, 15, 15, 15, 'great', 50, 0);
    expect(hundo.spread.cp).toBeLessThanOrEqual(1500);
    expect(hundo.bestSpread.cp).toBeLessThanOrEqual(1500);
    expect(hundo.bestSpread.atkIV).toBeLessThan(5);
    expect(hundo.rank).toBeGreaterThan(100);
    expect(hundo.percentOfMax).toBeLessThan(100);
  });

  it('respects IV floor (e.g. raid/egg floor 10 = 216 spreads)', () => {
    const swampert = POKEMON_MAP['swampert'];
    const res = rankPvpSpread(swampert, 10, 15, 15, 'ultra', 50, 10);
    expect(res.totalSpreads).toBe(216);
    expect(res.spread.cp).toBeLessThanOrEqual(2500);
    expect(res.rank).toBeGreaterThanOrEqual(1);
  });

  it('clamps to level 1 when even level 1 exceeds cap', () => {
    const slaking = POKEMON_MAP['slaking'];
    const res = evaluatePvpSpread(slaking, 15, 15, 15, 10, 50);
    expect(res.level).toBe(1);
  });

  it('returns sorted Top 30 PvP IV spreads with IV% and Stat Prod% respecting IV floor', () => {
    const azumarill = POKEMON_MAP['azumarill'];
    const wild = rankPvpSpread(azumarill, 0, 15, 15, 'great', 50, 0);
    expect(wild.topSpreads).toHaveLength(30);
    expect(wild.topSpreads[0].rank).toBe(1);
    expect(wild.topSpreads[0].percentOfMax).toBeCloseTo(100, 3);
    expect(wild.topSpreads[0].statProduct).toBeCloseTo(wild.bestSpread.statProduct, 3);
    expect(wild.topSpreads[0].ivPercent).toBeCloseTo(
      ((wild.topSpreads[0].atkIV + wild.topSpreads[0].defIV + wild.topSpreads[0].staIV) / 45) * 100,
      3
    );
    for (let i = 1; i < wild.topSpreads.length; i++) {
      expect(wild.topSpreads[i - 1].statProduct).toBeGreaterThanOrEqual(wild.topSpreads[i].statProduct);
    }

    const lucky = rankPvpSpread(azumarill, 12, 15, 15, 'great', 50, 12);
    expect(lucky.topSpreads).toHaveLength(30);
    expect(lucky.topSpreads.every((s) => s.atkIV >= 12 && s.defIV >= 12 && s.staIV >= 12)).toBe(true);

    const highFloor = rankPvpSpread(azumarill, 15, 15, 15, 'great', 50, 14);
    expect(highFloor.totalSpreads).toBe(8);
    expect(highFloor.topSpreads).toHaveLength(8);
  });
});
