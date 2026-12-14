import { POKEMON_MAP, recommendMegaForCandyXl } from '@raid-lab/engine';
import { localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import type { StudioBossOption } from './studioBosses';

function priority(boss: StudioBossOption) {
  if (boss.tierCode === '7') return 0;
  if (boss.tierCode === '4') return 1;
  return boss.isShadow ? 3 : 2;
}

// Run at build time. Keep the full battle models out of the island props.
export function buildHomeShowcaseBosses(options: StudioBossOption[], locale: Locale) {
  const t = TRANSLATIONS[locale].weekly.hub;
  const bosses = options.filter((b) => b.kind === 'raid').sort((a, b) => priority(a) - priority(b));
  const list = new Intl.ListFormat(locale === 'pt' ? 'pt-BR' : 'en');
  const ranked = recommendMegaForCandyXl(
    bosses.map((b) => POKEMON_MAP[b.id]),
    Infinity
  );
  return bosses.map((boss) => {
    const pokemon = POKEMON_MAP[boss.id];
    const { types } = pokemon;
    const matches = ranked.filter((r) => types.some((type) => r.sharedTypes.includes(type)));
    // Reserve a slot for each catch type, then fill by overall rotation coverage.
    const selected = new Set<(typeof matches)[number]>();
    for (const type of types) {
      const first = matches.find((r) => r.sharedTypes.includes(type));
      if (first) selected.add(first);
    }
    const megas = [...new Set([...selected, ...matches])]
      .slice(0, 4)
      .sort((a, b) => matches.indexOf(a) - matches.indexOf(b))
      .map(({ mega, sharedTypes }) => ({
        id: mega.id,
        name: localizePokemonName(mega.name, locale),
        types: mega.types,
        benefits: list.format(
          bosses.filter((b) => POKEMON_MAP[b.id].types.some((type) => sharedTypes.includes(type))).map((b) => b.name)
        ),
      }));
    const payload = {
      defenderId: boss.id,
      defType1: types[0],
      defType2: types[1] ?? '',
      defFastId: pokemon.quick[0] ?? 'TACKLE',
      defChargedId: pokemon.charged[0] ?? 'STRUGGLE',
      bossShadow: boss.isShadow,
      raidTier: boss.tierCode,
    };
    const tier =
      boss.tierCode === '7'
        ? t.tiers.superMega
        : boss.tierCode === '4'
          ? t.tiers.mega
          : boss.isShadow
            ? t.tiers.shadow
            : t.stars(boss.tierCode);
    return {
      ...boss,
      types,
      tier,
      megas,
      shortName: boss.name.replace(/\s*\(.*$/, '').trim(),
      href: `/${locale}/raids/#s=${Buffer.from(JSON.stringify(payload)).toString('base64url')}`,
    };
  });
}
export type HomeBoss = ReturnType<typeof buildHomeShowcaseBosses>[number];
