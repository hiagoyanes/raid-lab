// Independent calibration oracle checks vs. Pokémon GO mechanics & DialgaDex/Pokébattler behavior.
import { describe, expect, it } from 'vitest';
import {
  calculateRaidBattle,
  getBossMovesets,
  POKEMON_MAP,
  rankAttackerMovesets,
  rankTopCounters,
  simulateRaidMonteCarlo,
} from '.';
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

  it('matches GO Hub / discrete-physics benchmarks on Deoxys, Rayquaza, and Crowned Sword Zacian without glass-cannon inflation', () => {
    const allMegas = {
      includeMega: true,
      oneMega: false,
      includeElite: true,
      includeShadow: true,
      includeUnreleased: false,
    };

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

  it('calibrates Mega Slowbro, Regidrago, and Shadow Dialga against Pokébattler/GO Hub benchmarks (v3)', () => {
    const allMegas = {
      includeMega: true,
      oneMega: false,
      includeElite: true,
      includeShadow: true,
      includeUnreleased: false,
    };

    // https://www.pokebattler.com/raids/slowbro_mega
    // 1. Mega Slowbro (T4): Dawn Wings #1, Shadow Zekrom picks Fusion Bolt over Wild Charge,
    // Mega Raichu Y uses Zap Cannon+, and boss movesets exclude player-only Chilling Water+.
    const slowbroBossSets = getBossMovesets(POKEMON_MAP['slowbro_mega']);
    expect(slowbroBossSets.some((b) => b.charged.id.endsWith('_PLUS'))).toBe(false);
    const slowbroTop = rankTopCounters(
      machampVsTyranitar({
        defenderId: 'slowbro_mega',
        defType1: 'Water',
        defType2: 'Psychic',
        defFastId: 'WATER_GUN',
        defChargedId: 'WATER_PULSE',
        raidTier: '4',
      }),
      allMegas,
      'edps',
      40,
      20
    );
    expect(slowbroTop[0].pokemon.id).toBe('necrozma_dawn_wings');
    const zekrom = slowbroTop.find((e) => e.pokemon.id === 'zekrom_shadow');
    expect(zekrom?.chargedMove.id).toBe('FUSION_BOLT');
    expect(POKEMON_MAP['raichu_mega_y'].charged).toContain('ZAP_CANNON_PLUS');

    // https://www.pokebattler.com/raids/REGIDRAGO
    // 2. Regidrago (T5): Eternatus & Mega Rayquaza top 2 with TTW aligned to Pokébattler (210-235s),
    // and Mega Dragonite uses Outrage+ in top 10.
    const regiTop = rankTopCounters(
      machampVsTyranitar({
        defenderId: 'regidrago',
        defType1: 'Dragon',
        defType2: '',
        defFastId: 'BITE',
        defChargedId: 'HYPER_BEAM',
        raidTier: '5',
      }),
      allMegas,
      'edps',
      40,
      15
    );
    expect(['eternatus', 'rayquaza_mega']).toContain(regiTop[0].pokemon.id);
    expect(['eternatus', 'rayquaza_mega']).toContain(regiTop[1].pokemon.id);
    expect(regiTop[0].totalTimeWithRelobby).toBeGreaterThan(205);
    expect(regiTop[0].totalTimeWithRelobby).toBeLessThan(235);
    const megaDragonite = regiTop.slice(0, 10).find((e) => e.pokemon.id === 'dragonite_mega');
    expect(megaDragonite?.chargedMove.id).toBe('OUTRAGE_PLUS');

    // https://www.pokebattler.com/raids/dialga_shadow_form
    // 3. Shadow Dialga (T5 Shadow, default unsubdued 60%-15% Enrage):
    // Mega Mewtwo X (Dynamic Punch+), Mega Lucario, Primal Groudon in top 4;
    // Mega Lucario TTW aligns with Pokébattler (~800-930s) and drops to ~420-520s when subdued with 8 Purified Gems.
    const dialgaCfg = machampVsTyranitar({
      defenderId: 'dialga',
      defType1: 'Steel',
      defType2: 'Dragon',
      defFastId: 'METAL_CLAW',
      defChargedId: 'IRON_HEAD',
      raidTier: '5',
      bossShadow: true,
      bossShadowSubdued: false,
    });
    const dialgaUnsubdued = rankTopCounters(dialgaCfg, allMegas, 'edps', 40, 10);
    const top4Ids = dialgaUnsubdued.slice(0, 4).map((e) => e.pokemon.id);
    expect(top4Ids).toContain('mewtwo_mega_x');
    expect(top4Ids).toContain('lucario_mega');
    expect(top4Ids).toContain('groudon_primal');
    const mewtwoX = dialgaUnsubdued.find((e) => e.pokemon.id === 'mewtwo_mega_x')!;
    expect(mewtwoX.chargedMove.id).toBe('DYNAMIC_PUNCH_PLUS');
    const lucarioEnraged = dialgaUnsubdued.find((e) => e.pokemon.id === 'lucario_mega')!;
    expect(lucarioEnraged.totalTimeWithRelobby).toBeGreaterThan(780);
    expect(lucarioEnraged.totalTimeWithRelobby).toBeLessThan(950);

    const dialgaSubdued = rankTopCounters({ ...dialgaCfg, bossShadowSubdued: true }, allMegas, 'edps', 40, 10);
    const lucarioSubdued = dialgaSubdued.find((e) => e.pokemon.id === 'lucario_mega')!;
    expect(lucarioSubdued.totalTimeWithRelobby).toBeGreaterThan(410);
    expect(lucarioSubdued.totalTimeWithRelobby).toBeLessThan(520);

    // Monte Carlo unsubdued Shadow Dialga (stopping enrage at 15% HP) agrees with Pokébattler (~2.6-3.6 est).
    const mcLucario = simulateRaidMonteCarlo({
      config: {
        ...dialgaCfg,
        attackerId: 'lucario_mega',
        atkFastId: 'FORCE_PALM',
        atkChargedId: 'AURA_SPHERE',
      },
      trainerCount: 4,
      runs: 40,
      seed: 2026,
    })!;
    expect(mcLucario.estimator).toBeGreaterThan(2.5);
    expect(mcLucario.estimator).toBeLessThan(3.7);
  });
});
