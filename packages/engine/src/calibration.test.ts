// Independent calibration oracle checks vs. Pokémon GO mechanics & DialgaDex/Pokébattler behavior.
import { describe, expect, it } from 'vitest';
import { calculateRaidBattle, rankAttackerMovesets, rankTopCounters, simulateRaidMonteCarlo } from '.';
import { machampVsTyranitar } from './testFixtures';

describe('Math v2 calibration oracles', () => {
  it('does not inflate Mega Rayquaza or Mega Lucario solo DPS with a false self-1.3x boost', () => {
    const megaLucarioSolo = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'lucario_mega',
        atkFastId: 'FORCE_PALM',
        atkChargedId: 'AURA_SPHERE',
        megaAllyBoost: 1,
      })
    )!;
    const megaLucarioWithAlly = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'lucario_mega',
        atkFastId: 'FORCE_PALM',
        atkChargedId: 'AURA_SPHERE',
        megaAllyBoost: 1.3,
      })
    )!;
    expect(megaLucarioSolo.fastMega).toBe(1);
    expect(megaLucarioSolo.chargedMega).toBe(1);
    expect(megaLucarioWithAlly.dps).toBeGreaterThan(megaLucarioSolo.dps * 1.2);
  });

  it('penalizes glass cannons more heavily in eDPS than bulky attackers', () => {
    const glass = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'gengar',
        atkFastId: 'SHADOW_CLAW',
        atkChargedId: 'SHADOW_BALL',
        defenderId: 'mewtwo',
        defType1: 'Psychic',
        defType2: '',
        defFastId: 'CONFUSION',
        defChargedId: 'PSYCHIC',
      })
    )!;
    const bulky = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'tyranitar',
        atkFastId: 'BITE',
        atkChargedId: 'BRUTAL_SWING',
        defenderId: 'mewtwo',
        defType1: 'Psychic',
        defType2: '',
        defFastId: 'CONFUSION',
        defChargedId: 'PSYCHIC',
      })
    )!;
    const glassRelDrop = (glass.dps - glass.edps) / glass.dps;
    const bulkyRelDrop = (bulky.dps - bulky.edps) / bulky.dps;
    expect(glassRelDrop).toBeGreaterThan(bulkyRelDrop);
  });

  it('gives 0.5s fast moves a higher Party Power multiplier than slow fast moves', () => {
    const psychoCut = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'mewtwo',
        atkFastId: 'PSYCHO_CUT',
        atkChargedId: 'PSYSTRIKE',
        defenderId: 'machamp',
        defType1: 'Fighting',
        defType2: '',
        defFastId: 'COUNTER',
        defChargedId: 'DYNAMIC_PUNCH',
        partyPower: 2,
      })
    )!;
    const confusion = calculateRaidBattle(
      machampVsTyranitar({
        attackerId: 'mewtwo',
        atkFastId: 'CONFUSION',
        atkChargedId: 'PSYSTRIKE',
        defenderId: 'machamp',
        defType1: 'Fighting',
        defType2: '',
        defFastId: 'COUNTER',
        defChargedId: 'DYNAMIC_PUNCH',
        partyPower: 2,
      })
    )!;
    expect(psychoCut.effectivePartyMult).toBeGreaterThan(confusion.effectivePartyMult);
    // Verify moveset ranking runs cleanly with Party Power active.
    const ranked = rankAttackerMovesets(
      machampVsTyranitar({
        attackerId: 'mewtwo',
        atkFastId: 'CONFUSION',
        atkChargedId: 'PSYSTRIKE',
        defenderId: 'machamp',
        defType1: 'Fighting',
        defType2: '',
        defFastId: 'COUNTER',
        defChargedId: 'DYNAMIC_PUNCH',
        partyPower: 2,
      })
    );
    expect(ranked.length).toBeGreaterThan(0);
  });

  it('keeps Monte Carlo Estimator aligned with analytical recommended trainers', () => {
    const cfg = machampVsTyranitar({ raidTier: '5' });
    const analytical = calculateRaidBattle(cfg)!;
    const mc = simulateRaidMonteCarlo({ config: cfg, trainerCount: analytical.recommended, runs: 100, seed: 2026 })!;
    expect(Math.abs(mc.estimator - analytical.recommended)).toBeLessThan(1.5);
  });

  const allMegas = {
    includeMega: true,
    oneMega: false,
    includeElite: true,
    includeShadow: true,
    includeUnreleased: false,
  };

  it('matches the Deoxys benchmark without glass-cannon inflation', () => {
    // 1. Deoxys (Normal): Dawn Wings Necrozma #1, Mega Tyranitar & Mega Mewtwo Y top 6, Pheromosa NOT in top 15.
    const deoxysTop = rankTopCounters(
      machampVsTyranitar({
        defenderId: 'deoxys',
        defType1: 'Psychic',
        defType2: '',
        defFastId: 'ZEN_HEADBUTT',
        defChargedId: 'PSYCHO_BOOST',
        raidTier: '5',
      }),
      allMegas,
      'edps',
      40,
      20
    );
    expect(deoxysTop[0].pokemon.id).toBe('necrozma_dawn_wings');
    expect(deoxysTop[0].edps).toBeGreaterThan(46);
    expect(deoxysTop[0].edps).toBeLessThan(56);
    expect(deoxysTop.slice(0, 6).some((e) => e.pokemon.id === 'tyranitar_mega')).toBe(true);
    expect(deoxysTop.slice(0, 6).some((e) => e.pokemon.id === 'mewtwo_mega_y')).toBe(true);
    expect(deoxysTop.slice(0, 15).some((e) => e.pokemon.id === 'pheromosa')).toBe(false);
  });
  it('matches the Rayquaza benchmark', () => {
    // 2. Rayquaza: White Kyurem #1, Black Kyurem #2, Mega Mewtwo Y & Shadow Mamoswine in top 6.
    const rayTop = rankTopCounters(
      machampVsTyranitar({
        defenderId: 'rayquaza',
        defType1: 'Dragon',
        defType2: 'Flying',
        defFastId: 'DRAGON_TAIL',
        defChargedId: 'BREAKING_SWIPE',
        raidTier: '5',
      }),
      allMegas,
      'edps',
      40,
      20
    );
    expect(rayTop[0].pokemon.id).toBe('kyurem_white');
    expect(rayTop[0].edps).toBeGreaterThan(52);
    expect(rayTop[0].edps).toBeLessThan(61);
    expect(rayTop[1].pokemon.id).toBe('kyurem_black');
    expect(rayTop[1].edps).toBeGreaterThan(45);
    expect(rayTop[1].edps).toBeLessThan(54);
    expect(rayTop.slice(0, 6).some((e) => e.pokemon.id === 'mewtwo_mega_y')).toBe(true);
    expect(rayTop.slice(0, 6).some((e) => e.pokemon.id === 'mamoswine_shadow')).toBe(true);
  });
  it('matches the Crowned Sword Zacian benchmark', () => {
    // 3. Crowned Sword Zacian: Mega Delphox #1, Mega Charizard Y & Primal Groudon in top 6, Deoxys (Attack) NOT in top 30.
    const zacianTop = rankTopCounters(
      machampVsTyranitar({
        defenderId: 'zacian_crowned_sword',
        defType1: 'Fairy',
        defType2: 'Steel',
        defFastId: 'METAL_CLAW',
        defChargedId: 'BEHEMOTH_BLADE',
        raidTier: '5',
      }),
      allMegas,
      'edps',
      40,
      30
    );
    expect(['delphox_mega', 'blacephalon']).toContain(zacianTop[0].pokemon.id);
    expect(zacianTop[0].edps).toBeGreaterThan(24);
    expect(zacianTop[0].edps).toBeLessThan(29);
    expect(zacianTop.slice(0, 6).some((e) => e.pokemon.id === 'delphox_mega')).toBe(true);
    expect(zacianTop.slice(0, 6).some((e) => e.pokemon.id === 'charizard_mega_y')).toBe(true);
    expect(zacianTop.slice(0, 6).some((e) => e.pokemon.id === 'groudon_primal')).toBe(true);
    expect(zacianTop.some((e) => e.pokemon.id === 'deoxys_attack')).toBe(false);
  });
});

it('models one Mega per rejoin separately from six identical attackers', () => {
  const base = machampVsTyranitar({
    attackerId: 'abomasnow_mega',
    atkFastId: 'RAZOR_LEAF',
    atkChargedId: 'ENERGY_BALL',
  });
  const six = calculateRaidBattle(base)!;
  const one = calculateRaidBattle({ ...base, soloMega: true, relobbySeconds: 15 })!;
  expect(one.edps).toBeLessThan(six.edps);
  expect(one.totalTimeWithRelobby - one.timeToWin).toBeCloseTo(one.faintsSolo * 15, 5);
});
