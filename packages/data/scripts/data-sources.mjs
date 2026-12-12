// Where scripts/build-data.mjs gets its two inputs, and what it does when a
// source is down or gone.
//
// Each input has a list of sources tried in order. The first download that
// passes a sanity check wins. If every download fails, the script falls back
// to the snapshot committed in data/snapshots/, so a vanished mirror stops
// updates but never breaks a rebuild. After a successful download the
// snapshot is rewritten, so it always holds the last good copy.
//
// The snapshots keep only the parts the build reads (every move and Pokémon
// template of the game master, PvPoke's Pokémon and move lists), stored one
// entry per line. That keeps them around 5 MB instead of 20 MB, and a weekly
// refresh is a readable diff that git stores compactly.

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DEFAULT_FETCH_TIMEOUT_MS = 30_000;

export const GAME_MASTER_SOURCES = [
  // Updated within hours of a game update.
  {
    name: 'alexelgt/game_masters',
    url: 'https://raw.githubusercontent.com/alexelgt/game_masters/master/GAME_MASTER.json',
  },
  // Same file and format, extracted independently; can lag behind by weeks.
  {
    name: 'PokeMiners/game_masters',
    url: 'https://raw.githubusercontent.com/PokeMiners/game_masters/master/latest/latest.json',
  },
];

export const PVPOKE_SOURCES = [
  { name: 'pvpoke/pvpoke', url: 'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/gamemaster.json' },
  // jsDelivr serves the same GitHub file from its CDN cache, which helps when raw.githubusercontent.com is down.
  {
    name: 'pvpoke/pvpoke (jsDelivr)',
    url: 'https://cdn.jsdelivr.net/gh/pvpoke/pvpoke@master/src/data/gamemaster.json',
  },
];

export const I18N_PT_SOURCES = [
  {
    name: 'PokeMiners/pogo_assets (pt-BR)',
    url: 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Texts/Latest%20APK/JSON/i18n_brazilianportuguese.json',
  },
  {
    name: 'PokeMiners/pogo_assets (pt-BR, jsDelivr)',
    url: 'https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets@master/Texts/Latest%20APK/JSON/i18n_brazilianportuguese.json',
  },
];

export const SNAPSHOT_FILES = { gameMaster: 'game-master.json', pvpoke: 'pvpoke.json', i18nPt: 'i18n-pt.json' };

// Well under today's counts (about 1,700 Pokémon and 500 move templates in the
// game master, 1,600 Pokémon in PvPoke), so a normal update passes and a
// truncated or emptied file does not.
const MIN_GM_POKEMON = 1000;
const MIN_GM_MOVES = 300;
const MIN_PVPOKE_POKEMON = 1000;

const isGameMasterTemplate = (entry) => Boolean(entry?.data?.pokemonSettings || entry?.data?.moveSettings);

/** Throws when a downloaded game master is not usable. */
export function checkGameMaster(gm) {
  if (!Array.isArray(gm)) throw new Error('game master is not an array');
  for (const entry of gm) {
    const id = entry?.templateId,
      s = entry?.data?.pokemonSettings,
      m = entry?.data?.moveSettings;
    const validString = (v) => typeof v === 'string' && v.length > 0;
    const positive = (v) => Number.isFinite(v) && v > 0;
    if (
      !validString(id) ||
      !entry.data ||
      (/^V\d{4}_POKEMON_/.test(id) && !s) ||
      (/^V\d{4}_MOVE_/.test(id) && !m) ||
      (s &&
        (!validString(s.pokemonId) ||
          !validString(s.type) ||
          !s.stats ||
          (s.stats.baseAttack && ![s.stats.baseAttack, s.stats.baseDefense, s.stats.baseStamina].every(positive)))) ||
      (m &&
        ((!validString(m.movementId) && !(Number.isSafeInteger(m.movementId) && m.movementId > 0)) ||
          !validString(m.pokemonType) ||
          !positive(m.durationMs)))
    ) {
      throw new Error('Invalid Game Master schema at ' + id + '; check renamed or obfuscated fields before publishing');
    }
  }
  const pokemon = gm.filter((e) => /^V\d{4}_POKEMON_/.test(e?.templateId) && e.data?.pokemonSettings).length;
  const moves = gm.filter((e) => e?.data?.moveSettings).length;
  if (pokemon < MIN_GM_POKEMON || moves < MIN_GM_MOVES) {
    throw new Error(`game master looks incomplete (${pokemon} Pokémon, ${moves} moves)`);
  }
}

/** Throws when a downloaded PvPoke gamemaster is not usable. */
export function checkPvpoke(pvpoke) {
  const count = Array.isArray(pvpoke?.pokemon) ? pvpoke.pokemon.length : 0;
  if (count < MIN_PVPOKE_POKEMON) throw new Error(`PvPoke gamemaster looks incomplete (${count} Pokémon)`);
}

/** Extracts move_name_XXXX -> Portuguese string from PokeMiners APK JSON (array or flat map). */
export function trimI18nPt(raw) {
  const out = {};
  if (Array.isArray(raw?.data)) {
    for (let i = 0; i + 1 < raw.data.length; i += 2) {
      const key = raw.data[i];
      const val = raw.data[i + 1];
      if (typeof key === 'string' && /^move_name_\d+$/.test(key) && typeof val === 'string') {
        out[key] = val;
      }
    }
    return out;
  }
  if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw)) {
      if (/^move_name_\d+$/.test(key) && typeof val === 'string') out[key] = val;
    }
  }
  return out;
}

/** Throws when a downloaded pt-BR localization file has too few move names. */
export function checkI18nPt(raw) {
  const count = Object.keys(trimI18nPt(raw)).length;
  if (count < MIN_GM_MOVES) throw new Error(`pt-BR localization looks incomplete (${count} moves)`);
}

/** The part of the game master the build reads. */
export const trimGameMaster = (gm) => gm.filter(isGameMasterTemplate);

/** The part of PvPoke's gamemaster the build reads. */
export const trimPvpoke = (pvpoke) => ({ timestamp: pvpoke.timestamp, pokemon: pvpoke.pokemon, moves: pvpoke.moves });

// One entry per line, like src/data/*.json, so refreshes diff well.
export function serializeSnapshot(value) {
  if (Array.isArray(value)) return '[\n' + value.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n';
  const lines = Object.entries(value).map(([key, v]) =>
    Array.isArray(v)
      ? `${JSON.stringify(key)}: [\n${v.map((x) => JSON.stringify(x)).join(',\n')}\n]`
      : `${JSON.stringify(key)}: ${JSON.stringify(v)}`
  );
  return '{\n' + lines.join(',\n') + '\n}\n';
}

async function downloadJson(url, fetchImpl, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) {
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': 'raid-lab-build' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.json();
}

/**
 * Loads one input: a local file when given, else the first source that
 * downloads and passes `check`, else the committed snapshot.
 * Returns the parsed value and a label saying where it came from.
 */
export async function loadSource({
  label,
  file,
  sources,
  check,
  snapshotPath,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
  warn = console.warn,
}) {
  if (file) {
    const value = JSON.parse(readFileSync(file, 'utf8'));
    check(value);
    return { value, from: `file: ${file}`, downloaded: false };
  }
  const failures = [];
  for (const source of sources) {
    try {
      const value = await downloadJson(source.url, fetchImpl, timeoutMs);
      check(value);
      if (failures.length) warn(`${label}: using fallback ${source.name} (${failures.join('; ')})`);
      return { value, from: source.url, downloaded: true };
    } catch (err) {
      failures.push(`${source.name}: ${err.message}`);
    }
  }
  if (!snapshotPath || !existsSync(snapshotPath)) {
    throw new Error(`${label}: every source failed and there is no snapshot (${failures.join('; ')})`);
  }
  warn(`${label}: every source failed, using the committed snapshot (${failures.join('; ')})`);
  const value = JSON.parse(readFileSync(snapshotPath, 'utf8'));
  check(value);
  return { value, from: `snapshot: ${snapshotPath}`, downloaded: false };
}

export function writeValidatedJsonAtomic(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  try {
    writeFileSync(tmpPath, content);
    JSON.parse(readFileSync(tmpPath, 'utf8'));
    renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failure if temp file was never created.
    }
    throw err;
  }
}

/** Rewrites snapshots atomically after verifying JSON readability (Section I.4.3). */
export function writeSnapshots(dir, { gameMaster, pvpoke, i18nPt }) {
  if (gameMaster) {
    writeValidatedJsonAtomic(join(dir, SNAPSHOT_FILES.gameMaster), serializeSnapshot(trimGameMaster(gameMaster)));
  }
  if (pvpoke) {
    writeValidatedJsonAtomic(join(dir, SNAPSHOT_FILES.pvpoke), serializeSnapshot(trimPvpoke(pvpoke)));
  }
  if (i18nPt) {
    writeValidatedJsonAtomic(join(dir, SNAPSHOT_FILES.i18nPt), JSON.stringify(trimI18nPt(i18nPt), null, 2) + '\n');
  }
}
