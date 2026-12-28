// Accountless JSON export/import serializer and strict boundary validator for the local Box.
import {
  isMegaOrPrimal,
  MAX_LEVEL,
  MAX_MEGA_LEVEL,
  MIN_LEVEL,
  MOVES_MAP,
  POKEMON_MAP,
  type SavedTeamPokemon,
} from '@raid-lab/engine';

const MAX_BOX_ENTRIES = 500;
const MAX_JSON_BYTES = 512_000;

interface BoxBackupPayload {
  version: 1;
  exportedAt: string;
  team: SavedTeamPokemon[];
}

export function serializeBoxJson(team: SavedTeamPokemon[]): string {
  const payload: BoxBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    team: team.slice(0, MAX_BOX_ENTRIES),
  };
  return JSON.stringify(payload, null, 2);
}

function isValidIv(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 15;
}

/** Strictly validates untrusted JSON backup files against POKEMON_MAP & MOVES_MAP (D6.03). */
export function parseBoxJson(raw: string): SavedTeamPokemon[] | null {
  if (!raw || raw.length > MAX_JSON_BYTES) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).team)
      ? ((parsed as Record<string, unknown>).team as unknown[])
      : null;
  if (!list) return null;

  const valid: SavedTeamPokemon[] = [];
  for (const item of list.slice(0, MAX_BOX_ENTRIES)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.pokemonId !== 'string' ||
      !Object.hasOwn(POKEMON_MAP, obj.pokemonId) ||
      typeof obj.fastMoveId !== 'string' ||
      !Object.hasOwn(MOVES_MAP, obj.fastMoveId) ||
      typeof obj.chargedMoveId !== 'string' ||
      !Object.hasOwn(MOVES_MAP, obj.chargedMoveId) ||
      typeof obj.level !== 'number' ||
      obj.level < MIN_LEVEL ||
      obj.level > (isMegaOrPrimal(POKEMON_MAP[obj.pokemonId]) ? MAX_MEGA_LEVEL : MAX_LEVEL) ||
      !Number.isInteger(obj.level * 2) ||
      !isValidIv(obj.atkIV) ||
      !isValidIv(obj.defIV) ||
      !isValidIv(obj.staIV)
    ) {
      continue;
    }
    const secondCharged =
      typeof obj.secondChargedMoveId === 'string' && Object.hasOwn(MOVES_MAP, obj.secondChargedMoveId)
        ? obj.secondChargedMoveId
        : undefined;
    valid.push({
      id: typeof obj.id === 'string' && obj.id.length > 0 ? obj.id.slice(0, 64) : `box-${Date.now()}-${valid.length}`,
      nickname: typeof obj.nickname === 'string' ? obj.nickname.slice(0, 32) : undefined,
      pokemonId: obj.pokemonId,
      level: obj.level,
      atkIV: obj.atkIV,
      defIV: obj.defIV,
      staIV: obj.staIV,
      fastMoveId: obj.fastMoveId,
      chargedMoveId: obj.chargedMoveId,
      secondChargedMoveId: secondCharged,
      isShadow: Boolean(obj.isShadow),
      createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
    });
  }
  return valid;
}
