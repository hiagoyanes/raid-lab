// Phase R5 Max Battle Tactical Studio strings (pt-BR).
export const maxStudioStringsPT = {
  maxStudio: {
    rotationTitle: 'Rotação Tática Max (Ciclo de 3 Etapas)',
    step1Title: '1. Fase Normal · Carregador 0,5s / Tanque',
    step1Body: (name: string) =>
      `Entre em campo com ${name} usando apenas Ataque Ágil para encher o Medidor Max sem atrasar o grupo.`,
    step2Title: '2. Janela de Troca (3 segundos)',
    step2Body: (name: string) =>
      `Quando o medidor completar 100%, troque imediatamente para ${name} durante a contagem de 3s.`,
    step3Title: '3. Fase Max (3 Turnos · Enrage ~6 min)',
    step3Body: (name: string, dmg: string) =>
      `Dispare 3× Ataque Max com ${name} (${dmg} dano/fase) ou alterne Guarda Max / Espírito Max no tanque e volte ao carregador.`,
    speedOptimal: '0,5s · Carregador ideal',
    speedModerate: '1,0s · Moderado',
    speedSlow: 'Lento · Atrasa o Medidor!',
    gmaxWarning: (pct: number) => `Possui forma Gigamax (+${pct.toFixed(0)}% de dano Max).`,
    tankBurstWarning: 'Risco de dano letal no tanque! Use Guarda Max ou troque o carregador.',
    costTitle: 'Simulador de Custo Total Max & ROI de Partículas',
    costSubtitle: 'Calcule Poeira Estelar, Doces, Doces GG e dias de coleta (limite de 800 Partículas Max/dia).',
    targetLevel: 'Nível Alvo (de Nv. 20)',
    maxParticles: 'Partículas Max',
    dailyCapDays: (days: number) => `${days} dia(s) no limite de 800 MP/dia`,
    maxMoveAttack: 'Ataque Max',
    maxMoveGuard: 'Guarda Max',
    maxMoveSpirit: 'Espírito Max',
    roiComparisonNote: (movePct: number, lvPct: number) =>
      `Upar Ataque Max rende +${movePct.toFixed(1)}% de dano na Fase Max vs. +${lvPct.toFixed(1)}% subindo de nível.`,
  },
} as const;
