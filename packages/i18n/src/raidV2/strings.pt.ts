// R0 + R1 tactical navigation, calibrated eDPS, Party Power 2-4, and Monte Carlo strings (pt-BR).
export const raidV2StringsPT = {
  raidV2: {
    navWeek: 'Home',
    navDatabase: 'Mais',
    party2p: '2 jog.',
    party3p: '3 jog.',
    party4p: '4 jog.',
    partyPowerInfo:
      'Poder de Grupo carrega a cada 18 Ataques Ágeis do grupo (9/jogador em dupla, 6 em trio, 4,5 em quarteto) e dobra (2×) o próximo Ataque Carregado. Ataques Ágeis de 0,5s e carregados de 1 barra sobem no ranking.',
    edpsLabel: 'eDPS',
    edpsInfo:
      'DPS efetivo calibrado: desconta energia desperdiçada ao desmaiar e inclui 2,5s médios de troca/relobby por Pokémon (estilo DialgaDex).',
    partyPowerShiftBadge: 'Moveset alterado pelo Poder de Grupo!',
    partyPowerShiftTooltip: 'Com Poder de Grupo ativo, este conjunto de ataques supera o melhor conjunto do jogo solo.',
    assumptionsToggle: 'Premissas do cálculo',
    assumptionsTitle: 'Premissas ativas desta simulação',
    assumptionsLevel: (lv: number, ivs: string) => `Atacante Nv. ${lv} (${ivs}) vs. Chefe 15/15/15`,
    assumptionsMegaRule:
      'Regra oficial de Mega: Megas e Primitivos não aplicam o bônus de 1,3×/1,1× em si mesmos — apenas a aliados no lobby.',
    assumptionsBossStab: 'STAB do Chefe (1,2×) e bônus de clima (1,2×) aplicados aos ataques recebidos.',
    assumptionsPartyRule: (players: number) =>
      players <= 1
        ? 'Poder de Grupo desligado (solo).'
        : `Poder de Grupo (${players} jogadores): 18 Ataques Ágeis do grupo por carga (2× no próximo carregado).`,
    assumptionsRelobbyRule: 'Troca após desmaio: 1s · Relobby a cada 6 desmaios: 10s (média de 2,5s/vida no eDPS).',
    assumptionsMonteCarlo: (runs: number, seed: number) =>
      `Monte Carlo discreto (${runs} execuções · semente determinística #${seed}).`,
    mcTitle: 'Simulação Monte Carlo',
    mcUpdating: 'Simulando...',
    mcWinRate: 'Chance de vitória',
    mcWinsOf: (wins: number, runs: number) => `Venceu ${wins} de ${runs}`,
    mcTimeLeft: 'Sobra nas vitórias',
    mcNoWins: 'Sem vitórias',
    mcRange: (p10: number, p90: number) => `P10–P90: ${p10.toFixed(0)}s a ${p90.toFixed(0)}s`,
    mcEstimator: 'Estimator',
    mcRuns: (runs: number, trainers: number) => `${runs} simulações · ${trainers} tr.`,
    mcVerdicts: {
      comfortable_win: 'Vitória confortável',
      close_win: 'Vitória apertada',
      coinflip: 'Disputado (depende dos ataques)',
      unlikely: 'Pouco provável',
      loss: 'Derrota estimada',
    },
    dexFormsNav: 'Formas disponíveis',
    dexDefenseMatrix: 'Matriz Defensiva (18 Tipos)',
    dexFastHalfSec: '0,5s · Rápido',
    dexNeutralLabel: '1×',
    topCountersAvgMovesets: (n: number) => `Média de ${n} ataques do chefe`,
    feedbackShort: 'Feedback',
    feedbackTitle: 'Tem alguma sugestão ou encontrou um erro?',
    feedbackBody: 'Envie ideias de recursos, ajustes de interface ou reporte divergências direto no GitHub.',
    feedbackSend: 'Enviar Feedback',
    feedbackBug: 'Reportar Erro',
  },
} as const;
