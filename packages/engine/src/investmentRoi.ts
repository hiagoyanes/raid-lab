// Pure Investment ROI Planner: Lv. 30->40 vs. 40->50 efficiency, Meta Coverage Index & Elite TM delta.
import { MOVES_MAP, POKEMON_MAP } from './gameData';
import { getBossMovesets, getPokemonNativeMoves, isEliteMove } from './moves';
import { calculatePowerUpCost, type PowerUpVariant } from './powerUp';
import { calculateRaidBattle } from './raidBattle';
import { buildLobbySearchString, type SearchLocale } from './searchStrings';
import { getEffectiveness } from './typeChart';
import type { BattleConfig, Pokemon } from './types';

/** Curated 18-boss T5/Mega benchmark roster covering every offensive type weakness. */
export const META_BENCHMARK_BOSS_IDS = [
  'rayquaza',
  'mewtwo',
  'kyogre',
  'groudon',
  'dialga',
  'palkia',
  'giratina_origin',
  'zekrom',
  'reshiram',
  'kyurem',
  'heatran',
  'ho_oh',
  'lugia',
  'regice',
  'registeel',
  'tapu_bulu',
  'darkrai',
  'landorus_therian',
  'terrakion',
] as const;

export interface InvestmentRoiInput {
  pokemonId: string;
  fastMoveId: string;
  chargedMoveId: string;
  currentLevel: number;
  ivs: [number, number, number];
  variant: PowerUpVariant;
  partyPower?: number;
  locale?: SearchLocale;
}

export type RoiVerdict = 'high_roi' | 'balanced' | 'xl_tier' | 'already_reached';

export interface UpgradeMilestoneRoi {
  id: 'to30' | 'to40' | 'to50';
  fromLevel: number;
  toLevel: number;
  stardust: number;
  candy: number;
  xlCandy: number;
  avgEdpsBefore: number;
  avgEdpsAfter: number;
  gainPct: number;
  gainPer100kDust: number;
  verdict: RoiVerdict;
}

export interface CoveredBossEntry {
  bossId: string;
  bossName: string;
  bossDex: number;
  effectiveness: number;
  edps30: number;
  edps40: number;
  edps50: number;
  gain30to40Pct: number;
  gain40to50Pct: number;
}

export interface InvestmentRoiResult {
  pokemon: Pokemon;
  variant: PowerUpVariant;
  currentLevel: number;
  usesEliteTm: boolean;
  eliteTmGainPct: number;
  bestRegularMoveset: { fastId: string; chargedId: string } | null;
  coveredBosses: CoveredBossEntry[];
  totalBenchmarkBosses: number;
  metaCoveragePct: number;
  milestones: UpgradeMilestoneRoi[];
  lobbySearchString: string;
}

interface BenchmarkBoss {
  boss: Pokemon;
  movesets: readonly { fastId: string; chargedId: string }[];
}

function getBenchmarkBosses(): BenchmarkBoss[] {
  const out: BenchmarkBoss[] = [];
  for (const id of META_BENCHMARK_BOSS_IDS) {
    const boss = POKEMON_MAP[id];
    if (!boss) continue;
    const movesets = getBossMovesets(boss)
      .slice(0, 3)
      .map((m) => ({ fastId: m.fast.id, chargedId: m.charged.id }));
    if (movesets.length === 0) continue;
    out.push({ boss, movesets });
  }
  return out;
}

function edpsVsBoss(
  pokemon: Pokemon,
  fastId: string,
  chargedId: string,
  level: number,
  ivs: [number, number, number],
  isShadow: boolean,
  partyPower: number,
  target: BenchmarkBoss
): number {
  let sum = 0;
  for (const ms of target.movesets) {
    const cfg: BattleConfig = {
      attackerId: pokemon.id,
      defenderId: target.boss.id,
      atkLevel: level,
      atkIV: ivs[0],
      defIV: ivs[1],
      staIV: ivs[2],
      atkFastId: fastId,
      atkChargedId: chargedId,
      atkShadow: isShadow,
      defType1: target.boss.types[0],
      defType2: target.boss.types[1] ?? '',
      defFastId: ms.fastId,
      defChargedId: ms.chargedId,
      bossShadow: false,
      raidTier: '5',
      customHp: 15000,
      weather: 'none',
      friendship: 1,
      megaAllyBoost: 1,
      partyPower,
      adventureEffect: 'none',
      dodgeBoss: 1,
    };
    sum += calculateRaidBattle(cfg)?.edps ?? 0;
  }
  return target.movesets.length > 0 ? sum / target.movesets.length : 0;
}

function meanEdps(
  pokemon: Pokemon,
  fastId: string,
  chargedId: string,
  level: number,
  ivs: [number, number, number],
  isShadow: boolean,
  partyPower: number,
  targets: readonly BenchmarkBoss[]
): number {
  if (targets.length === 0) return 0;
  let sum = 0;
  for (const t of targets) {
    sum += edpsVsBoss(pokemon, fastId, chargedId, level, ivs, isShadow, partyPower, t);
  }
  return sum / targets.length;
}

function buildMilestone(
  id: 'to30' | 'to40' | 'to50',
  fromLevel: number,
  toLevel: number,
  variant: PowerUpVariant,
  before: number,
  after: number
): UpgradeMilestoneRoi {
  if (fromLevel >= toLevel) {
    return {
      id,
      fromLevel,
      toLevel,
      stardust: 0,
      candy: 0,
      xlCandy: 0,
      avgEdpsBefore: before,
      avgEdpsAfter: before,
      gainPct: 0,
      gainPer100kDust: 0,
      verdict: 'already_reached',
    };
  }
  const cost = calculatePowerUpCost(fromLevel, toLevel, variant);
  const gainPct = before > 0 ? ((after - before) / before) * 100 : 0;
  const gainPer100kDust = cost.stardust > 0 ? (gainPct / cost.stardust) * 100_000 : 0;
  const verdict: RoiVerdict =
    id === 'to50' && cost.xlCandy > 0 ? 'xl_tier' : gainPer100kDust >= 4 ? 'high_roi' : 'balanced';

  return {
    id,
    fromLevel,
    toLevel,
    stardust: cost.stardust,
    candy: cost.candy,
    xlCandy: cost.xlCandy,
    avgEdpsBefore: before,
    avgEdpsAfter: after,
    gainPct,
    gainPer100kDust,
    verdict,
  };
}

export function analyzeInvestmentRoi(input: InvestmentRoiInput): InvestmentRoiResult | null {
  const pokemon = POKEMON_MAP[input.pokemonId];
  const fastMove = MOVES_MAP[input.fastMoveId];
  const chargedMove = MOVES_MAP[input.chargedMoveId];
  if (!pokemon || !fastMove || !chargedMove) return null;

  const currentLevel =
    Math.round(Math.min(50, Math.max(1, Number.isFinite(input.currentLevel) ? input.currentLevel : 20)) * 2) / 2;
  const isShadow = input.variant === 'shadow' || pokemon.id.endsWith('_shadow');
  const partyPower = input.partyPower ?? 1;
  const allBenchmarks = getBenchmarkBosses();

  const coveredTargets: { target: BenchmarkBoss; eff: number }[] = [];
  for (const target of allBenchmarks) {
    const eff = Math.max(
      getEffectiveness(fastMove.type, target.boss.types),
      getEffectiveness(chargedMove.type, target.boss.types)
    );
    if (eff >= 1.55) coveredTargets.push({ target, eff });
  }

  const evalTargets = coveredTargets.length > 0 ? coveredTargets.map((c) => c.target) : allBenchmarks.slice(0, 3);
  const coveredBosses: CoveredBossEntry[] = coveredTargets
    .map(({ target, eff }) => {
      const edps30 = edpsVsBoss(pokemon, fastMove.id, chargedMove.id, 30, input.ivs, isShadow, partyPower, target);
      const edps40 = edpsVsBoss(pokemon, fastMove.id, chargedMove.id, 40, input.ivs, isShadow, partyPower, target);
      const edps50 = edpsVsBoss(pokemon, fastMove.id, chargedMove.id, 50, input.ivs, isShadow, partyPower, target);
      return {
        bossId: target.boss.id,
        bossName: target.boss.name,
        bossDex: target.boss.dex ?? 0,
        effectiveness: eff,
        edps30,
        edps40,
        edps50,
        gain30to40Pct: edps30 > 0 ? ((edps40 - edps30) / edps30) * 100 : 0,
        gain40to50Pct: edps40 > 0 ? ((edps50 - edps40) / edps40) * 100 : 0,
      };
    })
    .sort((a, b) => b.edps40 - a.edps40);

  const avgCur = meanEdps(
    pokemon,
    fastMove.id,
    chargedMove.id,
    currentLevel,
    input.ivs,
    isShadow,
    partyPower,
    evalTargets
  );
  const avg30 = meanEdps(pokemon, fastMove.id, chargedMove.id, 30, input.ivs, isShadow, partyPower, evalTargets);
  const avg40 = meanEdps(pokemon, fastMove.id, chargedMove.id, 40, input.ivs, isShadow, partyPower, evalTargets);
  const avg50 = meanEdps(pokemon, fastMove.id, chargedMove.id, 50, input.ivs, isShadow, partyPower, evalTargets);

  const milestones: UpgradeMilestoneRoi[] = [];
  if (currentLevel < 30) {
    milestones.push(buildMilestone('to30', currentLevel, 30, input.variant, avgCur, avg30));
  }
  const from40 = Math.max(currentLevel, 30);
  milestones.push(buildMilestone('to40', from40, 40, input.variant, from40 === 30 ? avg30 : avgCur, avg40));
  const from50 = Math.max(currentLevel, 40);
  milestones.push(buildMilestone('to50', from50, 50, input.variant, from50 === 40 ? avg40 : avgCur, avg50));

  const usesEliteTm = isEliteMove(pokemon, fastMove.id) || isEliteMove(pokemon, chargedMove.id);
  let eliteTmGainPct = 0;
  let bestRegularMoveset: { fastId: string; chargedId: string } | null = null;
  if (usesEliteTm) {
    const regFast = getPokemonNativeMoves(pokemon, 'fast', { includeElite: false });
    const regCharged = getPokemonNativeMoves(pokemon, 'charged', { includeElite: false });
    let bestRegAvg = -1;
    for (const fm of regFast) {
      for (const cm of regCharged) {
        const avg = meanEdps(pokemon, fm.id, cm.id, 40, input.ivs, isShadow, partyPower, evalTargets);
        if (avg > bestRegAvg) {
          bestRegAvg = avg;
          bestRegularMoveset = { fastId: fm.id, chargedId: cm.id };
        }
      }
    }
    if (bestRegAvg > 0) {
      eliteTmGainPct = ((avg40 - bestRegAvg) / bestRegAvg) * 100;
    }
  }

  return {
    pokemon,
    variant: input.variant,
    currentLevel,
    usesEliteTm,
    eliteTmGainPct,
    bestRegularMoveset,
    coveredBosses,
    totalBenchmarkBosses: allBenchmarks.length,
    metaCoveragePct: allBenchmarks.length > 0 ? (coveredBosses.length / allBenchmarks.length) * 100 : 0,
    milestones,
    lobbySearchString: buildLobbySearchString([pokemon.id], {
      locale: input.locale ?? 'pt',
      shadowOnly: isShadow,
    }),
  };
}
