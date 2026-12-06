import { describe, expect, it } from 'vitest';
import { POKEMON_MAP } from './gameData';
import { buildWeeklyActionPlan, classifyRaidPassVerdict } from './weeklyPlan';

describe('weeklyPlan pure engine', () => {
  it('classifies bosses into premium, free_daily, and dex_only pass verdicts', () => {
    expect(classifyRaidPassVerdict(POKEMON_MAP.mewtwo, '5', false)).toBe('premium');
    expect(classifyRaidPassVerdict(POKEMON_MAP.rayquaza_mega, '6', false)).toBe('premium');
    expect(classifyRaidPassVerdict(POKEMON_MAP.deoxys_defense, '5', false)).toBe('free_daily');
    expect(classifyRaidPassVerdict(POKEMON_MAP.slowbro_mega, '4', false)).toBe('free_daily');
    expect(classifyRaidPassVerdict(POKEMON_MAP.pikachu, '1', false)).toBe('dex_only');
  });

  it('builds a 1-click weekly counter Search String for active high-tier bosses', () => {
    const plan = buildWeeklyActionPlan(
      [
        { pokemon: POKEMON_MAP.mewtwo, raidTierCode: '5', isShadow: false },
        { pokemon: POKEMON_MAP.houndoom_mega, raidTierCode: '4', isShadow: false },
      ],
      'pt'
    );
    expect(plan.bosses).toHaveLength(2);
    expect(plan.topCounterIds.length).toBeGreaterThan(0);
    expect(plan.weeklySearchString).toMatch(/^\d+(,\d+)*$/);
  }, 15_000);

  it('handles empty weekly rotations cleanly', () => {
    const empty = buildWeeklyActionPlan([], 'en');
    expect(empty.bosses).toEqual([]);
    expect(empty.weeklySearchString).toBe('');
  });
});
