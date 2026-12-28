import { describe, expect, it } from 'vitest';
import { rankTopCounters } from './rankings';
import { machampVsTyranitar } from './testFixtures';
import { topCountersInputKey } from './topCounterInputs';

const filters = { includeMega: true, oneMega: true, includeElite: true, includeShadow: true, includeUnreleased: false };

describe('topCountersInputKey', () => {
  it('ignores the simulator attacker, which the ranking never reads', () => {
    const base = machampVsTyranitar();
    const other = machampVsTyranitar({ attackerId: 'lucario', atkLevel: 20, atkIV: 0, atkShadow: true });
    expect(topCountersInputKey(other)).toBe(topCountersInputKey(base));
    // The claim the key relies on: same ranking for both configs.
    const top = (c: typeof base) => rankTopCounters(c, filters, 'er', 40, 5).map((e) => e.pokemon.id);
    expect(top(other)).toEqual(top(base));
  }, 15_000);

  it('changes with anything about the boss or the raid', () => {
    const base = topCountersInputKey(machampVsTyranitar());
    expect(topCountersInputKey(machampVsTyranitar({ weather: 'rainy' }))).not.toBe(base);
    expect(topCountersInputKey(machampVsTyranitar({ defenderId: 'mewtwo' }))).not.toBe(base);
    expect(topCountersInputKey(machampVsTyranitar({ raidTier: '3' }))).not.toBe(base);
  });
});
