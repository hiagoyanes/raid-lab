// Move lookups per Pokémon: native movesets, Elite TM moves, defaults, boss movesets.
import { CHARGED_MOVES, FAST_MOVES, MOVES_MAP } from './gameData';
import { getSTAB } from './typeChart';
import type { Move, Pokemon } from './types';

/** One boss fast + charged move pair. */
export interface BossMoveset {
  fast: Move;
  charged: Move;
}

export function isEliteMove(pokemon: Pokemon, moveId: string): boolean {
  return pokemon.elite?.includes(moveId) ?? false;
}

export function getPokemonNativeMoves(
  pokemon: Pokemon,
  category: 'fast' | 'charged',
  options: { includeElite?: boolean } = {}
): Move[] {
  const includeElite = options.includeElite ?? true;
  const ids = category === 'fast' ? pokemon.quick : pokemon.charged;
  const resolved: Move[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (!includeElite && isEliteMove(pokemon, id)) continue;
    const move = MOVES_MAP[id];
    if (move && move.category === category && !seen.has(move.id)) {
      resolved.push(move);
      seen.add(move.id);
    }
  }
  return resolved;
}

export function getDefaultMoveForPokemon(pokemon: Pokemon, category: 'fast' | 'charged'): string {
  const native = getPokemonNativeMoves(pokemon, category);
  if (native.length > 0) {
    const scored = [...native].sort((a, b) => {
      const aStab = getSTAB(a.type, pokemon.types);
      const bStab = getSTAB(b.type, pokemon.types);
      const aScore = (a.power / Math.max(a.duration, 0.5)) * aStab;
      const bScore = (b.power / Math.max(b.duration, 0.5)) * bStab;
      return bScore - aScore;
    });
    return scored[0].id;
  }
  return category === 'fast' ? FAST_MOVES[0].id : CHARGED_MOVES[0].id;
}

/**
 * Boss movesets to evaluate. Raid bosses don't use Elite TM moves or player-only
 * Mega/Apex Plus moves (`*_PLUS`), so those are left out unless they are the only option.
 */
export function getBossMovesets(defender: Pokemon): BossMoveset[] {
  const isPlayerOnlyPlus = (m: Move) => m.id.endsWith('_PLUS') || m.id.endsWith('_PLUS_PLUS');
  const pick = (cat: 'fast' | 'charged') => {
    const regular = getPokemonNativeMoves(defender, cat, { includeElite: false }).filter((m) => !isPlayerOnlyPlus(m));
    return regular.length ? regular : getPokemonNativeMoves(defender, cat);
  };
  const out: BossMoveset[] = [];
  for (const fast of pick('fast')) for (const charged of pick('charged')) out.push({ fast, charged });
  return out;
}
