import { describe, expect, it } from 'vitest';
import { simulateMaxFight, type MaxFightScenario, type MaxFighter } from './maxFight';

const move = { type: 'Normal', power: 10, duration: 0.5 };
const fighter: MaxFighter = {
  level: 40,
  attackIv: 15,
  type: 'Normal',
  kind: 'dynamax',
  moveLevel: 3,
  pokemon: { atk: 85, def: 85, sta: 85, types: ['Normal'] },
  fastMove: move,
};
const scenario: MaxFightScenario = {
  party: [fighter, fighter, fighter],
  boss: { hp: 1000, types: ['Normal'], baseDefense: 85, defenseCpm: 1, baseAttack: 85, attackCpm: 1 },
  bossMove: move,
  attackTurns: 1,
  support: 'guard',
  supportLevel: 3,
  meterPerHit: 100,
  bossInterval: 2,
  timeLimit: 0.5,
};

it('starts Crowned Shield with one unlocked Guard', () => {
  const lead = { ...fighter, pokemon: { ...fighter.pokemon, id: 'zamazenta_crowned_shield' }, guardLevel: 2 as const };
  expect(simulateMaxFight({ ...scenario, timeLimit: 0, party: [lead, fighter, fighter] }).hp[0].shield).toBe(40);
});
describe('simulateMaxFight', () => {
  it('fills the meter and spends one attack and two guard turns', () => {
    // Level-40 effective attack is 79.03 vs 100 defense: 5 Fast Attack damage and 166 Max Attack.
    const result = simulateMaxFight(scenario);
    expect(result).toMatchObject({
      outcome: 'timeout',
      bossHp: 829,
      timeSeconds: 0.5,
      phases: 1,
      remaining: 3,
      switches: 0,
    });
    expect(result.hp[0]).toEqual({ hp: 79, shield: 120 });
  });

  it('heals only up to max HP after incoming damage', () => {
    // Two boss hits land for 8 each. Level-3 Spirit heals floor(79 * 16%) per turn.
    const result = simulateMaxFight({
      ...scenario,
      support: 'spirit',
      timeLimit: 1,
      bossInterval: 0.5,
      meterPerHit: 50,
    });
    expect(result.hp[0]).toEqual({ hp: 79, shield: 0 });
    expect(result.phases).toBe(1);
  });

  it('absorbs boss damage with shields before health', () => {
    const result = simulateMaxFight({ ...scenario, meterPerHit: 50, bossInterval: 1.5, timeLimit: 1.5 });
    expect(result.hp[0]).toEqual({ hp: 79, shield: 112 });
  });

  it('uses the hardest-hitting eligible attacker for offense and returns to the lead', () => {
    const stronger = { ...fighter, pokemon: { ...fighter.pokemon, atk: 130 } };
    const result = simulateMaxFight({ ...scenario, party: [fighter, stronger, fighter], attackTurns: 3 });
    expect(result.switches).toBe(2);
    expect(result.bossHp).toBe(272);
  });

  it('switches after faints and ends when the party is exhausted', () => {
    const result = simulateMaxFight({
      ...scenario,
      bossMove: { ...move, power: 1000 },
      bossInterval: 0.5,
      timeLimit: 5,
    });
    expect(result).toMatchObject({
      outcome: 'fainted',
      bossHp: 1000,
      timeSeconds: 1.5,
      phases: 0,
      remaining: 0,
      switches: 2,
    });
  });

  it('stops when the boss runs out of HP or time expires before the first action', () => {
    expect(simulateMaxFight({ ...scenario, boss: { ...scenario.boss, hp: 4 } })).toMatchObject({
      outcome: 'win',
      bossHp: 0,
      phases: 0,
    });
    expect(simulateMaxFight({ ...scenario, timeLimit: 0.1 })).toMatchObject({
      outcome: 'timeout',
      timeSeconds: 0.1,
      bossHp: 1000,
    });
  });

  it('rejects invalid scenario clocks and meter gains', () => {
    expect(() => simulateMaxFight({ ...scenario, bossInterval: Infinity })).toThrow(RangeError);
    expect(() => simulateMaxFight({ ...scenario, meterPerHit: 0 })).toThrow(RangeError);
  });
});
