import { estimateMaxPhase, type MaxAttacker, type MaxAttackTurns, type MaxBoss, type MaxMoveLevel } from './maxBattle';
import { computeDamage, getCPM } from './stats';
import { getEffectiveness, getSTAB } from './typeChart';
import type { Move, Pokemon } from './types';

type BattleMove = Pick<Move, 'type' | 'power' | 'duration'>;
export interface MaxFighter extends MaxAttacker {
  pokemon: Pick<Pokemon, 'atk' | 'def' | 'sta' | 'types'> & { id?: string };
  guardLevel?: MaxMoveLevel;
  fastMove: BattleMove;
}

export interface MaxFightScenario {
  boss: MaxBoss & { baseAttack: number; attackCpm: number };
  bossMove: BattleMove;
  party: readonly [MaxFighter, MaxFighter, MaxFighter];
  attackTurns: MaxAttackTurns;
  support: 'guard' | 'spirit';
  supportLevel: MaxMoveLevel;
  meterPerHit: number;
  bossInterval: number;
  timeLimit: number;
}

const METER_FULL = 100;
const PHASE_TURNS = 3;
// Community-measured: Max Battle research (1nmx8fb).
const GUARD_HP = { 1: 20, 2: 40, 3: 60 } as const;
const SPIRIT_FRACTION = { 1: 0.08, 2: 0.12, 3: 0.16 } as const;

function damage(
  move: BattleMove,
  attack: number,
  defense: number,
  attacker: Pokemon['types'],
  target: Pokemon['types']
) {
  return computeDamage(move.power, attack, defense, getSTAB(move.type, attacker) * getEffectiveness(move.type, target));
}

export function simulateMaxFight(scenario: MaxFightScenario) {
  const { boss, bossMove, party, attackTurns, support, supportLevel, meterPerHit, bossInterval, timeLimit } = scenario;
  // Integer milliseconds keep the configured attack order stable.
  const bossDelay = Math.round(bossInterval * 1000);
  const deadline = Math.round(timeLimit * 1000);
  if (
    !Number.isFinite(deadline) ||
    deadline < 0 ||
    deadline > 3_600_000 ||
    !Number.isFinite(bossDelay) ||
    bossDelay < 500 ||
    !Number.isFinite(meterPerHit) ||
    meterPerHit <= 0 ||
    meterPerHit > 100
  ) {
    throw new RangeError('Invalid Max battle scenario timing or meter');
  }

  const bossDefense = (boss.baseDefense + 15) * boss.defenseCpm;
  const bossAttack = (boss.baseAttack + 15) * boss.attackCpm;
  const fighters = party.map((fighter) => {
    const cpm = getCPM(fighter.level);
    const { pokemon, fastMove } = fighter;
    const maxHp = Math.max(10, Math.floor((pokemon.sta + 15) * cpm));
    const fastDamage = damage(fastMove, (pokemon.atk + fighter.attackIv) * cpm, bossDefense, pokemon.types, boss.types);
    const incomingDamage = damage(bossMove, bossAttack, (pokemon.def + 15) * cpm, boss.types, pokemon.types);
    if (!Number.isFinite(fastMove.duration) || fastMove.duration <= 0)
      throw new RangeError('Invalid fast move duration');
    return {
      hp: maxHp,
      maxHp,
      shield: pokemon.id === 'zamazenta_crowned_shield' && fighter.guardLevel ? GUARD_HP[fighter.guardLevel] : 0,
      fastDamage,
      incomingDamage,
      // Max battle scenarios use half-second turns. The raid registry supplies the base duration.
      windup: Math.max(1, Math.ceil(fastMove.duration * 2)) * 500,
      maxDamage: estimateMaxPhase(fighter, boss, 1).perAttack,
    };
  });
  let active = fighters[0];
  let bossHp = boss.hp;
  let meter = 0;
  let phases = 0;
  let switches = 0;
  let time = 0;
  let nextBoss = bossDelay;
  let nextFast = active.windup;

  function switchTo(fighter: (typeof fighters)[number]) {
    if (active !== fighter) switches++;
    active = fighter;
    nextFast = time + active.windup;
  }

  while (bossHp > 0 && active.hp > 0) {
    time = Math.min(nextBoss, nextFast, deadline);
    if (time === nextBoss) {
      const absorbed = Math.min(active.shield, active.incomingDamage);
      active.shield -= absorbed;
      active.hp = Math.max(0, active.hp - (active.incomingDamage - absorbed));
      nextBoss += bossDelay;
      if (active.hp === 0) {
        const replacement = fighters.find(({ hp }) => hp > 0);
        if (!replacement) break;
        switchTo(replacement);
      }
    }
    if (time === nextFast) {
      bossHp = Math.max(0, bossHp - active.fastDamage);
      meter += meterPerHit;
      nextFast = time + active.windup;
      if (meter >= METER_FULL && bossHp > 0) {
        phases++;
        meter = 0;
        const normalAttacker = active;
        // For support turns, keep the current fighter so support is available after the phase.
        if (attackTurns === PHASE_TURNS) {
          const strongest = fighters.reduce((best, f) => (f.hp > 0 && f.maxDamage > best.maxDamage ? f : best), active);
          switchTo(strongest);
        }
        bossHp = Math.max(0, bossHp - active.maxDamage * attackTurns);
        const supportTurns = PHASE_TURNS - attackTurns;
        if (bossHp > 0 && supportTurns > 0) {
          if (support === 'guard') {
            const points = GUARD_HP[supportLevel];
            active.shield = Math.min(PHASE_TURNS * points, active.shield + supportTurns * points);
          } else {
            const heal = Math.floor(active.maxHp * SPIRIT_FRACTION[supportLevel]);
            active.hp = Math.min(active.maxHp, active.hp + supportTurns * heal);
          }
        }
        if (bossHp > 0) switchTo(normalAttacker);
      }
    }
    if (time === deadline) break;
  }

  const remaining = fighters.filter(({ hp }) => hp > 0).length;
  return {
    outcome: bossHp === 0 ? ('win' as const) : remaining === 0 ? ('fainted' as const) : ('timeout' as const),
    bossHp,
    remaining,
    timeSeconds: time / 1000,
    phases,
    switches,
    hp: fighters.map(({ hp, shield }) => ({ hp, shield })),
  };
}
