import { expect, it } from 'vitest';
import { buildStudioBossOptions } from './studioBosses';
import { buildHomeShowcaseBosses } from './homeShowcaseData';

const snapshot = {
  raids: [
    { name: 'Shadow Dialga', tier: '5-Star Raids' },
    { name: 'Regidrago', tier: '5-Star Raids' },
    { name: 'Mega Slowbro', tier: 'Mega Raids' },
  ],
  events: [],
};

it('orders featured raids and keeps shadow simulator settings', () => {
  const options = buildStudioBossOptions(snapshot, 'en');
  const bosses = buildHomeShowcaseBosses(options, 'en');
  expect(bosses.map((b) => b.shortName)).toEqual(['Slowbro', 'Regidrago', 'Dialga']);
  const shadow = bosses[2];
  expect(JSON.parse(Buffer.from(shadow.href.split('#s=')[1], 'base64url').toString())).toMatchObject({
    defenderId: shadow.id,
    raidTier: '5',
    bossShadow: true,
  });
  expect(
    buildHomeShowcaseBosses(
      options.filter((b) => b.kind !== 'raid'),
      'en'
    )
  ).toEqual([]);
});

it('includes both catch types and localizes the extra Psychic coverage of Mega Rayquaza', () => {
  for (const locale of ['pt', 'en'] as const) {
    const [slowbro, regidrago, dialga] = buildHomeShowcaseBosses(buildStudioBossOptions(snapshot, locale), locale);
    expect(slowbro.megas).toHaveLength(4);
    expect(slowbro.megas.some((m) => m.types.includes('Water'))).toBe(true);
    const ray = slowbro.megas.find((m) => m.id === 'rayquaza_mega');
    expect(ray?.benefits).toBe(
      locale === 'pt'
        ? `${slowbro.name}, ${regidrago.name} e ${dialga.name}`
        : `${slowbro.name}, ${regidrago.name}, and ${dialga.name}`
    );
  }
});
