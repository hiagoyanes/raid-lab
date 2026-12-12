// Shared builder for active Raid and Dynamax/Gigantamax bosses + counter data for the Card PNG Studio.
import {
  buildLobbySearchString,
  buildWeeklyActionPlan,
  computeCp,
  estimateMaxPhase,
  getBossMovesets,
  getDefensiveWeaknesses,
  MOVES_MAP,
  normalizeType,
  POKEMON_LIST,
  POKEMON_MAP,
  rankTopCounters,
  recommendMegaForCandyXl,
  resolveRaidBossName,
  type BattleConfig,
  type PassVerdict,
  type Pokemon,
  type PokemonType,
  type RaidTier,
} from '@raid-lab/engine';
import { localizeMoveName, localizePokemonName, TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';

export type StudioBossKind = 'raid' | 'dynamax' | 'gigantamax';

export interface StudioBossOption {
  id: string;
  name: string;
  kind: StudioBossKind;
  tierCode: RaidTier;
  isShadow: boolean;
  passVerdict: PassVerdict;
}

export interface SnapshotInput {
  raids: ReadonlyArray<{ name: string; tier: string; shiny?: boolean }>;
  events: ReadonlyArray<{ id: string; name: string; heading?: string }>;
}

const MAX_COUNTER_SPECIES: ReadonlyArray<{ id: string; signature?: PokemonType }> = [
  { id: 'zacian_crowned_sword' },
  { id: 'zamazenta_crowned_shield' },
  { id: 'rillaboom', signature: 'Grass' },
  { id: 'cinderace', signature: 'Fire' },
  { id: 'inteleon', signature: 'Water' },
  { id: 'charizard', signature: 'Fire' },
  { id: 'venusaur', signature: 'Grass' },
  { id: 'blastoise', signature: 'Water' },
  { id: 'gengar', signature: 'Ghost' },
  { id: 'machamp', signature: 'Fighting' },
  { id: 'lapras', signature: 'Ice' },
  { id: 'kingler', signature: 'Water' },
  { id: 'toxtricity', signature: 'Electric' },
  { id: 'snorlax', signature: 'Normal' },
  { id: 'metagross' },
  { id: 'excadrill' },
  { id: 'blissey' },
  { id: 'articuno' },
  { id: 'zapdos' },
  { id: 'moltres' },
  { id: 'raikou' },
  { id: 'entei' },
  { id: 'suicune' },
  { id: 'cryogonal' },
  { id: 'falinks' },
  { id: 'darmanitan_standard' },
  { id: 'greedent' },
  { id: 'dubwool' },
];

const FALLBACK_MAX_PRESETS: ReadonlyArray<{ id: string; kind: 'dynamax' | 'gigantamax' }> = [
  { id: 'inteleon', kind: 'gigantamax' },
  { id: 'gengar', kind: 'gigantamax' },
  { id: 'articuno', kind: 'dynamax' },
];

function resolveMaxEventPokemon(eventName: string): { pokemon: Pokemon; kind: 'dynamax' | 'gigantamax' } | null {
  const match =
    /\b(Gigantamax|Dynamax)\s+(.+?)(?:\s+(?:Max Battle Day|during Max Monday|Max Battles|Max Monday)\b|$)/i.exec(
      eventName
    );
  if (!match) return null;
  const kind = match[1].toLowerCase() === 'gigantamax' ? 'gigantamax' : 'dynamax';
  const rawName = match[2].trim();
  const normalized = rawName.toLowerCase();

  const exact = POKEMON_LIST.find((p) => p.name.toLowerCase() === normalized);
  if (exact) return { pokemon: exact, kind };

  const regional = /^(alolan|galarian|hisuian|paldean)\s+(.+)$/i.exec(rawName);
  if (regional) {
    const formName = `${regional[2].trim()} (${regional[1].trim()})`.toLowerCase();
    const found = POKEMON_LIST.find((p) => p.name.toLowerCase() === formName);
    if (found) return { pokemon: found, kind };
  }

  return null;
}

/** Extract active Raid and Dynamax/Gigantamax bosses from the live events snapshot. */
export function buildStudioBossOptions(snapshot: SnapshotInput, locale: Locale): StudioBossOption[] {
  const resolvedRaids = snapshot.raids
    .map((raid) => ({ raid, resolved: resolveRaidBossName(raid.name, raid.tier, Boolean(raid.shiny)) }))
    .filter((entry) => entry.resolved.pokemon !== null);

  const featured = resolvedRaids
    .filter(
      (r) => r.resolved.raidTierCode === '5' || r.resolved.raidTierCode === '4' || r.resolved.raidTierCode === '7'
    )
    .slice(0, 8);
  const raidPool = featured.length > 0 ? featured : resolvedRaids.slice(0, 8);

  const weeklyPlan = buildWeeklyActionPlan(
    raidPool.map((b) => ({
      pokemon: b.resolved.pokemon!,
      raidTierCode: b.resolved.raidTierCode,
      isShadow: b.resolved.isShadow,
    })),
    locale
  );
  const verdictById = new Map(weeklyPlan.bosses.map((b) => [b.pokemon.id, b.passVerdict]));

  const raidOptions: StudioBossOption[] = raidPool.map((b) => ({
    id: b.resolved.pokemon!.id,
    name: localizePokemonName(b.resolved.pokemon!.name, locale),
    kind: 'raid',
    tierCode: b.resolved.raidTierCode,
    isShadow: b.resolved.isShadow,
    passVerdict: verdictById.get(b.resolved.pokemon!.id) ?? 'free_daily',
  }));

  const maxMap = new Map<string, StudioBossOption>();
  const maxKindLabel = TRANSLATIONS[locale].maxLab;
  for (const ev of snapshot.events) {
    if (!/max/i.test(ev.heading ?? '') && !/\b(dynamax|gigantamax)\b/i.test(ev.name)) continue;
    const parsed = resolveMaxEventPokemon(ev.name);
    if (!parsed) continue;
    const key = `${parsed.kind}:${parsed.pokemon.id}`;
    if (maxMap.has(key)) continue;
    maxMap.set(key, {
      id: parsed.pokemon.id,
      name: `${localizePokemonName(parsed.pokemon.name, locale)} ${maxKindLabel[parsed.kind]}`,
      kind: parsed.kind,
      tierCode: parsed.kind === 'gigantamax' ? '6' : '5',
      isShadow: false,
      passVerdict: parsed.kind === 'gigantamax' ? 'premium' : 'free_daily',
    });
  }

  for (const preset of FALLBACK_MAX_PRESETS) {
    if (maxMap.size >= 6) break;
    const pok = POKEMON_MAP[preset.id];
    const key = `${preset.kind}:${preset.id}`;
    if (!pok || maxMap.has(key)) continue;
    maxMap.set(key, {
      id: pok.id,
      name: `${localizePokemonName(pok.name, locale)} ${maxKindLabel[preset.kind]}`,
      kind: preset.kind,
      tierCode: preset.kind === 'gigantamax' ? '6' : '5',
      isShadow: false,
      passVerdict: preset.kind === 'gigantamax' ? 'premium' : 'free_daily',
    });
  }

  return [...raidOptions, ...maxMap.values()];
}

export interface StudioComputedCounter {
  rank: number;
  pokemonId: string;
  dex?: number;
  name: string;
  primaryType: PokemonType;
  fastMove: string;
  fastMoveType: PokemonType;
  chargedMove: string;
  chargedMoveType: PokemonType;
  metricLabel: string;
  isShadow: boolean;
  isMega: boolean;
  isGmax: boolean;
}

export interface StudioCardComputed {
  counters: StudioComputedCounter[];
  searchString: string;
  doubleWeakTypes: PokemonType[];
  weakTypes: PokemonType[];
  weaknessLine: string;
  catchCp20Min: number;
  catchCp20Max: number;
  catchCp25Min: number;
  catchCp25Max: number;
  autoMega: string;
  autoMegaId: string | null;
  autoMegaDex?: number;
  autoRule: string;
}

export function computeStudioCardData(params: {
  bossPokemon: Pokemon;
  activeOption: StudioBossOption;
  attackerLevel: 40 | 50;
  partyPower: 1 | 2 | 3 | 4;
  includeMega: boolean;
  includeShadow: boolean;
  counterCount: 6 | 8;
  locale: Locale;
}): StudioCardComputed {
  const { bossPokemon, activeOption, attackerLevel, partyPower, includeMega, includeShadow, counterCount, locale } =
    params;
  const s = TRANSLATIONS[locale].weekly.studio;
  const weaknesses = getDefensiveWeaknesses(bossPokemon.types);
  const doubleWeakNames = weaknesses.doubleWeakTypes.map((tp) => TYPE_NAMES[locale][tp]);
  const singleWeakNames = weaknesses.weakTypes.map((tp) => TYPE_NAMES[locale][tp]);
  const weaknessLine = [
    doubleWeakNames.length > 0 ? `2.56× ${doubleWeakNames.join(', ')}` : '',
    singleWeakNames.length > 0 ? `1.6× ${singleWeakNames.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  const catchCp20Min = computeCp(bossPokemon, 20, 10, 10, 10);
  const catchCp20Max = computeCp(bossPokemon, 20, 15, 15, 15);
  const catchCp25Min = computeCp(bossPokemon, 25, 10, 10, 10);
  const catchCp25Max = computeCp(bossPokemon, 25, 15, 15, 15);

  const megaRec = recommendMegaForCandyXl([bossPokemon], 1)[0];
  const autoMega = megaRec ? localizePokemonName(megaRec.mega.name, locale) : '—';

  if (activeOption.kind === 'dynamax' || activeOption.kind === 'gigantamax') {
    const bossHp = activeOption.kind === 'gigantamax' ? 80_000 : 17_500;
    const bossDefCpm = activeOption.kind === 'gigantamax' ? 0.85 : 0.7;
    const rankedMax = MAX_COUNTER_SPECIES.map(({ id, signature }) => {
      const pok = POKEMON_MAP[id];
      if (!pok || pok.quick.length === 0) return null;
      const kind = signature ? ('gigantamax' as const) : ('dynamax' as const);
      let bestDmg = -1;
      let bestFast = MOVES_MAP[pok.quick[0]];
      for (const mId of pok.quick) {
        const mv = MOVES_MAP[mId];
        if (!mv) continue;
        const res = estimateMaxPhase(
          {
            pokemon: pok,
            type: signature ?? normalizeType(mv.type),
            level: attackerLevel,
            attackIv: 15,
            kind,
            moveLevel: 3,
          },
          { baseDefense: bossPokemon.def, defenseCpm: bossDefCpm, hp: bossHp, types: bossPokemon.types },
          3
        );
        if (res.phaseDamage > bestDmg) {
          bestDmg = res.phaseDamage;
          bestFast = mv;
        }
      }
      if (!bestFast) return null;
      const bestCharged = MOVES_MAP[pok.charged[0]];
      return {
        pok,
        kind,
        signature,
        fast: bestFast,
        charged: bestCharged,
        phaseDamage: bestDmg,
      };
    })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.phaseDamage - a.phaseDamage)
      .slice(0, counterCount);

    const counters: StudioComputedCounter[] = rankedMax.map((entry, idx) => ({
      rank: idx + 1,
      pokemonId: entry.pok.id,
      dex: entry.pok.dex,
      name: localizePokemonName(entry.pok.name, locale),
      primaryType: entry.pok.types[0],
      fastMove: localizeMoveName(entry.fast.id, entry.fast.name, locale),
      fastMoveType: normalizeType(entry.fast.type),
      chargedMove: entry.charged ? localizeMoveName(entry.charged.id, entry.charged.name, locale) : '—',
      chargedMoveType: entry.charged ? normalizeType(entry.charged.type) : entry.pok.types[0],
      metricLabel: `${entry.phaseDamage.toLocaleString(TRANSLATIONS[locale].numberLocale)} Max`,
      isShadow: false,
      isMega: false,
      isGmax: entry.kind === 'gigantamax',
    }));

    return {
      counters,
      searchString: buildLobbySearchString(
        counters.map((c) => c.pokemonId),
        { locale }
      ),
      doubleWeakTypes: weaknesses.doubleWeakTypes,
      weakTypes: weaknesses.weakTypes,
      weaknessLine,
      catchCp20Min,
      catchCp20Max,
      catchCp25Min,
      catchCp25Max,
      autoMega,
      autoMegaId: megaRec?.mega.id ?? null,
      autoMegaDex: megaRec?.mega.dex,
      autoRule: s.maxTipDefault,
    };
  }

  const moveset = getBossMovesets(bossPokemon)[0];
  const cfg: BattleConfig = {
    attackerId: 'mewtwo',
    defenderId: bossPokemon.id,
    atkLevel: attackerLevel,
    atkIV: 15,
    defIV: 15,
    staIV: 15,
    atkFastId: 'PSYCHO_CUT',
    atkChargedId: 'PSYSTRIKE',
    atkShadow: false,
    defType1: bossPokemon.types[0],
    defType2: bossPokemon.types[1] ?? '',
    defFastId: moveset?.fast.id ?? 'TACKLE',
    defChargedId: moveset?.charged.id ?? 'STRUGGLE',
    bossShadow: activeOption.isShadow,
    raidTier: activeOption.tierCode,
    customHp: 15000,
    weather: 'none',
    friendship: 1.1,
    megaAllyBoost: 1,
    partyPower,
    adventureEffect: 'none',
    dodgeBoss: 1,
  };

  const ranked = rankTopCounters(
    cfg,
    {
      includeMega,
      oneMega: false,
      includeElite: includeMega || includeShadow,
      includeShadow,
      includeUnreleased: false,
    },
    'edps',
    attackerLevel,
    counterCount
  );

  const counters: StudioComputedCounter[] = ranked.map((c, idx) => ({
    rank: idx + 1,
    pokemonId: c.pokemon.id,
    dex: c.pokemon.dex,
    name: localizePokemonName(c.pokemon.name, locale),
    primaryType: c.pokemon.types[0],
    fastMove: localizeMoveName(c.fastMove.id, c.fastMove.name, locale),
    fastMoveType: normalizeType(c.fastMove.type),
    chargedMove: localizeMoveName(c.chargedMove.id, c.chargedMove.name, locale),
    chargedMoveType: normalizeType(c.chargedMove.type),
    metricLabel: `${c.edps.toFixed(1)} eDPS`,
    isShadow: c.isShadow,
    isMega: c.pokemon.id.includes('_mega') || c.pokemon.id.includes('_primal'),
    isGmax: false,
  }));

  const autoRule = activeOption.isShadow
    ? s.ruleShadow
    : activeOption.tierCode === '7'
      ? s.ruleSuperMega
      : doubleWeakNames.length > 0
        ? s.ruleDoubleWeak(doubleWeakNames.join(' / '))
        : s.ruleSingleWeak(singleWeakNames.slice(0, 3).join(', '));

  return {
    counters,
    searchString: buildLobbySearchString(
      counters.map((c) => c.pokemonId),
      { locale }
    ),
    doubleWeakTypes: weaknesses.doubleWeakTypes,
    weakTypes: weaknesses.weakTypes,
    weaknessLine,
    catchCp20Min,
    catchCp20Max,
    catchCp25Min,
    catchCp25Max,
    autoMega,
    autoMegaId: megaRec?.mega.id ?? null,
    autoMegaDex: megaRec?.mega.dex,
    autoRule,
  };
}
