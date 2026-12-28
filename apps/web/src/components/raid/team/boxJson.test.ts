import { describe, expect, it } from 'vitest';
import { parseBoxJson, serializeBoxJson } from './boxJson';

describe('boxJson accountless backup serializer & validator', () => {
  it('round-trips valid SavedTeamPokemon entries and drops hostile/invalid entries', () => {
    const sample = [
      {
        id: 'm1',
        nickname: 'Boss Slayer',
        pokemonId: 'mewtwo',
        level: 40,
        atkIV: 15,
        defIV: 15,
        staIV: 15,
        fastMoveId: 'PSYCHO_CUT',
        chargedMoveId: 'PSYSTRIKE',
        isShadow: false,
        createdAt: 1000,
      },
    ];
    const json = serializeBoxJson(sample);
    expect(parseBoxJson(json)).toEqual(sample);

    const mixed = parseBoxJson(
      JSON.stringify([
        sample[0],
        {
          pokemonId: '__proto__',
          fastMoveId: 'PSYCHO_CUT',
          chargedMoveId: 'PSYSTRIKE',
          level: 40,
          atkIV: 15,
          defIV: 15,
          staIV: 15,
        },
        {
          pokemonId: 'mewtwo',
          fastMoveId: 'NOPE',
          chargedMoveId: 'PSYSTRIKE',
          level: 40,
          atkIV: 15,
          defIV: 15,
          staIV: 15,
        },
      ])
    );
    expect(mixed).toHaveLength(1);
    expect(parseBoxJson('not-json')).toBeNull();
    expect(parseBoxJson('')).toBeNull();
  });

  it('allows level 53 for Mega/Primal entries and drops non-Mega entries above 51', () => {
    const megaEntry = {
      id: 'mega53',
      pokemonId: 'rayquaza_mega',
      level: 53,
      atkIV: 15,
      defIV: 15,
      staIV: 15,
      fastMoveId: 'DRAGON_TAIL',
      chargedMoveId: 'DRAGON_ASCENT',
      isShadow: false,
      createdAt: 2000,
    };
    const invalidStd = {
      id: 'std52',
      pokemonId: 'mewtwo',
      level: 52,
      atkIV: 15,
      defIV: 15,
      staIV: 15,
      fastMoveId: 'PSYCHO_CUT',
      chargedMoveId: 'PSYSTRIKE',
      isShadow: false,
      createdAt: 2001,
    };
    const parsed = parseBoxJson(serializeBoxJson([megaEntry, invalidStd]));
    expect(parsed).toEqual([megaEntry]);
  });
});
