import { describe, expect, it } from 'vitest';
import { analyzeInvestmentRoi } from './investmentRoi';
import { buildLobbySearchString } from './searchStrings';

describe('investmentRoi pure engine', () => {
  it('shows higher Stardust efficiency on Lv. 30->40 than on XL Lv. 40->50', () => {
    const res = analyzeInvestmentRoi({
      pokemonId: 'mamoswine',
      fastMoveId: 'POWDER_SNOW',
      chargedMoveId: 'AVALANCHE',
      currentLevel: 30,
      ivs: [15, 15, 15],
      variant: 'normal',
    })!;
    expect(res).not.toBeNull();
    expect(res.coveredBosses.length).toBeGreaterThan(0);
    expect(res.metaCoveragePct).toBeGreaterThan(0);

    const to40 = res.milestones.find((m) => m.id === 'to40')!;
    const to50 = res.milestones.find((m) => m.id === 'to50')!;
    expect(to40.stardust).toBeGreaterThan(0);
    expect(to50.stardust).toBeGreaterThan(to40.stardust);
    expect(to50.xlCandy).toBe(296);
    expect(to40.gainPer100kDust).toBeGreaterThan(to50.gainPer100kDust);
    expect(to50.verdict).toBe('xl_tier');
  });

  it('computes Elite TM marginal gain for legacy moves like Mewtwo Psystrike', () => {
    const res = analyzeInvestmentRoi({
      pokemonId: 'mewtwo',
      fastMoveId: 'PSYCHO_CUT',
      chargedMoveId: 'PSYSTRIKE',
      currentLevel: 20,
      ivs: [15, 15, 15],
      variant: 'normal',
    })!;
    expect(res.usesEliteTm).toBe(true);
    expect(res.bestRegularMoveset).not.toBeNull();
    expect(res.eliteTmGainPct).toBeGreaterThan(0);
    expect(res.milestones.some((m) => m.id === 'to30')).toBe(true);
  });

  it('handles Lucky 50% dust discount, already-reached milestones, and invalid IDs', () => {
    const lucky = analyzeInvestmentRoi({
      pokemonId: 'machamp',
      fastMoveId: 'COUNTER',
      chargedMoveId: 'DYNAMIC_PUNCH',
      currentLevel: 40,
      ivs: [15, 15, 15],
      variant: 'lucky',
    })!;
    expect(lucky.milestones.find((m) => m.id === 'to40')?.verdict).toBe('already_reached');
    expect(lucky.milestones.find((m) => m.id === 'to50')?.stardust).toBe(125_000);

    expect(
      analyzeInvestmentRoi({
        pokemonId: 'nope',
        fastMoveId: 'COUNTER',
        chargedMoveId: 'DYNAMIC_PUNCH',
        currentLevel: 30,
        ivs: [15, 15, 15],
        variant: 'normal',
      })
    ).toBeNull();
  });

  it('builds language-independent lobby search strings from species IDs', () => {
    expect(buildLobbySearchString(['mewtwo', 'machamp', 'mewtwo_shadow'])).toBe('68,150');
    expect(buildLobbySearchString(['mewtwo_shadow'], { locale: 'pt', minCp: 3000, shadowOnly: true })).toBe(
      '150&sombroso&pc3000-'
    );
    expect(buildLobbySearchString(['mewtwo_shadow'], { locale: 'en', minCp: 3000, shadowOnly: true })).toBe(
      '150&shadow&cp3000-'
    );
    expect(buildLobbySearchString(['unknown_id'])).toBe('');

    const enShadowRoi = analyzeInvestmentRoi({
      pokemonId: 'mewtwo_shadow',
      fastMoveId: 'PSYCHO_CUT',
      chargedMoveId: 'PSYSTRIKE',
      currentLevel: 30,
      ivs: [15, 15, 15],
      variant: 'shadow',
      locale: 'en',
    })!;
    const ptShadowRoi = analyzeInvestmentRoi({
      pokemonId: 'mewtwo_shadow',
      fastMoveId: 'PSYCHO_CUT',
      chargedMoveId: 'PSYSTRIKE',
      currentLevel: 30,
      ivs: [15, 15, 15],
      variant: 'shadow',
      locale: 'pt',
    })!;
    expect(enShadowRoi.lobbySearchString).toBe('150&shadow');
    expect(ptShadowRoi.lobbySearchString).toBe('150&sombroso');
  });
});
