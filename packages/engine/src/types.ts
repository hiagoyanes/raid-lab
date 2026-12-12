import type { Move, Pokemon, PokemonType } from '@raid-lab/data';
export type { Move, Pokemon, PokemonEvolution, PokemonType } from '@raid-lab/data';

export type RaidTier = '1' | '3' | '4' | '5' | '6' | '7' | 'custom';
export type AdventureEffect = 'none' | 'blade' | 'bash';
export type WeatherCondition = 'none' | 'sunny' | 'rainy' | 'partly_cloudy' | 'cloudy' | 'windy' | 'snow' | 'fog';

export interface BattleConfig {
  attackerId: string;
  defenderId: string;
  atkLevel: number;
  atkIV: number;
  defIV: number;
  staIV: number;
  atkFastId: string;
  atkChargedId: string;
  atkShadow: boolean;
  defType1: PokemonType;
  defType2: PokemonType | '';
  defFastId: string;
  defChargedId: string;
  bossShadow: boolean;
  raidTier: RaidTier;
  customHp: number;
  weather: WeatherCondition;
  friendship: number;
  /** Boost from a Mega ally in the raid: 1 (none), 1.1 or 1.3. Megas do not boost themselves. */
  megaAllyBoost: number;
  /** Party Power player count: 1 (off), 2 (duo), 3 (trio), or 4 (quad). */
  partyPower: number;
  superMegaLevel?: number;
  soloMega?: boolean;
  relobbySeconds?: number;
  adventureEffect: AdventureEffect;
  /** 1 = no dodging; 0.25 = dodge every boss charged move (75% less damage, costs time). */
  dodgeBoss: number;
}

export interface BossScenario {
  fast: Move;
  charged: Move;
  /** Solo time including swaps and relobbies, in seconds. */
  totalTime: number;
}

export interface BossScenarios {
  /** Boss moveset that is easiest for this attacker (shortest solo time). */
  best: BossScenario;
  /** Boss moveset that is hardest for this attacker (longest solo time). */
  worst: BossScenario;
  /** Mean solo time over every boss moveset. */
  averageTime: number;
  movesetCount: number;
}

export interface CalculationResult {
  attacker: Pokemon;
  defender: Pokemon;
  fastMove: Move;
  chargedMove: Move;
  defFast: Move;
  defCharged: Move;
  attackerCp: number;
  atkStat: number;
  defStat: number;
  staStat: number;
  fastDmg: number;
  chargedDmgBase: number;
  chargedDmg: number;
  fastEff: number;
  chargedEff: number;
  fastSTAB: number;
  chargedSTAB: number;
  fastWeather: number;
  chargedWeather: number;
  fastMega: number;
  chargedMega: number;
  bossFastEff: number;
  bossChargedEff: number;
  fastsNeeded: number;
  cycleDmg: number;
  cycleTime: number;
  dps: number;
  /** Calibrated effective DPS including expected death energy loss and 2.5s average swap/relobby downtime per life. */
  edps: number;
  /** Effective average charged-move multiplier from Party Power (1..2). */
  effectivePartyMult: number;
  bossDps: number;
  ttf: number;
  tdo: number;
  bossHp: number;
  timeToWin: number;
  faintsSolo: number;
  faintsTeam: number;
  teamSize: number;
  /** Solo time including swaps after each faint and relobbies every 6 faints. */
  totalTimeWithRelobby: number;
  /** Time for the recommended group (each trainer's share + their overhead). */
  teamTime: number;
  /** Fraction of the attacker's time spent dodging. */
  dodgeTimeFraction: number;
  /** Energy per second the attacker gains from damage taken. */
  energyFromDamagePerSec: number;
  raidTime: number;
  canSolo: boolean;
  recommended: number;
  doubleWeakTypes: PokemonType[];
  weakTypes: PokemonType[];
  /** Best / average / worst solo time over every boss moveset; null if the boss has none. */
  bossScenarios: BossScenarios | null;
}

export interface MovesetRankEntry {
  fastMove: Move;
  chargedMove: Move;
  dps: number;
  edps: number;
  tdo: number;
  timeToWin: number;
  canSolo: boolean;
  fastEff: number;
  chargedEff: number;
  fastSTAB: number;
  chargedSTAB: number;
  usesElite: boolean;
  isCurrent: boolean;
  /** True when active Party Power (2-4 players) changed the optimal moveset compared to solo play. */
  partyPowerShifted?: boolean;
  partyPowerMovesetChanged?: boolean;
  soloMoveset?: string;
}

export interface ComparisonSnapshot {
  id: string;
  label: string;
  config: BattleConfig;
  result: CalculationResult;
}

export type TopCounterSort = 'edps' | 'dps' | 'tdo' | 'er';

export interface TopCounterFilters {
  includeMega: boolean;
  /** Keep only the best Mega/Primal (a raid party can only have one active). */
  oneMega: boolean;
  /** Allow Elite TM / legacy moves. */
  includeElite: boolean;
  includeShadow: boolean;
  includeUnreleased: boolean;
}

export interface TopCounterEntry {
  pokemon: Pokemon;
  fastMove: Move;
  chargedMove: Move;
  isShadow: boolean;
  usesElite: boolean;
  attackerCp: number;
  dps: number;
  edps: number;
  tdo: number;
  er: number;
  timeToWin: number;
  totalTimeWithRelobby: number;
  recommended: number;
  canSolo: boolean;
  fastEff: number;
  chargedEff: number;
  fastSTAB: number;
  chargedSTAB: number;
  /** True when active Party Power (2-4 players) changed this counter's optimal moveset compared to solo play. */
  partyPowerShifted?: boolean;
  partyPowerMovesetChanged?: boolean;
  soloMoveset?: string;
}

export interface SavedTeamPokemon {
  id: string;
  nickname?: string;
  pokemonId: string;
  level: number;
  atkIV: number;
  defIV: number;
  staIV: number;
  fastMoveId: string;
  chargedMoveId: string;
  /** Optional second charged move unlocked on the Pokémon (e.g. from Poke Genie's Charge Move 2). */
  secondChargedMoveId?: string;
  isShadow: boolean;
  createdAt: number;
}
