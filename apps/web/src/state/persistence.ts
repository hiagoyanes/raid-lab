import type { AdventureEffect, BattleConfig, PokemonType, SavedTeamPokemon } from '@raid-lab/engine/types';
import {
  ALL_TYPES,
  getRaidBossHp,
  isMegaOrPrimal,
  MAX_LEVEL,
  MAX_MEGA_LEVEL,
  MEGA_ALLY_BOOSTS,
  MIN_LEVEL,
  MOVES_MAP,
  POKEMON_MAP,
  WEATHER_CONDITIONS,
} from '@raid-lab/engine';

// Everything here is a per-browser convenience: any read can fail (private
// mode, blocked storage) and the app must still start with defaults.

const CONFIG_KEY = 'raidlab_config_v2';
const PREFS_KEY = 'raidlab_prefs_v1';
const SNAPSHOTS_KEY = 'raidlab_snapshots_v1';
const TEAM_KEY = 'raidlab_saved_team_v1';
const HASH_PARAM = 's';
const MAX_HASH_LENGTH = 4096;
const ALLOWED_FRIENDSHIP = [1, 1.03, 1.05, 1.07, 1.1, 1.12] as const;
const ALLOWED_PARTY_POWER = [1, 2, 3, 4] as const;
const ALLOWED_ADVENTURE: readonly AdventureEffect[] = ['none', 'blade', 'bash'];
const ALLOWED_DODGE = [1, 0.25] as const;

export interface Prefs {
  locale?: 'pt' | 'en';
  darkMode?: boolean;
}

export interface StoredSnapshot {
  id: string;
  label: string;
  config: BattleConfig;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: nothing to do.
  }
}

/**
 * Merge an untrusted partial config over the defaults, keeping only fields
 * with the right type and ids that exist in the data.
 */
export function sanitizeConfig(input: unknown, defaults: BattleConfig): BattleConfig {
  if (!input || typeof input !== 'object') return defaults;
  const src = input as Record<string, unknown>;
  const out: BattleConfig = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof BattleConfig)[]) {
    if (!Object.prototype.hasOwnProperty.call(src, key)) continue;
    const value = src[key];
    if (value === undefined || typeof value !== typeof defaults[key]) continue;
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    (out as unknown as Record<string, unknown>)[key] = value;
  }
  if (!Object.hasOwn(POKEMON_MAP, out.attackerId) || !Object.hasOwn(POKEMON_MAP, out.defenderId)) return defaults;
  for (const k of ['atkFastId', 'atkChargedId', 'defFastId', 'defChargedId'] as const) {
    if (!Object.hasOwn(MOVES_MAP, out[k])) out[k] = defaults[k];
  }
  const defender = POKEMON_MAP[out.defenderId];
  if (!ALL_TYPES.includes(out.defType1)) out.defType1 = defender.types[0] ?? defaults.defType1;
  if (out.defType2 !== '' && (!ALL_TYPES.includes(out.defType2 as PokemonType) || out.defType2 === out.defType1)) {
    out.defType2 = defender.types[1] && defender.types[1] !== out.defType1 ? defender.types[1] : '';
  }
  if (!WEATHER_CONDITIONS.includes(out.weather)) out.weather = defaults.weather;
  if (!(MEGA_ALLY_BOOSTS as readonly number[]).includes(out.megaAllyBoost)) out.megaAllyBoost = defaults.megaAllyBoost;
  const matchedFriendship = ALLOWED_FRIENDSHIP.find((v) => Math.abs(v - out.friendship) < 1e-6);
  out.friendship = matchedFriendship ?? defaults.friendship;
  const rawParty = out.partyPower;
  const migratedParty = Math.abs(rawParty - 4 / 3) < 1e-4 ? 2 : Math.abs(rawParty - 1.5) < 1e-4 ? 3 : rawParty;
  const matchedParty = ALLOWED_PARTY_POWER.find((v) => Math.abs(v - migratedParty) < 1e-6);
  out.partyPower = matchedParty ?? defaults.partyPower;
  if (!ALLOWED_ADVENTURE.includes(out.adventureEffect)) out.adventureEffect = defaults.adventureEffect;
  if (!(ALLOWED_DODGE as readonly number[]).includes(out.dodgeBoss)) out.dodgeBoss = defaults.dodgeBoss;
  if (!['1', '3', '4', '5', '6', '7', 'custom'].includes(out.raidTier)) out.raidTier = defaults.raidTier;
  out.customHp = getRaidBossHp('custom', out.customHp);
  const maxAtkLevel = isMegaOrPrimal(POKEMON_MAP[out.attackerId]) ? MAX_MEGA_LEVEL : MAX_LEVEL;
  out.atkLevel = Math.round(Math.min(maxAtkLevel, Math.max(MIN_LEVEL, out.atkLevel)) * 2) / 2;
  for (const k of ['atkIV', 'defIV', 'staIV'] as const) out[k] = Math.min(15, Math.max(0, Math.round(out[k])));
  return out;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Only the fields that differ from the defaults go in the link, to keep it short. */
export function configToHash(config: BattleConfig, defaults: BattleConfig): string {
  const diff: Partial<BattleConfig> = {};
  for (const key of Object.keys(config) as (keyof BattleConfig)[]) {
    if (config[key] !== defaults[key]) (diff as Record<string, unknown>)[key] = config[key];
  }
  return Object.keys(diff).length ? `#${HASH_PARAM}=${toBase64Url(JSON.stringify(diff))}` : '';
}

export function configFromHash(hash: string, defaults: BattleConfig): BattleConfig | null {
  if (hash.length > MAX_HASH_LENGTH) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const raw = params.get(HASH_PARAM);
  if (!raw || raw.length > MAX_HASH_LENGTH) return null;
  try {
    return sanitizeConfig(JSON.parse(fromBase64Url(raw)), defaults);
  } catch {
    return null;
  }
}

export function loadInitialConfig(defaults: BattleConfig): BattleConfig {
  if (typeof window === 'undefined') return defaults;
  const fromHash = configFromHash(window.location.hash, defaults);
  if (fromHash) return fromHash;
  const stored = readJson<unknown>(CONFIG_KEY);
  return stored ? sanitizeConfig(stored, defaults) : defaults;
}

export function saveConfig(config: BattleConfig, defaults: BattleConfig, options: { updateHash?: boolean } = {}): void {
  const { updateHash = true } = options;
  writeJson(CONFIG_KEY, config);
  if (!updateHash) return;
  try {
    const hash = configToHash(config, defaults);
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, '', url);
  } catch {
    // Some embedded contexts refuse history changes.
  }
}

export function loadPrefs(): Prefs {
  return readJson<Prefs>(PREFS_KEY) ?? {};
}

export function savePrefs(prefs: Prefs): void {
  writeJson(PREFS_KEY, prefs);
}

export function detectLocale(): 'pt' | 'en' {
  try {
    return (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
  } catch {
    return 'pt';
  }
}

export function loadSnapshots(defaults: BattleConfig): StoredSnapshot[] {
  const raw = readJson<unknown>(SNAPSHOTS_KEY);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s): s is StoredSnapshot => Boolean(s) && typeof s.id === 'string' && typeof s.label === 'string')
    .map((s) => ({ ...s, config: sanitizeConfig(s.config, defaults) }));
}

export function saveSnapshots(snapshots: StoredSnapshot[]): void {
  writeJson(SNAPSHOTS_KEY, snapshots);
}

function isIv(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 15;
}

/** Saved team members, dropping entries that do not have the expected shape. */
export function loadSavedTeam(): SavedTeamPokemon[] {
  const raw = readJson<unknown>(TEAM_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SavedTeamPokemon =>
      Boolean(item) &&
      typeof item.id === 'string' &&
      (item.nickname === undefined || typeof item.nickname === 'string') &&
      typeof item.pokemonId === 'string' &&
      Object.hasOwn(POKEMON_MAP, item.pokemonId) &&
      typeof item.level === 'number' &&
      item.level >= MIN_LEVEL &&
      item.level <= (isMegaOrPrimal(POKEMON_MAP[item.pokemonId]) ? MAX_MEGA_LEVEL : MAX_LEVEL) &&
      Number.isInteger(item.level * 2) &&
      isIv(item.atkIV) &&
      isIv(item.defIV) &&
      isIv(item.staIV) &&
      typeof item.fastMoveId === 'string' &&
      Object.hasOwn(MOVES_MAP, item.fastMoveId) &&
      typeof item.chargedMoveId === 'string' &&
      Object.hasOwn(MOVES_MAP, item.chargedMoveId) &&
      (item.secondChargedMoveId === undefined ||
        (typeof item.secondChargedMoveId === 'string' && Object.hasOwn(MOVES_MAP, item.secondChargedMoveId))) &&
      typeof item.isShadow === 'boolean' &&
      typeof item.createdAt === 'number' &&
      Number.isFinite(item.createdAt)
  );
}

export function saveSavedTeam(team: SavedTeamPokemon[]): void {
  writeJson(TEAM_KEY, team);
}
