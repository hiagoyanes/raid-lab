import { describe, expect, it } from 'vitest';
import { POKEMON_MAP } from '@raid-lab/engine';
import { buildStudioBossOptions, computeStudioCardData } from './studioBosses';

const snapshot = {
  raids: [{ name: 'Latios', tier: '5-Star Raids' }],
  events: [
    { id: 'monday', name: 'Dynamax Deino during Max Monday' },
    { id: 'day', name: 'Gigantamax Inteleon Max Battle Day' },
  ],
};

describe('studioBosses', () => {
  it('keeps Mega and Shadow raids after a long legendary rotation', () => {
    const legends = ['Latias', 'Latios', 'Heatran', 'Cobalion', 'Terrakion', 'Virizion', 'Regieleki', 'Regidrago'];
    const raids = legends.map((name) => ({ name, tier: '5-Star Raids' }));
    raids.push({ name: 'Mega Gengar', tier: 'Mega Raids' }, { name: 'Shadow Dialga', tier: '5-Star Raids' });
    const options = buildStudioBossOptions({ raids, events: [] }, 'en');
    expect(options).toContainEqual(expect.objectContaining({ id: 'gengar_mega', kind: 'raid' }));
    expect(options).toContainEqual(expect.objectContaining({ isShadow: true, kind: 'raid' }));
  });

  it('extracts both active raid bosses and active Dynamax/Gigantamax bosses from event names', () => {
    const options = buildStudioBossOptions(snapshot, 'pt');
    const raids = options.filter((o) => o.kind === 'raid');
    const maxBosses = options.filter((o) => o.kind === 'dynamax' || o.kind === 'gigantamax');

    expect(raids.length).toBeGreaterThan(0);
    expect(maxBosses.length).toBeGreaterThan(0);
    expect(maxBosses.some((b) => b.id === 'inteleon' && b.kind === 'gigantamax')).toBe(true);
    expect(maxBosses.some((b) => b.id === 'deino' && b.kind === 'dynamax')).toBe(true);
  });

  it('computes counters, catch CP, and weaknesses for both Raid and Dynamax bosses', { timeout: 20000 }, () => {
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
  });

  it('uses the 6/6/6 IV floor for Shadow Raid catch CP minimums', () => {
    const options = buildStudioBossOptions(
      { raids: [{ name: 'Shadow Dialga', tier: '5-Star Raids', shiny: true }], events: [] },
      'pt'
    );
    const shadowBoss = options.find((o) => o.isShadow)!;
    const regularBoss = { ...shadowBoss, isShadow: false };
    const shadowData = computeStudioCardData({
      bossPokemon: POKEMON_MAP[shadowBoss.id],
      activeOption: shadowBoss,
      attackerLevel: 40,
      partyPower: 1,
      includeMega: true,
      includeShadow: true,
      counterCount: 6,
      locale: 'pt',
    });
    const regularData = computeStudioCardData({
      bossPokemon: POKEMON_MAP[regularBoss.id],
      activeOption: regularBoss,
      attackerLevel: 40,
      partyPower: 1,
      includeMega: true,
      includeShadow: true,
      counterCount: 6,
      locale: 'pt',
    });
    expect(shadowData.catchCp20Min).toBeLessThan(regularData.catchCp20Min);
    expect(shadowData.catchCp25Min).toBeLessThan(regularData.catchCp25Min);
    expect(shadowData.catchCp20Max).toBe(regularData.catchCp20Max);
  });
});
