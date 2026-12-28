// R0 + R1 tactical navigation, calibrated eDPS, Party Power 2-4, and Monte Carlo strings (en).
export const raidV2StringsEN = {
  raidV2: {
    navWeek: 'Home',
    navDatabase: 'More',
    party2p: '2P',
    party3p: '3P',
    party4p: '4P',
    partyPowerInfo:
      'Party Power charges every 18 party Fast Attacks (9/trainer in duo, 6 in trio, 4.5 in quad) and doubles (2×) the next Charged Attack. Fast 0.5s moves and 1-bar nukes gain the most.',
    edpsLabel: 'eDPS',
    edpsInfo:
      'Calibrated effective DPS: accounts for energy lost on fainting and embeds 2.5s average swap/relobby downtime per life (DialgaDex-style).',
    partyPowerShiftBadge: 'Moveset shifted by Party Power!',
    partyPowerShiftTooltip: 'With Party Power active, this moveset outperforms the best solo moveset.',
    assumptionsToggle: 'Calculation assumptions',
    assumptionsTitle: 'Active assumptions for this simulation',
    assumptionsLevel: (lv: number, ivs: string) => `Attacker Lv. ${lv} (${ivs}) vs. Boss 15/15/15`,
    assumptionsMegaRule:
      'Official Mega rule: Megas and Primals do not self-boost (1.3×/1.1×) — they only boost allies in the lobby.',
    assumptionsBossStab: 'Boss STAB (1.2×) and weather boost (1.2×) applied to incoming boss moves.',
    assumptionsPartyRule: (players: number) =>
      players <= 1
        ? 'Party Power off (solo).'
        : `Party Power (${players} players): 18 party Fast Attacks per charge (2× next charged move).`,
    assumptionsRelobbyRule: 'Faint swap: 1s · Relobby every 6 faints: 10s (2.5s average downtime per life in eDPS).',
    assumptionsMonteCarlo: (runs: number, seed: number) =>
      `Discrete Monte Carlo (${runs} runs · deterministic seed #${seed}).`,
    mcTitle: 'Monte Carlo Simulation',
    mcUpdating: 'Simulating...',
    mcWinRate: 'Win probability',
    mcWinsOf: (wins: number, runs: number) => `Won ${wins} of ${runs}`,
    mcTimeLeft: 'Time left (wins)',
    mcNoWins: 'No wins',
    mcRange: (p10: number, p90: number) => `P10–P90: ${p10.toFixed(0)}s to ${p90.toFixed(0)}s`,
    mcEstimator: 'Estimator',
    mcRuns: (runs: number, trainers: number) => `${runs} runs · ${trainers} tr.`,
    mcVerdicts: {
      comfortable_win: 'Comfortable win',
      close_win: 'Close win',
      coinflip: 'Coinflip (moveset dependent)',
      unlikely: 'Unlikely',
      loss: 'Estimated loss',
    },
    dexFormsNav: 'Available forms',
    dexDefenseMatrix: 'Type Defenses (18 Types)',
    dexFastHalfSec: '0.5s · Fast',
    dexNeutralLabel: '1×',
    topCountersAvgMovesets: (n: number) => `Avg. of ${n} boss movesets`,
    feedbackShort: 'Feedback',
    feedbackTitle: 'Have feedback or spotted a calculation bug?',
    feedbackBody: 'Share feature ideas, UI improvements, or report math discrepancies directly on GitHub.',
    feedbackSend: 'Send Feedback',
    feedbackBug: 'Report Bug',
  },
} as const;
