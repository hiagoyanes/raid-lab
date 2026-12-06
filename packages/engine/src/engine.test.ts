import { describe, expect, it } from 'vitest';
import { machampVsTyranitar } from './testFixtures';
import {
  CPM_TABLE,
  POKEMON_MAP,
  BATTLE,
  attackerRates,
  bossPressure,
  calculateRaidBattle,
  computeCp,
  getBossMovesets,
  getRaidTierInfo,
  soloTimeline,
  trainersNeeded,
  MOVES_MAP,
  getCPM,
  getMegaMultiplier,
  getWeatherMultiplier,
  rankTopCounters,
} from '.';

describe('CP multiplier table', () => {
  it('covers every half level from 1 to 53 (Mega Lv 4)', () => {
    const levels = Object.keys(CPM_TABLE)
      .map(Number)
      .sort((a, b) => a - b);
    expect(levels).toHaveLength(105);
    expect(levels[0]).toBe(1);
    expect(levels[levels.length - 1]).toBe(53);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i - 1]).toBe(0.5);
      expect(CPM_TABLE[levels[i]]).toBeGreaterThan(CPM_TABLE[levels[i - 1]]);
    }
  });

  it('matches official values', () => {
    expect(getCPM(1)).toBe(0.094);
    expect(getCPM(1.5)).toBeCloseTo(0.13513743, 7);
    expect(getCPM(15)).toBeCloseTo(0.51739395, 8);
    expect(getCPM(20)).toBe(0.5974);
    expect(getCPM(25)).toBe(0.667934);
    expect(getCPM(30)).toBe(0.7317);
    expect(getCPM(35)).toBe(0.76156384);
    expect(getCPM(39.5)).toBeCloseTo(0.78747359, 7);
    expect(getCPM(40)).toBe(0.7903);
    expect(getCPM(50)).toBe(0.8403);
    expect(getCPM(51)).toBe(0.8453);
    expect(getCPM(53)).toBe(0.8553);
  });

  it('snaps to the nearest half level and clamps to 1..53', () => {
    expect(getCPM(40.3)).toBe(getCPM(40.5));
    expect(getCPM(0)).toBe(getCPM(1));
    expect(getCPM(60)).toBe(getCPM(53));
  });

  it('gives the well-known hundo CPs', () => {
    const cp = (id: string, level: number) => computeCp(POKEMON_MAP[id], level, 15, 15, 15);
    expect(cp('mewtwo', 40)).toBe(4178);
    expect(cp('mewtwo', 50)).toBe(4724);
    expect(cp('groudon', 20)).toBe(2351);
    expect(cp('groudon', 25)).toBe(2939);
    expect(cp('rayquaza', 20)).toBe(2191);
    expect(cp('machamp', 40)).toBe(3056);
  });
});

describe('weather boost', () => {
  it('only boosts move types the weather boosts', () => {
    expect(getWeatherMultiplier('FIGHTING', 'cloudy')).toBe(1.2);
    expect(getWeatherMultiplier('FIGHTING', 'sunny')).toBe(1);
    expect(getWeatherMultiplier('FIRE', 'sunny')).toBe(1.2);
    expect(getWeatherMultiplier('DARK', 'fog')).toBe(1.2);
    expect(getWeatherMultiplier('ICE', 'none')).toBe(1);
  });

  it('Machamp vs Tyranitar: base damage per hit', () => {
    const r = calculateRaidBattle(machampVsTyranitar())!;
    expect(r.fastDmg).toBe(23);
    expect(r.chargedDmg).toBe(147);
    expect(r.fastsNeeded).toBe(6);
    expect(r.cycleTime).toBe(8.5);
  });

  it('cloudy weather boosts Fighting moves', () => {
    const r = calculateRaidBattle(machampVsTyranitar({ weather: 'cloudy' }))!;
    expect(r.fastWeather).toBe(1.2);
    expect(r.fastDmg).toBe(27);
    expect(r.chargedDmg).toBe(176);
  });

  it('weather that does not boost Fighting changes nothing for the attacker', () => {
    const base = calculateRaidBattle(machampVsTyranitar())!;
    const sunny = calculateRaidBattle(machampVsTyranitar({ weather: 'sunny' }))!;
    expect(sunny.fastDmg).toBe(base.fastDmg);
    expect(sunny.chargedDmg).toBe(base.chargedDmg);
    expect(sunny.dps).toBe(base.dps);
  });

  it('fog boosts the boss Dark moves but not the Fighting attacker', () => {
    const base = calculateRaidBattle(machampVsTyranitar())!;
    const fog = calculateRaidBattle(machampVsTyranitar({ weather: 'fog' }))!;
    expect(fog.fastDmg).toBe(base.fastDmg);
    expect(fog.chargedDmg).toBe(base.chargedDmg);
    expect(fog.bossDps).toBeGreaterThan(base.bossDps);
    // More damage taken means more energy, so slightly more DPS.
    expect(fog.dps).toBeGreaterThan(base.dps);
  });
});

describe('Mega boost', () => {
  const p = (id: string) => POKEMON_MAP[id];

  it('is off without any Mega', () => {
    expect(getMegaMultiplier('FIGHTING', p('machamp'))).toBe(1);
    expect(getMegaMultiplier('FIGHTING', p('machamp'), 1)).toBe(1);
  });

  it('Megas and Primals never self-boost without an ally Mega', () => {
    expect(getMegaMultiplier('GHOST', p('gengar_mega'))).toBe(1);
    expect(getMegaMultiplier('POISON', p('gengar_mega'))).toBe(1);
    expect(getMegaMultiplier('ELECTRIC', p('kyogre_primal'))).toBe(1);
    expect(getMegaMultiplier('GRASS', p('groudon_primal'))).toBe(1);
    expect(getMegaMultiplier('PSYCHIC', p('rayquaza_mega'))).toBe(1);
  });

  it('an ally Mega adds the boost the player picked', () => {
    expect(getMegaMultiplier('FIGHTING', p('machamp'), 1.1)).toBe(1.1);
    expect(getMegaMultiplier('FIGHTING', p('machamp'), 1.3)).toBe(1.3);
    expect(getMegaMultiplier('GHOST', p('gengar_mega'), 1.1)).toBe(1.1);
    expect(getMegaMultiplier('FIGHTING', p('gengar_mega'), 1.3)).toBe(1.3);
  });

  it('Machamp with a same-type Mega ally (1.3x)', () => {
    const r = calculateRaidBattle(machampVsTyranitar({ megaAllyBoost: 1.3 }))!;
    expect(r.fastMega).toBe(1.3);
    expect(r.fastDmg).toBe(30);
  });

  it('Machamp with an other-type Mega ally (1.1x)', () => {
    const r = calculateRaidBattle(machampVsTyranitar({ megaAllyBoost: 1.1 }))!;
    expect(r.fastMega).toBe(1.1);
    expect(r.fastDmg).toBe(25);
  });

  it('top counters do not apply false self-boost to Mega attackers', () => {
    const config = machampVsTyranitar();
    const filters = {
      includeShadow: false,
      includeMega: true,
      oneMega: false,
      includeElite: true,
      includeUnreleased: false,
    };
    const list = rankTopCounters(config, filters, 'edps', 40, 2000);
    const lucario = list.find((e) => e.pokemon.id === 'lucario_mega')!;
    expect(lucario).toBeDefined();
    const bossSets = getBossMovesets(POKEMON_MAP[config.defenderId]);
    const meanDirectEdps =
      bossSets.reduce((acc, ms) => {
        const direct = calculateRaidBattle({
          ...config,
          attackerId: 'lucario_mega',
          atkFastId: lucario.fastMove.id,
          atkChargedId: lucario.chargedMove.id,
          defFastId: ms.fast.id,
          defChargedId: ms.charged.id,
        })!;
        expect(direct.fastMega).toBe(1);
        return acc + direct.edps;
      }, 0) / bossSets.length;
    expect(lucario.edps).toBeCloseTo(meanDirectEdps, 10);
  });
});

describe('battle model', () => {
  const counter = () => MOVES_MAP['COUNTER'];
  const dynamicPunch = () => MOVES_MAP['DYNAMIC_PUNCH'];

  it('carries leftover energy over (continuous energy model)', () => {
    // Counter 9 energy / 1.0s, Dynamic Punch 50 energy / 2.5s, no damage taken.
    const r = attackerRates(counter(), 23, dynamicPunch(), 147, 0, 0);
    const expected = (23 * 50 + 147 * 9) / (50 * 1 + 9 * 2.5);
    expect(r.dps).toBeCloseTo(expected, 10);
    // Higher than the whole-cycle model, which wastes 4 energy per cycle.
    expect(r.dps).toBeGreaterThan((6 * 23 + 147) / 8.5);
  });

  it('gains 0.5 energy per HP lost', () => {
    const calm = attackerRates(counter(), 23, dynamicPunch(), 147, 0, 0);
    const hit = attackerRates(counter(), 23, dynamicPunch(), 147, 10, 0);
    expect(hit.energyFromDamage).toBe(5);
    expect(hit.dps).toBeGreaterThan(calm.dps);
  });

  it('dodging costs attack time', () => {
    const r = attackerRates(counter(), 23, dynamicPunch(), 147, 0, 0.1);
    const full = attackerRates(counter(), 23, dynamicPunch(), 147, 0, 0);
    expect(r.dps).toBeCloseTo(full.dps * 0.9, 10);
  });

  it('boss waits 2s on average between moves and uses its charged move half the time', () => {
    const bite = MOVES_MAP['BITE'];
    const crunch = MOVES_MAP['CRUNCH'];
    const p = bossPressure(200, 150, ['Normal'], bite, crunch, 'none', false);
    const interval = 0.5 * (bite.duration + BATTLE.bossAttackDelay) + 0.5 * (crunch.duration + BATTLE.bossAttackDelay);
    expect(p.dps).toBeCloseTo((0.5 * p.fastDmg + 0.5 * p.chargedDmg) / interval, 10);
    const dodged = bossPressure(200, 150, ['Normal'], bite, crunch, 'none', true);
    expect(dodged.chargedDmg).toBeLessThan(p.chargedDmg);
    expect(dodged.fastDmg).toBe(p.fastDmg);
  });

  it('swaps take 1s and relobby only every 6 faints', () => {
    // 13 Pokémon used = 12 faints = 2 relobbies + 10 swaps.
    const t = soloTimeline(1300, 10, 100);
    expect(t.pokemonUsed).toBe(13);
    expect(t.faints).toBe(12);
    expect(t.overhead).toBe(10 * BATTLE.swapSeconds + 2 * BATTLE.relobbySeconds);
    expect(t.total).toBeCloseTo(130 + t.overhead, 10);
  });

  it('uses each tier timer', () => {
    expect(getRaidTierInfo('1', 0).timer).toBe(180);
    expect(getRaidTierInfo('3', 0).timer).toBe(180);
    expect(getRaidTierInfo('4', 0)).toEqual({ hp: 9000, cpm: 0.79, timer: 300 });
    expect(getRaidTierInfo('5', 0).timer).toBe(300);
    expect(getRaidTierInfo('custom', 5000).hp).toBe(5000);
  });

  it('recommends the smallest group that beats the timer', () => {
    // 15000 HP at 20 DPS: 750s solo, so 3 trainers (250s each + swaps).
    const g = trainersNeeded(15000, 20, 600, 300);
    expect(g.trainers).toBe(3);
    expect(g.time).toBeLessThanOrEqual(300);
  });

  it('can solo when the solo time fits the timer', () => {
    const r = calculateRaidBattle(machampVsTyranitar({ raidTier: '3' }))!;
    expect(r.raidTime).toBe(180);
    expect(r.canSolo).toBe(r.totalTimeWithRelobby <= 180);
    expect(r.canSolo).toBe(r.recommended === 1);
  });

  it('boss movesets skip Elite TM moves', () => {
    const mewtwo = POKEMON_MAP['mewtwo'];
    const sets = getBossMovesets(mewtwo);
    expect(sets.length).toBeGreaterThan(0);
    for (const s of sets) {
      expect(mewtwo.elite ?? []).not.toContain(s.fast.id);
      expect(mewtwo.elite ?? []).not.toContain(s.charged.id);
    }
  });
});

describe('top counters filters', () => {
  const config = machampVsTyranitar({
    defenderId: 'mewtwo',
    defType1: 'Psychic',
    defType2: '',
    defFastId: 'PSYCHO_CUT',
    defChargedId: 'PSYCHIC',
  });
  const base = { includeShadow: true, includeMega: true, includeUnreleased: false };

  it('keeps at most one Mega when asked', () => {
    const list = rankTopCounters(config, { ...base, oneMega: true, includeElite: true }, 'er', 40, 40);
    const megas = list.filter((e) => /_mega|_primal/.test(e.pokemon.id));
    expect(megas.length).toBeLessThanOrEqual(1);
  });

  it('drops legacy moves when Elite TM moves are excluded', () => {
    const list = rankTopCounters(config, { ...base, oneMega: false, includeElite: false }, 'er', 40, 40);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((e) => !e.usesElite)).toBe(true);
  });
});
