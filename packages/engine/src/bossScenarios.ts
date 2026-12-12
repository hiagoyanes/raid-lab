// Best, average and worst case over every moveset the boss can have, for the
// Simulator's time bar. The Simulator's headline numbers use the boss moves the
// player picked; these show how much the boss's moveset can change the outcome.
import { rejoin, evaluate, soloTimeline, type AttackerContext, type MatchupContext } from './battleModel';
import { getBossMovesets } from './moves';
import type { BossScenario, BossScenarios, Move, Pokemon } from './types';

export function bossMovesetScenarios(
  att: AttackerContext,
  fastMove: Move,
  chargedMove: Move,
  defender: Pokemon,
  ctx: MatchupContext,
  bossHp: number
): BossScenarios | null {
  const sets = getBossMovesets(defender);
  if (sets.length === 0) return null;
  const scenarios: BossScenario[] = sets.map(({ fast, charged }) => {
    const ev = evaluate(att, fastMove, chargedMove, fast, charged, ctx);
    return { fast, charged, totalTime: soloTimeline(bossHp, ev.dps, ev.tdo, rejoin(ctx, att.pokemon)).total };
  });
  scenarios.sort((a, b) => a.totalTime - b.totalTime);
  const sum = scenarios.reduce((acc, s) => acc + s.totalTime, 0);
  return {
    best: scenarios[0],
    worst: scenarios[scenarios.length - 1],
    averageTime: sum / scenarios.length,
    movesetCount: scenarios.length,
  };
}
