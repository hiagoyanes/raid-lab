import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkGameMaster,
  checkPvpoke,
  loadSource,
  serializeSnapshot,
  trimGameMaster,
  writeSnapshots,
} from './data-sources.mjs';

// Smallest inputs that pass the sanity checks (1,000 Pokémon, 300 moves).
const fakeGameMaster = () => [
  ...Array.from({ length: 1000 }, (_, i) => ({
    templateId: `V${String(i + 1).padStart(4, '0')}_POKEMON_TEST`,
    data: {
      pokemonSettings: {
        pokemonId: 'TEST',
        type: 'NORMAL',
        stats: { baseAttack: 100, baseDefense: 100, baseStamina: 100 },
      },
    },
  })),
  ...Array.from({ length: 300 }, (_, i) => ({
    templateId: `V${String(i).padStart(4, '0')}_MOVE_TEST`,
    data: { moveSettings: { power: 10, movementId: 'TEST', pokemonType: 'NORMAL', durationMs: 500 } },
  })),
  { templateId: 'ACCESSIBILITY_CLIENT_SETTINGS', data: { accessibilitySettings: { enabled: true } } },
];
it('rejects renamed GM fields before writing', () => {
  const gm = fakeGameMaster();
  gm[0].data.pokemonSettings = { obA: 'TEST' };
  expect(() => checkGameMaster(gm)).toThrow('V0001_POKEMON_TEST');
});
const fakePvpoke = () => ({
  timestamp: '2026-11-24',
  cups: [{ name: 'great' }],
  pokemon: Array.from({ length: 1000 }, (_, i) => ({ speciesId: `p${i}` })),
  moves: [{ moveId: 'TACKLE' }],
});

/** Fetch stand-in that answers each URL from a table: a value, an HTTP status, or a thrown error. */
class FakeFetch {
  constructor(responses) {
    this.responses = responses;
    this.requested = [];
    this.signals = [];
    this.fetch = this.fetch.bind(this);
  }
  async fetch(url, init = {}) {
    this.requested.push(url);
    this.signals.push(init.signal);
    const answer = this.responses[url];
    if (answer instanceof Error) throw answer;
    if (typeof answer === 'number') return { ok: false, status: answer, json: async () => null };
    return { ok: true, status: 200, json: async () => answer };
  }
}

const sources = [
  { name: 'primary', url: 'https://primary.test/gm.json' },
  { name: 'fallback', url: 'https://fallback.test/gm.json' },
];

describe('loadSource', () => {
  it('uses the primary source when it works', async () => {
    const fake = new FakeFetch({ [sources[0].url]: fakeGameMaster() });
    const warnings = [];
    const result = await loadSource({
      label: 'gm',
      sources,
      check: checkGameMaster,
      fetchImpl: fake.fetch,
      warn: (m) => warnings.push(m),
    });
    expect(result.from).toBe(sources[0].url);
    expect(result.downloaded).toBe(true);
    expect(fake.requested).toEqual([sources[0].url]);
    expect(fake.signals[0]).toBeInstanceOf(AbortSignal);
    expect(warnings).toEqual([]);
  });

  it('falls back to the next source when the primary is gone, and warns', async () => {
    const fake = new FakeFetch({ [sources[0].url]: 404, [sources[1].url]: fakeGameMaster() });
    const warnings = [];
    const result = await loadSource({
      label: 'gm',
      sources,
      check: checkGameMaster,
      fetchImpl: fake.fetch,
      warn: (m) => warnings.push(m),
    });
    expect(result.from).toBe(sources[1].url);
    expect(warnings[0]).toContain('primary: GET https://primary.test/gm.json -> 404');
  });

  it('skips a source whose file is truncated', async () => {
    const fake = new FakeFetch({ [sources[0].url]: fakeGameMaster().slice(0, 50), [sources[1].url]: fakeGameMaster() });
    const result = await loadSource({
      label: 'gm',
      sources,
      check: checkGameMaster,
      fetchImpl: fake.fetch,
      warn: () => {},
    });
    expect(result.from).toBe(sources[1].url);
  });

  it('uses the committed snapshot when every source fails', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'raid-lab-'));
    const snapshotPath = join(dir, 'gm.json');
    writeFileSync(snapshotPath, serializeSnapshot(trimGameMaster(fakeGameMaster())));
    const fake = new FakeFetch({ [sources[0].url]: new Error('network down'), [sources[1].url]: 500 });
    const warnings = [];
    const result = await loadSource({
      label: 'gm',
      sources,
      check: checkGameMaster,
      snapshotPath,
      fetchImpl: fake.fetch,
      warn: (m) => warnings.push(m),
    });
    expect(result.from).toBe(`snapshot: ${snapshotPath}`);
    expect(result.downloaded).toBe(false);
    expect(result.value).toHaveLength(1300);
    expect(warnings[0]).toContain('committed snapshot');
  });

  it('fails loudly when every source fails and there is no snapshot', async () => {
    const fake = new FakeFetch({ [sources[0].url]: 404, [sources[1].url]: 404 });
    await expect(
      loadSource({
        label: 'gm',
        sources,
        check: checkGameMaster,
        snapshotPath: '/nonexistent.json',
        fetchImpl: fake.fetch,
      })
    ).rejects.toThrow('every source failed');
  });
});

describe('sanity checks', () => {
  it('rejects a game master without enough Pokémon or moves', () => {
    expect(() => checkGameMaster({})).toThrow('not an array');
    expect(() => checkGameMaster(fakeGameMaster().slice(0, 999))).toThrow('looks incomplete');
    expect(() => checkGameMaster(fakeGameMaster())).not.toThrow();
  });

  it('rejects a PvPoke file without its Pokémon list', () => {
    expect(() => checkPvpoke({ pokemon: [] })).toThrow('looks incomplete');
    expect(() => checkPvpoke(fakePvpoke())).not.toThrow();
  });
});

describe('writeSnapshots', () => {
  it('keeps only the parts the build reads, one entry per line, and round-trips', () => {
    const dir = mkdtempSync(join(tmpdir(), 'raid-lab-'));
    writeSnapshots(dir, { gameMaster: fakeGameMaster(), pvpoke: fakePvpoke() });

    const gmText = readFileSync(join(dir, 'game-master.json'), 'utf8');
    const gm = JSON.parse(gmText);
    expect(gm).toHaveLength(1300);
    expect(gm.some((e) => e.templateId === 'ACCESSIBILITY_CLIENT_SETTINGS')).toBe(false);
    expect(gmText.split('\n')).toHaveLength(1300 + 3);

    const pvpoke = JSON.parse(readFileSync(join(dir, 'pvpoke.json'), 'utf8'));
    expect(Object.keys(pvpoke)).toEqual(['timestamp', 'pokemon', 'moves']);
    expect(() => checkPvpoke(pvpoke)).not.toThrow();
  });
});
