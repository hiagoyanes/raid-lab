// Collapsible transparency drawer listing every active calculation assumption.
import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { BattleConfig } from '@raid-lab/engine/types';
import type { MonteCarloResult } from '@raid-lab/engine';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';

interface AssumptionsDrawerProps {
  config: BattleConfig;
  mc: MonteCarloResult | null;
  locale: Locale;
}

export const AssumptionsDrawer: React.FC<AssumptionsDrawerProps> = ({ config, mc, locale }) => {
  const v2 = TRANSLATIONS[locale].raidV2;
  const ivs = `${config.atkIV}/${config.defIV}/${config.staIV}`;

  return (
    <details className="rounded-[14px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-slate-900/[0.02] dark:bg-white/[0.02] px-3.5 py-2.5 text-xs">
      <summary className="cursor-pointer select-none inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
        <SlidersHorizontal size={13} className="text-sky-600 dark:text-sky-400" />
        <span>{v2.assumptionsToggle}</span>
      </summary>
      <div className="mt-2.5 space-y-1.5 border-t border-slate-900/[0.06] dark:border-white/[0.07] pt-2.5 text-slate-600 dark:text-slate-300">
        <div className="font-semibold text-slate-800 dark:text-slate-100">{v2.assumptionsTitle}</div>
        <ul className="list-disc pl-4 space-y-1">
          <li>{v2.assumptionsLevel(config.atkLevel, ivs)}</li>
          <li>
            {TRANSLATIONS[locale].weatherBoost} ·{' '}
            {config.weather === 'none'
              ? TRANSLATIONS[locale].weatherNone
              : TRANSLATIONS[locale].weatherNames[config.weather]}{' '}
            · Super Mega {config.superMegaLevel ?? 1}
          </li>
          <li>{v2.assumptionsMegaRule}</li>
          <li>{v2.assumptionsBossStab}</li>
          <li>{v2.assumptionsPartyRule(config.partyPower)}</li>
          <li>
            {config.relobbySeconds === 10 && !config.soloMega
              ? v2.assumptionsRelobbyRule
              : 'Relobby · ' +
                (config.relobbySeconds ?? 10) +
                ' s · ' +
                (config.soloMega ? 'Mega / Primal ×1 · ' : '') +
                'Standard ×6'}
          </li>
          {mc && <li>{v2.assumptionsMonteCarlo(mc.runs, mc.seed)}</li>}
        </ul>
      </div>
    </details>
  );
};
