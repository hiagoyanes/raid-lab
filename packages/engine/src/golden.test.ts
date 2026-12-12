import { it, expect } from 'vitest';
import { computePartyPowerMultiplier, megaScenario, soloTimeline } from './battleModel';
import { POKEMON_MAP } from './gameData';
import { computeDamage, getCPM } from './stats';
import { getWeatherMultiplier } from './modifiers';
import { auditMaxChargerSpeed } from './maxStudio';
import { rankAttackerMovesets } from './rankings';
import { machampVsTyranitar } from './testFixtures';
import { BATTLE } from './raidTiers';
// Fixed reference inputs. Community thresholds and Game Master constants: docs/dps-model.md.
it.each([
  [1, 1],
  [2, 1 + 1 / 3],
  [3, 1 + 2 / 3],
  [4, 2],
])('party %i with six fast hits per charged attack', (size, mult) =>
  expect(computePartyPowerMultiplier(6, 1, size)).toBeCloseTo(mult, 10)
);
it.each([
  [30, 0.7317],
  [40, 0.7903],
  [50, 0.8403],
])('CPM at %i', (lv, cpm) => expect(getCPM(lv)).toBe(cpm));
it.each([
  [1, 50, 1],
  [2, 50, 1.1],
  [3, 50, 1.2],
  [4, 52, 1.3],
])('Super Mega scenario %i', (rank, level, charged) =>
  expect(megaScenario(POKEMON_MAP.abomasnow_mega, 50, rank)).toEqual({ level, charged })
);
it('does not boost non-Megas', () =>
  expect(megaScenario(POKEMON_MAP.machamp, 40, 4)).toEqual({ level: 40, charged: 1 }));
it('STAB and sunny Fire floor once', () =>
  expect(computeDamage(11, 150, 100, 1.2 * getWeatherMultiplier('Fire', 'sunny'))).toBe(12));
it('shadow defense reciprocal', () => expect(BATTLE.shadowAtkMult * BATTLE.shadowDefMult).toBeCloseTo(1, 12));
it('six faints cost five swaps and a relobby', () => expect(soloTimeline(601, 10, 100).overhead).toBe(15));
it('Max charger half second', () => expect(auditMaxChargerSpeed(0.5)).toBe('optimal'));
it('shadow subdue threshold', () => expect(BATTLE.shadowPurifiedGemsRequired).toBe(8));
it('moveset inversion', () => {
  expect(rankAttackerMovesets(machampVsTyranitar({ attackerId: 'abomasnow_mega', partyPower: 4 }))[0]).toMatchObject({
    partyPowerMovesetChanged: true,
    soloMoveset: 'RAZOR_LEAF:ENERGY_BALL',
    fastMove: { id: 'LEAFAGE' },
    chargedMove: { id: 'ENERGY_BALL' },
  });
});
