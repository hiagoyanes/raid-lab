import type { BattleConfig } from '@raid-lab/engine/types';
import { POKEMON_MAP } from '@raid-lab/engine';

function createInitialConfig(): BattleConfig {
  // Fixed ids, checked by defaultConfig.test.ts against the generated data.
  const attacker = POKEMON_MAP['rayquaza_mega'];
  const defender = POKEMON_MAP['giratina_origin'];
  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    atkLevel: 40,
    atkIV: 15,
    defIV: 15,
    staIV: 15,
    atkFastId: 'DRAGON_TAIL',
    atkChargedId: 'DRAGON_ASCENT',
    atkShadow: false,
    defType1: defender.types[0],
    defType2: defender.types[1] ?? '',
    defFastId: 'SHADOW_CLAW',
    defChargedId: 'SHADOW_BALL',
    bossShadow: false,
    raidTier: '5',
    customHp: 25000,
    weather: 'none',
    friendship: 1,
    megaAllyBoost: 1,
    partyPower: 1,
    superMegaLevel: 1,
    soloMega: false,
    relobbySeconds: 10,
    adventureEffect: 'none',
    dodgeBoss: 1,
  };
}

/** Config for a first visit: Mega Rayquaza vs Giratina (Origin), Tier 5. */
export const DEFAULT_CONFIG = createInitialConfig();
