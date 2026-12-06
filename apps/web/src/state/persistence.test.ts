import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { machampVsTyranitar } from '@raid-lab/engine/testFixtures';
import {
  configFromHash,
  configToHash,
  detectLocale,
  loadInitialConfig,
  loadPrefs,
  loadSavedTeam,
  loadSnapshots,
  sanitizeConfig,
  saveConfig,
  savePrefs,
  saveSavedTeam,
  saveSnapshots,
} from './persistence';
import { FakeWindow } from './testFakes';

const defaults = machampVsTyranitar();

describe('sanitizeConfig', () => {
  it('returns the defaults for non-objects', () => {
    expect(sanitizeConfig(null, defaults)).toBe(defaults);
    expect(sanitizeConfig('x', defaults)).toBe(defaults);
  });

  it('keeps valid fields and drops ones with the wrong type', () => {
    const out = sanitizeConfig({ atkLevel: 50, atkIV: 'high', weather: 'rainy' }, defaults);
    expect(out.atkLevel).toBe(50);
    expect(out.atkIV).toBe(defaults.atkIV);
    expect(out.weather).toBe('rainy');
  });

  it('rejects unknown Pokémon and repairs unknown moves and enums', () => {
    expect(sanitizeConfig({ attackerId: 'missingno' }, defaults)).toBe(defaults);
    expect(sanitizeConfig({ defenderId: 'constructor' }, defaults)).toBe(defaults);
    expect(sanitizeConfig({ atkFastId: 'toString' }, defaults).atkFastId).toBe(defaults.atkFastId);
    const out = sanitizeConfig({ atkFastId: 'NOPE', weather: 'acid_rain', megaAllyBoost: 2, raidTier: '9' }, defaults);
    expect(out.atkFastId).toBe(defaults.atkFastId);
    expect(out.weather).toBe(defaults.weather);
    expect(out.megaAllyBoost).toBe(defaults.megaAllyBoost);
    expect(out.raidTier).toBe(defaults.raidTier);
  });

  it('clamps level and IVs, ignores non-finite numbers, and rejects hostile modifier/type values (DEF-03)', () => {
    const out = sanitizeConfig(
      {
        atkLevel: 99,
        atkIV: 20,
        defIV: -3,
        staIV: 7.6,
        customHp: Number.NaN,
        partyPower: -10,
        friendship: 100_000,
        dodgeBoss: -5,
        adventureEffect: 'hacked',
        defType1: 'NotAType',
        defType2: 'AlsoNotAType',
      },
      defaults
    );
    expect(out.atkLevel).toBe(51);
    expect([out.atkIV, out.defIV, out.staIV]).toEqual([15, 0, 8]);
    expect(out.customHp).toBe(defaults.customHp);
    expect(out.partyPower).toBe(defaults.partyPower);
    expect(out.friendship).toBe(defaults.friendship);
    expect(out.dodgeBoss).toBe(defaults.dodgeBoss);
    expect(out.adventureEffect).toBe(defaults.adventureEffect);
    expect(out.defType1).toBe('Rock');
    expect(out.defType2).toBe('Dark');
  });
});

describe('URL hash', () => {
  it('is empty when nothing differs from the defaults', () => {
    expect(configToHash(defaults, defaults)).toBe('');
  });

  it('round-trips a changed config including bossShadowSubdued', () => {
    const changed = {
      ...defaults,
      weather: 'cloudy' as const,
      atkLevel: 50,
      attackerId: 'lucario',
      bossShadow: true,
      bossShadowSubdued: true,
    };
    const hash = configToHash(changed, defaults);
    expect(hash.startsWith('#s=')).toBe(true);
    expect(configFromHash(hash, defaults)).toEqual(changed);
  });

  it.each([0, 1_000_001])('preserves the effective HP of legacy custom raid links with HP %i', (customHp) => {
    const hash = configToHash({ ...defaults, raidTier: 'custom', customHp }, defaults);
    expect(configFromHash(hash, defaults)?.customHp).toBe(customHp || 25_000);
  });

  it('ignores a missing, corrupt, or oversized hash', () => {
    expect(configFromHash('', defaults)).toBeNull();
    expect(configFromHash('#s=%%%not-base64', defaults)).toBeNull();
    expect(configFromHash(`#s=${'a'.repeat(5000)}`, defaults)).toBeNull();
  });
});

describe('without a browser', () => {
  it('starts from the defaults and has no snapshots', () => {
    expect(loadInitialConfig(defaults)).toBe(defaults);
    expect(loadSnapshots(defaults)).toEqual([]);
  });
});

describe('with a browser', () => {
  let fakeWindow: FakeWindow;
  beforeEach(() => {
    fakeWindow = new FakeWindow();
    vi.stubGlobal('window', fakeWindow);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('saves the config to storage and the URL, then loads it back', () => {
    const changed = { ...defaults, weather: 'windy' as const };
    saveConfig(changed, defaults);
    expect(fakeWindow.location.hash.startsWith('#s=')).toBe(true);
    expect(loadInitialConfig(defaults)).toEqual(changed);
    fakeWindow.location.hash = '';
    expect(loadInitialConfig(defaults)).toEqual(changed);
  });

  it('stores prefs and snapshots, dropping malformed snapshots', () => {
    savePrefs({ locale: 'en', darkMode: true });
    expect(loadPrefs()).toEqual({ locale: 'en', darkMode: true });
    saveSnapshots([{ id: 'a', label: 'Machamp', config: defaults }]);
    fakeWindow.localStorage.setItem(
      'raidlab_snapshots_v1',
      JSON.stringify([...JSON.parse(fakeWindow.localStorage.getItem('raidlab_snapshots_v1')!), { id: 1 }])
    );
    expect(loadSnapshots(defaults)).toEqual([{ id: 'a', label: 'Machamp', config: defaults }]);
  });
});

describe('saved team', () => {
  beforeEach(() => vi.stubGlobal('window', new FakeWindow()));
  afterEach(() => vi.unstubAllGlobals());

  const member = {
    id: 'm1',
    pokemonId: 'machamp',
    level: 40,
    atkIV: 15,
    defIV: 15,
    staIV: 15,
    fastMoveId: 'COUNTER',
    chargedMoveId: 'DYNAMIC_PUNCH',
    isShadow: false,
    createdAt: 0,
  };

  it('round-trips valid members (with optional second charged move) and drops malformed ones', () => {
    const dualMove = { ...member, id: 'm2', secondChargedMoveId: 'ROCK_SLIDE' };
    saveSavedTeam([
      member,
      dualMove,
      { ...member, id: 'bad', level: 'forty' } as unknown as typeof member,
      { ...member, id: 'bad2', secondChargedMoveId: 123 } as unknown as typeof member,
    ]);
    expect(loadSavedTeam()).toEqual([member, dualMove]);
  });

  it('keeps previously supported team sizes and long nicknames', () => {
    const team = Array.from({ length: 5001 }, (_, index) => ({
      ...member,
      id: String(index),
      nickname: index === 0 ? 'a'.repeat(65) : undefined,
    }));
    saveSavedTeam(team);
    expect(loadSavedTeam()).toEqual(team);
  });

  it('is empty when nothing or garbage is stored', () => {
    expect(loadSavedTeam()).toEqual([]);
    (window as unknown as FakeWindow).localStorage.setItem('raidlab_saved_team_v1', '{not json');
    expect(loadSavedTeam()).toEqual([]);
  });
});

describe('detectLocale', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('picks pt for Portuguese browsers and en otherwise', () => {
    vi.stubGlobal('navigator', { language: 'pt-BR' });
    expect(detectLocale()).toBe('pt');
    vi.stubGlobal('navigator', { language: 'en-US' });
    expect(detectLocale()).toBe('en');
  });
});
