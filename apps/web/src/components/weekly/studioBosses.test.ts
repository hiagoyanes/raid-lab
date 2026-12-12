import { describe, expect, it } from 'vitest';
import snapshot from '@raid-lab/data/live-events.json';
import { POKEMON_MAP } from '@raid-lab/engine';
import { buildStudioBossOptions, computeStudioCardData } from './studioBosses';

describe('studioBosses', () => {
  it('extracts both active raid bosses and active Dynamax/Gigantamax bosses from live-events.json', () => {
    const options = buildStudioBossOptions(snapshot, 'pt');
    const raids = options.filter((o) => o.kind === 'raid');
    const maxBosses = options.filter((o) => o.kind === 'dynamax' || o.kind === 'gigantamax');

    expect(raids.length).toBeGreaterThan(0);
    expect(raids.every((raid) => ['free_daily', 'premium', 'dex_only'].includes(raid.passVerdict))).toBe(true);
    expect(maxBosses.length).toBeGreaterThan(0);
    expect(maxBosses.some((b) => b.id === 'inteleon' && b.kind === 'gigantamax')).toBe(true);
    expect(maxBosses.some((b) => b.id === 'deino' && b.kind === 'dynamax')).toBe(true);
  });

  it('computes counters, catch CP, and weaknesses for both Raid and Dynamax bosses', () => {
    const options = buildStudioBossOptions(snapshot, 'pt');
    const raidBoss = options.find((o) => o.kind === 'raid')!;
    const maxBoss = options.find((o) => o.kind === 'gigantamax' || o.kind === 'dynamax')!;

    const raidData = computeStudioCardData({
      bossPokemon: POKEMON_MAP[raidBoss.id],
      activeOption: raidBoss,
      attackerLevel: 40,
      partyPower: 1,
      includeMega: true,
      includeShadow: true,
      counterCount: 6,
      locale: 'pt',
    });
    expect(raidData.counters).toHaveLength(6);
    expect(raidData.catchCp20Max).toBeGreaterThan(raidData.catchCp20Min);
    expect(raidData.catchCp25Max).toBeGreaterThan(raidData.catchCp20Max);

    const maxData = computeStudioCardData({
      bossPokemon: POKEMON_MAP[maxBoss.id],
      activeOption: maxBoss,
      attackerLevel: 40,
      partyPower: 1,
      includeMega: true,
      includeShadow: true,
      counterCount: 6,
      locale: 'pt',
    });
    expect(maxData.counters).toHaveLength(6);
    expect(maxData.counters[0].metricLabel).toContain('Max');
  }, 15_000);
});
