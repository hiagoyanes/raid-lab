// Phase R5 Max Battle Tactical Studio strings (en).
export const maxStudioStringsEN = {
  maxStudio: {
    rotationTitle: 'Tactical Max Rotation (3-Step Loop)',
    step1Title: '1. Normal Phase · 0.5s Charger / Tank',
    step1Body: (name: string) =>
      `Lead with ${name} using Fast Attacks only to fill the Max Meter without slowing the lobby.`,
    step2Title: '2. Swap Window (3 seconds)',
    step2Body: (name: string) => `When the meter hits 100%, swap immediately to ${name} during the 3-second countdown.`,
    step3Title: '3. Max Phase (3 Turns · ~6-min Enrage)',
    step3Body: (name: string, dmg: string) =>
      `Fire 3× Max Attack with ${name} (${dmg} dmg/phase) or weave Max Guard / Max Spirit on your tank, then swap back.`,
    speedOptimal: '0.5s · Optimal charger',
    speedModerate: '1.0s · Moderate',
    speedSlow: 'Slow · Delays Max Meter!',
    gmaxWarning: (pct: number) => `Has a Gigantamax form (+${pct.toFixed(0)}% Max damage).`,
    tankBurstWarning: 'High burst damage risk on tank! Pair Max Guard or switch your lead.',
    costTitle: 'Total Max Cost & Max Particle ROI Simulator',
    costSubtitle: 'Calculate Stardust, Candy, Candy XL, and collection days (800 Max Particles/day cap).',
    targetLevel: 'Target Level (from Lv. 20)',
    maxParticles: 'Max Particles',
    dailyCapDays: (days: number) => `${days} day(s) at 800 MP/day cap`,
    maxMoveAttack: 'Max Attack',
    maxMoveGuard: 'Max Guard',
    maxMoveSpirit: 'Max Spirit',
    roiComparisonNote: (movePct: number, lvPct: number) =>
      `Upgrading Max Attack yields +${movePct.toFixed(1)}% Max Phase damage vs. +${lvPct.toFixed(1)}% from leveling.`,
  },
} as const;
