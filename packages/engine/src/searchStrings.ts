// Builds official Pokémon GO in-game search strings in Portuguese (pt-BR) and English.
// Keywords match the actual Pokémon GO client search parser in each language.
import { POKEMON_MAP } from './gameData';
import type { PokemonType } from './types';

export type SearchLocale = 'pt' | 'en';

export type SearchFlag =
  | 'hundo'
  | 'threeStar'
  | 'shiny'
  | 'shadow'
  | 'purified'
  | 'lucky'
  | 'legendary'
  | 'mythical'
  | 'evolve'
  | 'megaEvolved'
  | 'dynamax'
  | 'gigantamax';

export interface SearchStringOptions {
  locale: SearchLocale;
  flags: SearchFlag[];
  types?: PokemonType[];
  minCp?: number | null;
  maxCp?: number | null;
  ageDays?: number | null;
  excludeFavorites?: boolean;
  excludeShiny?: boolean;
}

const FLAG_TOKENS: Record<SearchLocale, Record<SearchFlag, string>> = {
  pt: {
    hundo: '4*',
    threeStar: '3*',
    shiny: 'brilhante',
    shadow: 'sombroso',
    purified: 'purificado',
    lucky: 'sortudo',
    legendary: 'lendário',
    mythical: 'mítico',
    evolve: 'evoluir',
    megaEvolved: 'mega1-4',
    dynamax: 'dinamax',
    gigantamax: 'gigamax',
  },
  en: {
    hundo: '4*',
    threeStar: '3*',
    shiny: 'shiny',
    shadow: 'shadow',
    purified: 'purified',
    lucky: 'lucky',
    legendary: 'legendary',
    mythical: 'mythical',
    evolve: 'evolve',
    megaEvolved: 'mega1-4',
    dynamax: 'dynamax',
    gigantamax: 'gigantamax',
  },
};

const TYPE_TOKENS: Record<SearchLocale, Record<PokemonType, string>> = {
  pt: {
    Normal: 'normal',
    Fire: 'fogo',
    Water: 'água',
    Grass: 'planta',
    Electric: 'elétrico',
    Ice: 'gelo',
    Fighting: 'lutador',
    Poison: 'venenoso',
    Ground: 'terrestre',
    Flying: 'voador',
    Psychic: 'psíquico',
    Bug: 'inseto',
    Rock: 'pedra',
    Ghost: 'fantasma',
    Dragon: 'dragão',
    Dark: 'sombrio',
    Steel: 'aço',
    Fairy: 'fada',
  },
  en: {
    Normal: 'normal',
    Fire: 'fire',
    Water: 'water',
    Grass: 'grass',
    Electric: 'electric',
    Ice: 'ice',
    Fighting: 'fighting',
    Poison: 'poison',
    Ground: 'ground',
    Flying: 'flying',
    Psychic: 'psychic',
    Bug: 'bug',
    Rock: 'rock',
    Ghost: 'ghost',
    Dragon: 'dragon',
    Dark: 'dark',
    Steel: 'steel',
    Fairy: 'fairy',
  },
};

/** Combines selected filters into a valid Pokémon GO search string joined by `&`. */
export function buildSearchString(options: SearchStringOptions): string {
  const { locale, flags, types = [], minCp, maxCp, ageDays, excludeFavorites, excludeShiny } = options;
  const parts: string[] = [];

  for (const flag of flags) {
    parts.push(FLAG_TOKENS[locale][flag]);
  }

  if (types.length > 0) {
    const typeGroup = types.map((t) => TYPE_TOKENS[locale][t]).join(',');
    parts.push(typeGroup);
  }

  if (minCp != null || maxCp != null) {
    const cpKey = locale === 'pt' ? 'pc' : 'cp';
    const lo = minCp != null && Number.isFinite(minCp) && minCp > 0 ? Math.floor(minCp) : '';
    const hi = maxCp != null && Number.isFinite(maxCp) && maxCp > 0 ? Math.floor(maxCp) : '';
    if (lo !== '' || hi !== '') parts.push(`${cpKey}${lo}-${hi}`);
  }

  if (ageDays != null && Number.isFinite(ageDays) && ageDays >= 0) {
    const ageKey = locale === 'pt' ? 'idade' : 'age';
    parts.push(`${ageKey}0-${Math.floor(ageDays)}`);
  }

  if (excludeFavorites) parts.push(locale === 'pt' ? '!favorito' : '!favorite');
  if (excludeShiny) parts.push(locale === 'pt' ? '!brilhante' : '!shiny');

  return parts.join('&');
}

export interface LobbySearchOptions {
  locale?: SearchLocale;
  minCp?: number | null;
  shadowOnly?: boolean;
}

/**
 * Generates a 1-click Pokémon GO lobby search string from species IDs using
 * National Pokédex numbers (language-independent, accent-safe) plus optional
 * localized CP floor and Shadow filter.
 */
export function buildLobbySearchString(pokemonIds: readonly string[], options: LobbySearchOptions = {}): string {
  const { locale = 'pt', minCp = null, shadowOnly = false } = options;
  const dexSet = new Set<number>();
  for (const id of pokemonIds) {
    const p = POKEMON_MAP[id];
    if (p && typeof p.dex === 'number' && p.dex > 0) dexSet.add(p.dex);
  }
  if (dexSet.size === 0) return '';
  const parts: string[] = [
    Array.from(dexSet)
      .sort((a, b) => a - b)
      .join(','),
  ];
  if (shadowOnly) parts.push(FLAG_TOKENS[locale].shadow);
  if (minCp != null && Number.isFinite(minCp) && minCp > 0) {
    parts.push(`${locale === 'pt' ? 'pc' : 'cp'}${Math.floor(minCp)}-`);
  }
  return parts.join('&');
}
