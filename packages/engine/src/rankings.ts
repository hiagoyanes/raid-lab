// Rankings: best movesets for one attacker, and top counters for a boss.
import {
  adventureDefMult,
  attackerContext,
  megaScenario,
  bossPressure,
  evaluate,
  matchupContext,
  soloTimeline,
  rejoin,
  trainersNeeded,
  type AttackerContext,
  type BossPressure,
  type MatchupContext,
} from './battleModel';
import { MOVES_MAP, POKEMON_LIST, POKEMON_MAP } from './gameData';
import { isMegaOrPrimal } from './modifiers';
import { getBossMovesets, getPokemonNativeMoves, isEliteMove, type BossMoveset } from './moves';
import { getRaidTierInfo } from './raidTiers';
import { computeCp } from './stats';
import type { BattleConfig, MovesetRankEntry, TopCounterEntry, TopCounterFilters, TopCounterSort } from './types';

/** Rankings use the boss moves picked in the Simulator. */
function selectedBossMoveset(config: BattleConfig): BossMoveset | null {
  const fast = MOVES_MAP[config.defFastId];
  const charged = MOVES_MAP[config.defChargedId];
  return fast && charged ? { fast, charged } : null;
}

const erOf = (dps: number, tdo: number) => Math.pow(Math.max(0, dps * dps * dps * tdo), 0.25);

function bossPressureFor(att: AttackerContext, boss: BossMoveset, ctx: MatchupContext): BossPressure {
  return bossPressure(
    ctx.bossAtk,
    att.defStat,
    att.pokemon.types,
    boss.fast,
    boss.charged,
    ctx.weather,
    ctx.dodging,
    ctx.defTypes
  );
}

export function rankAttackerMovesets(config: BattleConfig): MovesetRankEntry[] {
  const attacker = POKEMON_MAP[config.attackerId];
  const defender = POKEMON_MAP[config.defenderId];
  if (!attacker || !defender) return [];

  const fastList = getPokemonNativeMoves(attacker, 'fast');
  const chargedList = getPokemonNativeMoves(attacker, 'charged');
  if (fastList.length === 0 || chargedList.length === 0) return [];

  const boss = selectedBossMoveset(config);
  if (!boss) return [];
  const att = attackerContext(
    attacker,
    config.atkLevel,
    [config.atkIV, config.defIV, config.staIV],
    config.atkShadow,
    adventureDefMult(config),
    config.superMegaLevel
  );
  const ctx = matchupContext(config, defender);
  const tier = getRaidTierInfo(config.raidTier, config.customHp);

  const pressure = bossPressureFor(att, boss, ctx);
  const entries: MovesetRankEntry[] = [];
  for (const fast of fastList) {
    for (const charged of chargedList) {
      const ev = evaluate(att, fast, charged, boss.fast, boss.charged, ctx, pressure);
      const solo = soloTimeline(tier.hp, ev.dps, ev.tdo, rejoin(config, attacker));
      entries.push({
        fastMove: fast,
        chargedMove: charged,
        dps: ev.dps,
        edps: ev.edps,
        tdo: ev.tdo,
        timeToWin: solo.fightTime,
        canSolo: solo.total <= tier.timer,
        fastEff: ev.fastEff,
        chargedEff: ev.chargedEff,
        fastSTAB: ev.fastSTAB,
        chargedSTAB: ev.chargedSTAB,
        usesElite: isEliteMove(attacker, fast.id) || isEliteMove(attacker, charged.id),
        isCurrent: fast.id === config.atkFastId && charged.id === config.atkChargedId,
      });
    }
  }

  entries.sort((a, b) => b.edps - a.edps);
  if (ctx.partyPower > 1 && entries.length > 0) {
    const soloCtx = { ...ctx, partyPower: 1 };
    let soloBestId = '';
    let soloBestEdps = -1;
    for (const fast of fastList) {
      for (const charged of chargedList) {
        const ev = evaluate(att, fast, charged, boss.fast, boss.charged, soloCtx, pressure);
        if (ev.edps > soloBestEdps) {
          soloBestEdps = ev.edps;
          soloBestId = `${fast.id}:${charged.id}`;
        }
      }
    }
    const top = entries[0];
    if (`${top.fastMove.id}:${top.chargedMove.id}` !== soloBestId) {
      top.partyPowerShifted = top.partyPowerMovesetChanged = true;
      top.soloMoveset = soloBestId;
    }
  }
  return entries;
}

export function rankTopCounters(
  config: BattleConfig,
  filters: TopCounterFilters,
  sortBy: TopCounterSort,
  counterLevel: number,
  limit = 30
): TopCounterEntry[] {
  const defender = POKEMON_MAP[config.defenderId];
  if (!defender) return [];
  const allBossSets = getBossMovesets(defender);
  const fallbackBoss = selectedBossMoveset(config);
  const bossSets = allBossSets.length > 0 ? allBossSets : fallbackBoss ? [fallbackBoss] : [];
  if (bossSets.length === 0) return [];

  const ctx = matchupContext(config, defender);
  const tier = getRaidTierInfo(config.raidTier, config.customHp);
  const defMult = adventureDefMult(config);
  const includeElite = filters.includeElite ?? true;
  const results: TopCounterEntry[] = [];

  for (const p of POKEMON_LIST) {
    if (p.quick.length === 0 || p.charged.length === 0) continue;
    if (!filters.includeUnreleased && !p.released) continue;
    const isShadow = p.id.endsWith('_shadow');
    if (!filters.includeShadow && isShadow) continue;
    if (!filters.includeMega && isMegaOrPrimal(p)) continue;

    let fastMoves = getPokemonNativeMoves(p, 'fast', { includeElite });
    // Hidden Power's type depends on hidden IVs, so don't let the ranking pick
    // the ideal type for free unless the Pokémon has nothing else.
    const nonHidden = fastMoves.filter((m) => !m.id.startsWith('HIDDEN_POWER'));
    if (nonHidden.length) fastMoves = nonHidden;
    const chargedMoves = getPokemonNativeMoves(p, 'charged', { includeElite });
    if (fastMoves.length === 0 || chargedMoves.length === 0) continue;

    const att = attackerContext(p, counterLevel, [15, 15, 15], isShadow, defMult, config.superMegaLevel);
    const nSets = bossSets.length;
    let best: TopCounterEntry | null = null;
    let bestScore = -1;

    for (const fastMove of fastMoves) {
      for (const chargedMove of chargedMoves) {
        let sumDps = 0;
        let sumEdps = 0;
        let sumTdo = 0;
        let lastEv: ReturnType<typeof evaluate> | null = null;
        for (const boss of bossSets) {
          const ev = evaluate(att, fastMove, chargedMove, boss.fast, boss.charged, ctx);
          sumDps += ev.dps;
          sumEdps += ev.edps;
          sumTdo += ev.tdo;
          lastEv = ev;
        }
        if (!lastEv) continue;
        const avgDps = sumDps / nSets;
        const avgEdps = sumEdps / nSets;
        const avgTdo = sumTdo / nSets;
        const er = erOf(avgDps, avgTdo);
        const score = sortBy === 'edps' ? avgEdps : sortBy === 'dps' ? avgDps : sortBy === 'tdo' ? avgTdo : er;
        if (score <= bestScore) continue;
        bestScore = score;
        best = {
          pokemon: p,
          fastMove,
          chargedMove,
          isShadow,
          usesElite: isEliteMove(p, fastMove.id) || isEliteMove(p, chargedMove.id),
          attackerCp: computeCp(p, megaScenario(p, counterLevel, config.superMegaLevel).level, 15, 15, 15),
          dps: avgDps,
          edps: avgEdps,
          tdo: avgTdo,
          er,
          timeToWin: 0,
          totalTimeWithRelobby: 0,
          recommended: 1,
          canSolo: false,
          fastEff: lastEv.fastEff,
          chargedEff: lastEv.chargedEff,
          fastSTAB: lastEv.fastSTAB,
          chargedSTAB: lastEv.chargedSTAB,
        };
      }
    }
    if (best) {
      if (ctx.partyPower > 1 && fastMoves.length * chargedMoves.length > 1) {
        const soloCtx = { ...ctx, partyPower: 1 };
        let soloBestKey = '';
        let soloBestScore = -1;
        for (const fm of fastMoves) {
          for (const cm of chargedMoves) {
            let sDps = 0;
            let sEdps = 0;
            let sTdo = 0;
            for (const boss of bossSets) {
              const ev = evaluate(att, fm, cm, boss.fast, boss.charged, soloCtx);
              sDps += ev.dps;
              sEdps += ev.edps;
              sTdo += ev.tdo;
            }
            const aDps = sDps / nSets;
            const aEdps = sEdps / nSets;
            const aTdo = sTdo / nSets;
            const er = erOf(aDps, aTdo);
            const s = sortBy === 'edps' ? aEdps : sortBy === 'dps' ? aDps : sortBy === 'tdo' ? aTdo : er;
            if (s > soloBestScore) {
              soloBestScore = s;
              soloBestKey = `${fm.id}:${cm.id}`;
            }
          }
        }
        if (`${best.fastMove.id}:${best.chargedMove.id}` !== soloBestKey) {
          best.partyPowerShifted = best.partyPowerMovesetChanged = true;
          best.soloMoveset = soloBestKey;
        }
      }
      const solo = soloTimeline(tier.hp, best.dps, best.tdo, rejoin(config, p));
      best.timeToWin = solo.fightTime;
      best.totalTimeWithRelobby = solo.total;
      best.canSolo = solo.total <= tier.timer;
      best.recommended = trainersNeeded(tier.hp, best.dps, best.tdo, tier.timer, rejoin(config, p)).trainers;
      results.push(best);
    }
  }

  results.sort((a, b) => {
    if (sortBy === 'edps') return b.edps - a.edps;
    if (sortBy === 'dps') return b.dps - a.dps;
    if (sortBy === 'tdo') return b.tdo - a.tdo;
    return b.er - a.er;
  });

  if (filters.oneMega) {
    let megaSeen = false;
    return results
      .filter((e) => {
        if (!isMegaOrPrimal(e.pokemon)) return true;
        if (megaSeen) return false;
        megaSeen = true;
        return true;
      })
      .slice(0, limit);
  }
  return results.slice(0, limit);
}
