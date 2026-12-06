// Shared battle configs for tests. Not imported by app code.
import type { BattleConfig } from './types';

// Machamp (Counter / Dynamic Punch), level 40 hundo, vs a Tier 5 Tyranitar.
export function machampVsTyranitar(patch: Partial<BattleConfig> = {}): BattleConfig {
  return {
    attackerId: 'machamp',
    defenderId: 'tyranitar',
    atkLevel: 40,
    atkIV: 15,
    defIV: 15,
    staIV: 15,
    atkFastId: 'COUNTER',
    atkChargedId: 'DYNAMIC_PUNCH',
    atkShadow: false,
    defType1: 'Rock',
    defType2: 'Dark',
    defFastId: 'BITE',
    defChargedId: 'CRUNCH',
    bossShadow: false,
    bossShadowSubdued: false,
    raidTier: '5',
    customHp: 25000,
    weather: 'none',
    friendship: 1,
    megaAllyBoost: 1,
    partyPower: 1,
    adventureEffect: 'none',
    dodgeBoss: 1,
    ...patch,
  };
}
