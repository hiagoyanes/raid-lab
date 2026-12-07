#!/usr/bin/env node
// Regenerates src/data/pokemon.json and src/data/moves.json from the
// Pokémon GO game master, so stats, types, movepools and raid (PvE) move
// numbers come straight from the game instead of being typed in by hand.
//
// Usage:
//   node scripts/build-data.mjs                 # download the latest sources
//   node scripts/build-data.mjs --offline       # rebuild from data/snapshots/
//   node scripts/build-data.mjs --gm gm.json --pvpoke pvpoke.json   # local copies
//
// Sources (URLs, fallbacks and snapshots are in scripts/data-sources.mjs):
//   - Game master (alexelgt/game_masters mirror, PokeMiners as fallback):
//     stats, types, forms, megas, shadow eligibility, movepools and PvE move
//     power/energy/duration. This is the source of truth for every number.
//   - PvPoke game master: only used for the `released` flag and for the
//     list of forms worth keeping (it curates cosmetic forms out). The game
//     master has no "is this out yet" field.
//
// Anything the script could not take directly from the game master is listed
// in src/data/data-notes.json (see `notes` below), so guesses are visible.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GAME_MASTER_SOURCES,
  I18N_PT_SOURCES,
  PVPOKE_SOURCES,
  SNAPSHOT_FILES,
  checkGameMaster,
  checkI18nPt,
  checkPvpoke,
  loadSource,
  trimI18nPt,
  writeSnapshots,
  writeValidatedJsonAtomic,
} from './data-sources.mjs';

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(PKG_ROOT, '..', '..');
const DATA_DIR = join(PKG_ROOT, 'src');
const SNAPSHOT_DIR = join(PKG_ROOT, 'snapshots');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
if (args.includes('--help') || args.includes('-h')) {
  console.log(`Usage: node packages/data/scripts/build-data.mjs [options]

Options:
  --offline             Rebuild strictly from committed packages/data/snapshots/
  --dry-run             Run full ETL and Write-Audit contract checks without writing files
  --gm <path>           Read Game Master JSON from a local file
  --pvpoke <path>       Read PvPoke gamemaster JSON from a local file
  --i18n-pt <path>      Read pt-BR APK localization JSON from a local file
  -h, --help            Show this help message and exit`);
  process.exit(0);
}
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// In GitHub Actions a fallback shows up as a warning on the run page.
const warnFallback = (msg) => console.warn(process.env.GITHUB_ACTIONS ? `::warning::${msg}` : `warning: ${msg}`);

async function loadInputs() {
  const offline = args.includes('--offline');
  const snapshot = (file) => join(SNAPSHOT_DIR, file);
  const [gm, pvpoke, i18nPt] = await Promise.all([
    loadSource({
      label: 'game master',
      file: argValue('--gm') ?? (offline ? snapshot(SNAPSHOT_FILES.gameMaster) : undefined),
      sources: GAME_MASTER_SOURCES,
      check: checkGameMaster,
      snapshotPath: snapshot(SNAPSHOT_FILES.gameMaster),
      warn: warnFallback,
    }),
    loadSource({
      label: 'PvPoke',
      file: argValue('--pvpoke') ?? (offline ? snapshot(SNAPSHOT_FILES.pvpoke) : undefined),
      sources: PVPOKE_SOURCES,
      check: checkPvpoke,
      snapshotPath: snapshot(SNAPSHOT_FILES.pvpoke),
      warn: warnFallback,
    }),
    loadSource({
      label: 'pt-BR localization',
      file: argValue('--i18n-pt') ?? (offline ? snapshot(SNAPSHOT_FILES.i18nPt) : undefined),
      sources: I18N_PT_SOURCES,
      check: checkI18nPt,
      snapshotPath: snapshot(SNAPSHOT_FILES.i18nPt),
      warn: warnFallback,
    }),
  ]);
  // Repo-relative paths in data-notes.json, so the file doesn't change with the checkout location.
  for (const input of [gm, pvpoke, i18nPt]) input.from = input.from.replace(ROOT + '/', '');
  return { gm, pvpoke, i18nPt };
}

// ---------------------------------------------------------------------------
// Naming helpers
// ---------------------------------------------------------------------------

const titleCase = (s) =>
  s
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');

// AEROBLAST_PLUS_PLUS -> "Aeroblast++"
const moveName = (id) => titleCase(id.replace(/(_PLUS)+$/, '')) + '+'.repeat((id.match(/_PLUS/g) ?? []).length);

const gmType = (t) => (t ? t.replace('POKEMON_TYPE_', '') : null); // 'FIRE'
const pokeType = (t) => titleCase(gmType(t)); // 'Fire'

// Game master move ids that differ from the ids the app already uses.
const MOVE_ID_ALIASES = {
  FUTURESIGHT: 'FUTURE_SIGHT',
  TECHNO_BLAST_WATER: 'TECHNO_BLAST_DOUSE',
  PYROBALL: 'PYRO_BALL',
};

// VFX names on VM_MOVE_TEMP_EVOLUTION_MEGA_* templates that differ from base move ids.
const MEGA_VFX_ALIASES = {
  myst_fire: 'MYSTICAL_FIRE',
  futuresight: 'FUTURE_SIGHT',
};

// Display names the title-cased id gets wrong.
const MOVE_NAME_OVERRIDES = {
  X_SCISSOR: 'X-Scissor',
  V_CREATE: 'V-create',
  U_TURN: 'U-turn',
  POWER_UP_PUNCH: 'Power-Up Punch',
  LOCK_ON: 'Lock-On',
  DOUBLE_EDGE: 'Double-Edge',
  SUPER_POWER: 'Superpower',
  FUTURE_SIGHT: 'Future Sight',
  WILL_O_WISP: 'Will-O-Wisp',
  SOFT_BOILED: 'Soft-Boiled',
  NATURES_MADNESS: "Nature's Madness",
  FORCE_PALM: 'Force Palm',
};

// The Hidden Power a Pokémon gets depends on its IVs, so the game master has
// a single Normal-type HIDDEN_POWER_FAST. Raid calculators list one entry per
// possible type (every type except Normal and Fairy) with the same numbers.
const HIDDEN_POWER_TYPES = [
  'BUG',
  'DARK',
  'DRAGON',
  'ELECTRIC',
  'FIGHTING',
  'FIRE',
  'FLYING',
  'GHOST',
  'GRASS',
  'GROUND',
  'ICE',
  'POISON',
  'PSYCHIC',
  'ROCK',
  'STEEL',
  'WATER',
];

// Moves a Shadow Pokémon gets or loses only by being Shadow/Purified. They are
// useless in raids (Frustration) or impossible on a Shadow (Return).
const SHADOW_ONLY_NOISE = new Set(['FRUSTRATION', 'RETURN']);

// Form suffixes in the game master -> suffix used by the app's ids.
const FORM_SUFFIX = {
  ALOLA: 'alolan',
  GALARIAN: 'galarian',
  HISUIAN: 'hisuian',
  PALDEA: 'paldean',
};

// Species whose game-master id is spelled differently from the app's id.
const SPECIES_ID = {
  NIDORAN_FEMALE: 'nidoran_female',
  NIDORAN_MALE: 'nidoran_male',
  MR_MIME: 'mr_mime',
  MIME_JR: 'mime_jr',
  HO_OH: 'ho_oh',
  PORYGON_Z: 'porygon_z',
  FARFETCHD: 'farfetchd',
  SIRFETCHD: 'sirfetchd',
  FLABEBE: 'flabebe',
  TYPE_NULL: 'type_null',
};

// PvPoke ids whose game-master form is named differently.
const PVPOKE_TO_GM = {
  mewtwo_armored: 'mewtwo_a',
  tauros_aqua: 'tauros_paldea_aqua',
  tauros_blaze: 'tauros_paldea_blaze',
  tauros_combat: 'tauros_paldea_combat',
  zygarde: 'zygarde_fifty_percent',
  zygarde_10: 'zygarde_ten_percent',
  minior_meteor: 'minior',
  minior_core: 'minior_red', // every core colour has the same stats and moves
};

const MEGA_SUFFIX = {
  TEMP_EVOLUTION_MEGA: 'mega',
  TEMP_EVOLUTION_MEGA_X: 'mega_x',
  TEMP_EVOLUTION_MEGA_Y: 'mega_y',
  TEMP_EVOLUTION_PRIMAL: 'primal',
};
const MEGA_LABEL = {
  mega: 'Mega',
  mega_x: 'Mega X',
  mega_y: 'Mega Y',
  primal: 'Primal',
};

// ---------------------------------------------------------------------------

async function main() {
  const inputs = await loadInputs();
  const gm = inputs.gm.value;
  const pvpoke = inputs.pvpoke.value;
  const i18nPtMap = trimI18nPt(inputs.i18nPt.value);

  const anyDownloaded = inputs.gm.downloaded || inputs.pvpoke.downloaded || inputs.i18nPt.downloaded;
  const existingMeta = readExistingObject('data-meta.json');
  const generatedAt =
    !anyDownloaded && typeof existingMeta?.generatedAt === 'string'
      ? existingMeta.generatedAt
      : new Date().toISOString();

  const notes = {
    generatedAt,
    sources: {
      gameMaster: inputs.gm.from,
      released: inputs.pvpoke.from,
      i18nPt: inputs.i18nPt.from,
    },
    derivedMoves: [],
    moveFieldDefaults: [],
    releasedGuessed: [],
    pokemonFromPvpoke: [],
    pokemonOnlyInGameMaster: [],
    formChangeMoves: [],
    movesFromPvpoke: [],
    skippedMoves: [],
    unknownMoveRefs: [],
  };

  // Names the app already shows stay the same, so refreshing data does not
  // rename things under the user. New entries get a generated name.
  const oldMoves = readExisting('moves.json');
  const oldPokemon = readExisting('pokemon.json');
  const oldMoveName = new Map(oldMoves.map((m) => [m.id, m.name]));
  const oldPokemonName = new Map(oldPokemon.map((p) => [p.id, p.name]));

  // ------------------------------------------------------------- moves ----
  const moves = new Map();
  const movesPt = {};
  const gmMoveToAppId = new Map(); // game master id (string or number) -> app id

  for (const { templateId, data } of gm) {
    const s = data.moveSettings;
    if (!s) continue;
    // Max moves (VN_BM_*) are not part of a normal raid moveset; Mega signature
    // Plus moves (VM_MOVE_TEMP_EVOLUTION_MEGA_*) are ingested in the second pass below.
    if (templateId.startsWith('VM_MOVE_TEMP_EVOLUTION_MEGA_')) continue;
    const m = templateId.match(/^V(\d{4})_MOVE_(.+)$/);
    if (!m) {
      notes.skippedMoves.push(templateId);
      continue;
    }
    const moveNum = m[1];
    const rawName = m[2];
    // Usually a _FAST suffix, but e.g. WATER_GUN_FAST_BLASTOISE has it inside.
    const isFast = /_FAST(_|$)/.test(rawName);
    let id = rawName.replace(/_FAST(?=_|$)/, '');
    id = MOVE_ID_ALIASES[id] ?? id;
    gmMoveToAppId.set(s.movementId, id);
    gmMoveToAppId.set(rawName, id);
    // Move 0488 is missing from the current pt-BR snapshot.
    // https://bulbapedia.bulbagarden.net/wiki/Chilling_Water_(move)#In_other_languages
    const ptLabel = i18nPtMap[`move_name_${moveNum}`] ?? (moveNum === '0488' ? 'Água Fria' : undefined);
    if (ptLabel) movesPt[id] = ptLabel;

    const defaults = [];
    const power = s.power ?? (defaults.push('power'), 0);
    const energy = Math.abs(s.energyDelta ?? (defaults.push('energy'), 0));
    if (defaults.length) notes.moveFieldDefaults.push({ id, fields: defaults, value: 0 });

    moves.set(id, {
      id,
      name: oldMoveName.get(id) ?? MOVE_NAME_OVERRIDES[id] ?? moveName(id),
      type: gmType(s.pokemonType),
      power,
      energy,
      duration: s.durationMs / 1000,
      damageWindowStart: s.damageWindowStartMs != null ? s.damageWindowStartMs / 1000 : null,
      damageWindowEnd: s.damageWindowEndMs != null ? s.damageWindowEndMs / 1000 : null,
      category: isFast ? 'fast' : 'charged',
    });
  }

  // Second pass: ingest Mega Evolution signature Plus moves (VM_MOVE_TEMP_EVOLUTION_MEGA_*).
  for (const { templateId, data } of gm) {
    const s = data.moveSettings;
    if (!s || !templateId.startsWith('VM_MOVE_TEMP_EVOLUTION_MEGA_')) continue;
    const rawVfx = typeof s.vfxName === 'string' && s.vfxName ? s.vfxName : '';
    const baseMoveId = MEGA_VFX_ALIASES[rawVfx] ?? (rawVfx ? rawVfx.toUpperCase() : s.movementId);
    let id = `${baseMoveId}_PLUS`;
    const power = s.power ?? 0;
    const energy = Math.abs(s.energyDelta ?? 100);
    const duration = s.durationMs / 1000;
    const type = gmType(s.pokemonType);
    const existing = moves.get(id);
    if (existing && (existing.power !== power || existing.duration !== duration || existing.type !== type)) {
      const speciesMatch = templateId.match(/POKEMON_(.+)$/);
      const suffix = speciesMatch ? speciesMatch[1] : String(s.movementId);
      id = `${baseMoveId}_PLUS_${suffix}`;
    }
    gmMoveToAppId.set(s.movementId, id);
    const baseMove = moves.get(baseMoveId);
    if (movesPt[baseMoveId]) movesPt[id] = `${movesPt[baseMoveId]}+`;
    moves.set(id, {
      id,
      name: oldMoveName.get(id) ?? (baseMove ? `${baseMove.name}+` : moveName(id)),
      type,
      power,
      energy,
      duration,
      damageWindowStart: s.damageWindowStartMs != null ? s.damageWindowStartMs / 1000 : null,
      damageWindowEnd: s.damageWindowEndMs != null ? s.damageWindowEndMs / 1000 : null,
      category: 'charged',
    });
  }

  const hp = moves.get('HIDDEN_POWER');
  if (hp) {
    for (const t of HIDDEN_POWER_TYPES) {
      const id = `HIDDEN_POWER_${t}`;
      moves.set(id, {
        ...hp,
        id,
        name: oldMoveName.get(id) ?? `Hidden Power (${titleCase(t)})`,
        type: t,
      });
      notes.derivedMoves.push({
        id,
        from: 'HIDDEN_POWER_FAST',
        reason: 'type depends on IVs; numbers copied from the Normal-type entry',
      });
    }
  }

  const resolveMove = (ref, owner) => {
    const id = gmMoveToAppId.get(ref);
    if (id) return id;
    if (typeof ref === 'string') {
      const guess = MOVE_ID_ALIASES[ref.replace(/_FAST$/, '')] ?? ref.replace(/_FAST$/, '');
      if (moves.has(guess)) return guess;
    }
    notes.unknownMoveRefs.push({ pokemon: owner, move: ref });
    return null;
  };

  const expandMoves = (refs, owner) => {
    const out = [];
    for (const ref of refs ?? []) {
      const id = resolveMove(ref, owner);
      if (!id) continue;
      if (id === 'HIDDEN_POWER') {
        out.push(...HIDDEN_POWER_TYPES.map((t) => `HIDDEN_POWER_${t}`));
      } else {
        out.push(id);
      }
    }
    return [...new Set(out)];
  };

  // ----------------------------------------------------------- pokémon ----
  const pvpokeById = new Map(pvpoke.pokemon.map((p) => [p.speciesId, p]));

  // PvPoke's species list is the list of entries the app has always shown
  // (its ids match the app's ids). Every number still comes from the game
  // master; PvPoke only decides which forms exist and whether they are out.
  const norm = (id) => id.replace(/_/g, '');
  const speciesSlug = (pid) => SPECIES_ID[pid] ?? pid.toLowerCase();

  // Index the game master's pokémon templates by normalised id.
  const gmByKey = new Map();
  const gmSpeciesOf = new Map(); // key -> pokemonId
  const gmDexByPid = new Map(); // pokemonId -> National Pokédex number
  const gmFamilyByPid = new Map(); // pokemonId -> familyId
  const formlessByPid = new Map();
  for (const { templateId, data } of gm) {
    const s = data.pokemonSettings;
    const tplMatch = templateId.match(/^V(\d{4})_POKEMON_/);
    if (!s || !tplMatch || !s.stats?.baseAttack) continue;
    const dexNum = Number(tplMatch[1]);
    if (dexNum > 0 && s.pokemonId) gmDexByPid.set(s.pokemonId, dexNum);
    if (s.familyId && s.pokemonId) gmFamilyByPid.set(s.pokemonId, s.familyId);
    const base = speciesSlug(s.pokemonId);
    if (!s.form) {
      formlessByPid.set(s.pokemonId, s);
      continue;
    }
    let suffix = String(s.form);
    if (suffix.startsWith(`${s.pokemonId}_`)) suffix = suffix.slice(s.pokemonId.length + 1);
    const key = suffix.endsWith('NORMAL') ? norm(base) : norm(`${base}_${FORM_SUFFIX[suffix] ?? suffix.toLowerCase()}`);
    if (!gmByKey.has(key) || suffix.endsWith('NORMAL')) {
      gmByKey.set(key, s);
      gmSpeciesOf.set(key, s.pokemonId);
    }
  }
  // Species with no NORMAL form: the form-less template is the default.
  for (const [pid, s] of formlessByPid) {
    const key = norm(speciesSlug(pid));
    if (!gmByKey.has(key)) {
      gmByKey.set(key, s);
      gmSpeciesOf.set(key, pid);
    }
  }

  // Signature moves a form only gets by changing form (Crowned Zacian's
  // Behemoth Blade, Origin Dialga's Roar of Time, fusions, ...) live in the
  // formChange settings of the form it changes *from*, not in the movepool.
  const formMoveSwaps = new Map(); // GM form name -> { add: Set, remove: Set }
  for (const { data } of gm) {
    for (const fc of data.pokemonSettings?.formChange ?? []) {
      const r = fc.moveReassignment;
      if (!r) continue;
      for (const form of fc.availableForm ?? []) {
        const swap = formMoveSwaps.get(form) ?? { add: new Set(), remove: new Set() };
        for (const group of [...(r.cinematicMoves ?? []), ...(r.quickMoves ?? [])]) {
          for (const m of group.replacementMoves ?? []) swap.add.add(m);
          for (const m of group.existingMoves ?? []) swap.remove.add(m);
        }
        formMoveSwaps.set(form, swap);
      }
    }
  }
  const movepool = (s, id) => {
    let quick = [...(s.quickMoves ?? []), ...(s.eliteQuickMove ?? [])];
    let charged = [...(s.cinematicMoves ?? []), ...(s.eliteCinematicMove ?? [])];
    const swap = s.form ? formMoveSwaps.get(String(s.form)) : null;
    if (swap) {
      const isQuick = (m) => moves.get(resolveMove(m, id))?.category === 'fast';
      // Only drop the move it replaces if the form gains something in its place.
      charged = charged.filter((m) => !swap.remove.has(m) || swap.add.size === 0);
      for (const m of swap.add) (isQuick(m) ? quick : charged).push(m);
      notes.formChangeMoves.push({
        id,
        added: [...swap.add].map((m) => resolveMove(m, id)),
        replaced: [...swap.remove].map((m) => resolveMove(m, id)),
      });
    }
    // Elite TM moves: in the game master's elite lists, not the regular ones.
    const elite = expandMoves([...(s.eliteQuickMove ?? []), ...(s.eliteCinematicMove ?? [])], id);
    const regular = new Set(expandMoves([...(s.quickMoves ?? []), ...(s.cinematicMoves ?? [])], id));
    return {
      quick: expandMoves(quick, id),
      charged: expandMoves(charged, id).filter((m) => !SHADOW_ONLY_NOISE.has(m)),
      elite: elite.filter((m) => !regular.has(m)),
      _regular: regular,
    };
  };

  const typesOf = (t1, t2) => [pokeType(t1), t2 ? pokeType(t2) : null].filter(Boolean);
  const statKey = (e) => JSON.stringify([e.atk, e.def, e.sta, e.types]);

  const out = new Map();
  const usedGmKeys = new Set();
  const baseGmSettings = new Map(); // plain non-mega, non-shadow id -> GM pokemonSettings

  const released = (id) => {
    const p = pvpokeById.get(id);
    if (p && typeof p.released === 'boolean') return p.released;
    notes.releasedGuessed.push({ id, value: false, why: 'not in PvPoke; assumed unreleased' });
    return false;
  };

  const nameFor = (id, fallback) => oldPokemonName.get(id) ?? pvpokeById.get(id)?.speciesName ?? fallback;

  // Build the plain (non-shadow, non-mega) entry for a game-master template.
  // `rel` is the released flag; pass it when the entry may still be dropped
  // so a guessed flag is only logged for entries that are kept.
  const fromGm = (id, s, rel) => ({
    id,
    name: nameFor(id, titleCase(id)),
    dex: pvpokeById.get(id)?.dex ?? gmDexByPid.get(s.pokemonId),
    familyId: s.familyId ?? pvpokeById.get(id)?.family?.id ?? gmFamilyByPid.get(s.pokemonId),
    _gmBranches: s.evolutionBranch ?? formlessByPid.get(s.pokemonId)?.evolutionBranch ?? [],
    types: typesOf(s.type, s.type2),
    atk: s.stats.baseAttack,
    def: s.stats.baseDefense,
    sta: s.stats.baseStamina,
    ...movepool(s, id),
    released: rel ?? released(id),
  });

  const megaFromGm = (baseEntry, s, suffix, id) => {
    const evo = (s.tempEvoOverrides ?? []).find((e) => MEGA_SUFFIX[e.tempEvoId] === suffix);
    if (!evo?.stats) return null;
    const specialMoveId = evo.specialMove ? resolveMove(evo.specialMove, id) : null;
    const charged =
      specialMoveId && !baseEntry.charged.includes(specialMoveId)
        ? [...baseEntry.charged, specialMoveId]
        : baseEntry.charged;
    return {
      ...baseEntry,
      id,
      name: nameFor(id, `${baseEntry.name} (${MEGA_LABEL[suffix]})`),
      _gmBranches: [],
      types: evo.typeOverride1 ? typesOf(evo.typeOverride1, evo.typeOverride2) : baseEntry.types,
      atk: evo.stats.baseAttack,
      def: evo.stats.baseDefense,
      sta: evo.stats.baseStamina,
      charged,
      released: released(id),
    };
  };

  const fromPvpoke = (p) => {
    notes.pokemonFromPvpoke.push(p.speciesId);
    const basePid = String(p.speciesId).split('_')[0].toUpperCase();
    return {
      id: p.speciesId,
      name: nameFor(p.speciesId, p.speciesName),
      dex: p.dex ?? gmDexByPid.get(basePid),
      familyId: p.family?.id ?? gmFamilyByPid.get(basePid),
      _gmBranches: [],
      types: p.types.filter((t) => t && t !== 'none').map(titleCase),
      atk: p.baseStats.atk,
      def: p.baseStats.def,
      sta: p.baseStats.hp,
      quick: expandMoves(p.fastMoves, p.speciesId),
      charged: expandMoves(p.chargedMoves, p.speciesId).filter((m) => !SHADOW_ONLY_NOISE.has(m)),
      elite: expandMoves([...(p.legacyMoves ?? []), ...(p.eliteMoves ?? [])], p.speciesId),
      released: typeof p.released === 'boolean' ? p.released : false,
    };
  };

  const seenStats = new Map(); // pokemonId -> Set(statKey) of entries we emit
  const markSeen = (pid, e) => {
    const set = seenStats.get(pid) ?? new Set();
    set.add(statKey(e));
    seenStats.set(pid, set);
  };

  // The game master only lists moves a Pokémon can learn *today*. Legacy
  // moves (still on Pokémon people own, and Elite TM-able) and Smeargle's
  // Sketch movepool are missing from it, so take those from PvPoke.
  const PLACEHOLDER_FAST = new Set(['SPLASH', 'STRUGGLE']);
  const mergePvpokeMoves = (entry, p) => {
    if (!p) return;
    const placeholder =
      entry.quick.every((m) => PLACEHOLDER_FAST.has(m)) && p.fastMoves.some((m) => !PLACEHOLDER_FAST.has(m));
    if (!entry.quick.length || !entry.charged.length || placeholder) {
      entry.quick = expandMoves(p.fastMoves, entry.id);
      entry.charged = expandMoves(p.chargedMoves, entry.id).filter((m) => !SHADOW_ONLY_NOISE.has(m));
      notes.movesFromPvpoke.push({
        id: entry.id,
        why: placeholder ? 'game master movepool is a placeholder' : 'game master movepool is empty',
      });
      return;
    }
    const extra = expandMoves([...(p.legacyMoves ?? []), ...(p.eliteMoves ?? [])], entry.id).filter(
      (m) => !SHADOW_ONLY_NOISE.has(m)
    );
    // Legacy/elite per PvPoke counts as elite unless today's game master
    // movepool teaches it normally.
    const elite = new Set(entry.elite ?? []);
    for (const m of extra) if (!entry._regular?.has(m)) elite.add(m);
    entry.elite = [...elite];
    const added = [];
    for (const m of extra) {
      const list = moves.get(m)?.category === 'fast' ? entry.quick : entry.charged;
      if (!list.includes(m)) {
        list.push(m);
        added.push(m);
      }
    }
    if (added.length)
      notes.movesFromPvpoke.push({
        id: entry.id,
        why: 'legacy/elite move not in the game master movepool',
        moves: added,
      });
  };

  for (const p of pvpoke.pokemon) {
    const id = p.speciesId;
    // Tag, not suffix: Calyrex (Shadow Rider) is not a Shadow Pokémon.
    const shadow = (p.tags ?? []).includes('shadow');
    let baseId = shadow ? id.replace(/_shadow$/, '') : id;
    const megaMatch = baseId.match(/_(mega_x|mega_y|mega|primal)$/);
    const megaSuffix = megaMatch?.[1];
    if (megaSuffix) baseId = baseId.slice(0, -megaMatch[0].length);

    const key = gmByKey.has(norm(baseId)) ? norm(baseId) : norm(PVPOKE_TO_GM[baseId] ?? baseId);
    const s = gmByKey.get(key);
    let entry = null;
    if (s) {
      usedGmKeys.add(key);
      const base = fromGm(baseId, s, megaSuffix || shadow ? false : undefined);
      mergePvpokeMoves(base, pvpokeById.get(baseId) ?? p);
      if (megaSuffix) entry = megaFromGm(base, s, megaSuffix, id);
      else if (shadow) entry = { ...base, id, name: nameFor(id, `${base.name} (Shadow)`), released: released(id) };
      else {
        entry = base;
        baseGmSettings.set(id, s);
      }
      if (entry && !megaSuffix) markSeen(gmSpeciesOf.get(key), entry);
    }
    out.set(id, entry ?? fromPvpoke(p));
  }

  // Battle forms and new species in the game master that PvPoke does not
  // list yet. Cosmetic copies (same stats and types as a form we already
  // have) are skipped.
  for (const [key, s] of gmByKey) {
    if (usedGmKeys.has(key)) continue;
    const pid = gmSpeciesOf.get(key);
    const seen = seenStats.get(pid) ?? new Set();
    // A form-less template of a species we already cover is only a copy of
    // one of its forms (sometimes with stale types, e.g. Zacian).
    if (!s.form && seen.size) continue;
    const base = speciesSlug(pid);
    const suffix = key.slice(norm(base).length);
    const form = s.form ? String(s.form).slice(pid.length + 1) : '';
    const id = suffix ? `${base}_${FORM_SUFFIX[form] ?? form.toLowerCase()}` : base;
    if (out.has(id)) continue;
    const entry = fromGm(id, s, false);
    if (seen.has(statKey(entry))) continue;
    if (!oldPokemonName.has(id) && !pvpokeById.has(id)) {
      entry.name = suffix ? `${titleCase(pid)} (${titleCase(form)})` : titleCase(pid);
    }
    entry.released = released(id);
    markSeen(pid, entry);
    out.set(id, entry);
    notes.pokemonOnlyInGameMaster.push(id);
    if (s.shadow)
      out.set(`${id}_shadow`, {
        ...entry,
        id: `${id}_shadow`,
        name: `${entry.name} (Shadow)`,
        released: released(`${id}_shadow`),
      });
    for (const evo of s.tempEvoOverrides ?? []) {
      const sfx = MEGA_SUFFIX[evo.tempEvoId];
      const mid = `${id}_${sfx}`;
      if (sfx && !out.has(mid)) {
        const m = megaFromGm(entry, s, sfx, mid);
        if (m) out.set(mid, m);
      }
    }
  }

  // Emit Shadow forms present in the Game Master that PvPoke has not listed yet
  // (e.g. thundurus_therian_shadow). `released()` marks them unreleased until PvPoke lists them.
  for (const [id, s] of baseGmSettings) {
    if (!s.shadow) continue;
    const shadowId = `${id}_shadow`;
    if (out.has(shadowId)) continue;
    const baseEntry = out.get(id);
    if (!baseEntry) continue;
    out.set(shadowId, {
      ...baseEntry,
      id: shadowId,
      name: nameFor(shadowId, `${baseEntry.name} (Shadow)`),
      released: released(shadowId),
    });
  }
  const resolveEvoTargetId = (evoPid, evoForm, isShadowEntry) => {
    const base = speciesSlug(evoPid);
    let targetBase = null;
    if (evoForm) {
      let suffix = String(evoForm);
      if (suffix.startsWith(`${evoPid}_`)) suffix = suffix.slice(evoPid.length + 1);
      if (!suffix.endsWith('NORMAL')) {
        const mapped = FORM_SUFFIX[suffix] ?? suffix.toLowerCase();
        const candidate = `${base}_${mapped}`;
        if (out.has(candidate)) targetBase = candidate;
      }
    }
    if (!targetBase && out.has(base)) targetBase = base;
    if (!targetBase) {
      for (const id of out.keys()) {
        if (id.startsWith(`${base}_`) && !id.endsWith('_shadow') && !/_(mega|mega_x|mega_y|primal)$/.test(id)) {
          targetBase = id;
          break;
        }
      }
    }
    if (!targetBase) return null;
    if (isShadowEntry && out.has(`${targetBase}_shadow`)) return `${targetBase}_shadow`;
    return targetBase;
  };

  const pokemonList = [...out.values()]
    .map(({ _regular, _gmBranches, elite, dex, familyId, ...e }) => {
      const learnable = new Set([...e.quick, ...e.charged]);
      const kept = [...new Set(elite ?? [])].filter((m) => learnable.has(m)).sort();
      const isShadowEntry = e.id.endsWith('_shadow');
      const seenTargets = new Set();
      const evolutions = [];
      for (const b of _gmBranches ?? []) {
        if (b.temporaryEvolution || !b.evolution) continue;
        const targetId = resolveEvoTargetId(b.evolution, b.form, isShadowEntry);
        if (!targetId || targetId === e.id || seenTargets.has(targetId)) continue;
        seenTargets.add(targetId);
        const evoItem = { id: targetId };
        if (typeof b.candyCost === 'number' && b.candyCost > 0) evoItem.candy = b.candyCost;
        if (b.noCandyCostViaTrade) evoItem.tradeFree = true;
        if (typeof b.evolutionItemRequirement === 'string') {
          evoItem.item = b.evolutionItemRequirement.replace(/^ITEM_/, '').toLowerCase();
        } else if (typeof b.lureItemRequirement === 'string') {
          evoItem.item = b.lureItemRequirement.replace(/^ITEM_TROY_DISK_/, 'lure_').toLowerCase();
        }
        evolutions.push(evoItem);
      }
      // Keep `released` last and only write optional fields when present.
      const { released: rel, ...rest } = e;
      return {
        ...rest,
        ...(typeof dex === 'number' && dex > 0 ? { dex } : {}),
        ...(typeof familyId === 'string' && familyId ? { familyId } : {}),
        ...(evolutions.length ? { evolutions } : {}),
        ...(kept.length ? { elite: kept } : {}),
        released: rel,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  const movesList = [...moves.values()].sort((a, b) => a.id.localeCompare(b.id));

  // Moves with no damage window are normally ones Niantic never finished
  // (no power, no window). Flag them so nobody trusts their DPS.
  for (const m of movesList) {
    if (m.damageWindowStart == null) {
      notes.moveFieldDefaults.push({ id: m.id, fields: ['damageWindowStart', 'damageWindowEnd'], value: null });
    }
  }

  notes.movesFromPvpoke = [...new Map(notes.movesFromPvpoke.map((n) => [n.id, n])).values()];
  notes.formChangeMoves = [...new Map(notes.formChangeMoves.map((n) => [n.id, n])).values()];
  const sortedMovesPt = Object.fromEntries(Object.entries(movesPt).sort(([a], [b]) => a.localeCompare(b)));
  const missingRefs = new Set(pokemonList.flatMap((p) => [...p.quick, ...p.charged]).filter((m) => !moves.has(m)));

  // Write-Audit-Publish data quality circuit breakers (Overlay F.2 & Section I.4.3):
  // abort before touching any output file if structural invariants fail.
  auditGeneratedData({ pokemonList, movesList, missingRefs, sortedMovesPt });

  if (!dryRun) {
    // Only save new fallbacks after their inputs pass the generated-data audit.
    writeSnapshots(SNAPSHOT_DIR, {
      gameMaster: inputs.gm.downloaded ? inputs.gm.value : null,
      pvpoke: inputs.pvpoke.downloaded ? inputs.pvpoke.value : null,
      i18nPt: inputs.i18nPt.downloaded ? inputs.i18nPt.value : null,
    });
    writeAtomicJsonLines(join(DATA_DIR, 'moves.json'), movesList);
    writeValidatedJsonAtomic(join(DATA_DIR, 'moves-pt.json'), JSON.stringify(sortedMovesPt, null, 2) + '\n');
    writeAtomicJsonLines(join(DATA_DIR, 'pokemon.json'), pokemonList);
    writeValidatedJsonAtomic(join(DATA_DIR, 'data-notes.json'), JSON.stringify(notes, null, 2) + '\n');
    // Tiny file the app imports to show how fresh the data is (data-notes.json is too big to bundle).
    writeValidatedJsonAtomic(
      join(DATA_DIR, 'data-meta.json'),
      JSON.stringify({ generatedAt: notes.generatedAt }) + '\n'
    );
  }

  const oldIds = new Set(oldPokemon.map((p) => p.id));
  const newIds = new Set(pokemonList.map((p) => p.id));
  const oldMoveIds = new Set(oldMoves.map((m) => m.id));
  console.log(`moves:   ${movesList.length} (was ${oldMoves.length})${dryRun ? ' [dry-run]' : ''}`);
  console.log(`pokémon: ${pokemonList.length} (was ${oldPokemon.length})${dryRun ? ' [dry-run]' : ''}`);
  console.log(`added pokémon:   ${[...newIds].filter((i) => !oldIds.has(i)).join(', ') || '-'}`);
  console.log(`removed pokémon: ${[...oldIds].filter((i) => !newIds.has(i)).join(', ') || '-'}`);
  console.log(
    `added moves:     ${
      movesList
        .filter((m) => !oldMoveIds.has(m.id))
        .map((m) => m.id)
        .join(', ') || '-'
    }`
  );
  console.log(`removed moves:   ${[...oldMoveIds].filter((i) => !moves.has(i)).join(', ') || '-'}`);
  console.log(`move refs with no move data: ${[...missingRefs].join(', ') || 'none'}`);
  console.log(
    `released flags guessed: ${notes.releasedGuessed.length}; unknown move refs: ${notes.unknownMoveRefs.length}`
  );
}

function auditGeneratedData({ pokemonList, movesList, missingRefs, sortedMovesPt }) {
  if (pokemonList.length < 1000 || movesList.length < 300) {
    throw new Error(
      `Data contract failed: implausible counts (${pokemonList.length} Pokémon, ${movesList.length} moves)`
    );
  }
  const ptCount = Object.keys(sortedMovesPt ?? {}).length;
  if (ptCount < 300) {
    throw new Error(`Data contract failed: implausible pt-BR move count (${ptCount} localized moves)`);
  }
  if (missingRefs.size > 0) {
    throw new Error(`Data contract failed: dangling move references (${[...missingRefs].join(', ')})`);
  }
  const seenPokemon = new Set();
  for (const p of pokemonList) {
    if (seenPokemon.has(p.id)) throw new Error(`Data contract failed: duplicate Pokémon id "${p.id}"`);
    seenPokemon.add(p.id);
    if (
      !(p.atk > 0 && p.def > 0 && p.sta > 0) ||
      !Array.isArray(p.types) ||
      p.types.length === 0 ||
      !(typeof p.dex === 'number' && p.dex > 0) ||
      !(typeof p.familyId === 'string' && p.familyId.length > 0)
    ) {
      throw new Error(`Data contract failed: invalid base stats, types, dex, or familyId on "${p.id}"`);
    }
  }
  const seenMoves = new Set();
  for (const m of movesList) {
    if (seenMoves.has(m.id)) throw new Error(`Data contract failed: duplicate move id "${m.id}"`);
    seenMoves.add(m.id);
    if (!(m.duration > 0)) throw new Error(`Data contract failed: non-positive duration on move "${m.id}"`);
  }
}

function readExisting(file) {
  try {
    return JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
  } catch {
    return [];
  }
}

function readExistingObject(file) {
  try {
    const parsed = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

// One entry per line: valid JSON, and refreshes show up as readable diffs.
function writeAtomicJsonLines(targetPath, list) {
  writeValidatedJsonAtomic(targetPath, '[\n' + list.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
