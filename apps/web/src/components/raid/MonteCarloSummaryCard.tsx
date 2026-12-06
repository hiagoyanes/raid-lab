// Compact Monte Carlo statistical summary card (win rate, P10-P90 remaining time, Estimator).
import React from 'react';
import { Activity } from 'lucide-react';
import type { MonteCarloResult, MonteCarloVerdict } from '@raid-lab/engine';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';

interface MonteCarloSummaryCardProps {
  mc: MonteCarloResult | null;
  isUpdating: boolean;
  locale: Locale;
}

const VERDICT_STYLES: Record<MonteCarloVerdict, string> = {
  comfortable_win: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  close_win: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  coinflip: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30',
  unlikely: 'bg-orange-500/12 text-orange-800 dark:text-orange-300 border-orange-500/30',
  loss: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const MonteCarloSummaryCard: React.FC<MonteCarloSummaryCardProps> = ({ mc, isUpdating, locale }) => {
  const v2 = TRANSLATIONS[locale].raidV2;

  return (
    <div
      className={`rounded-[16px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-slate-900/[0.03] dark:bg-white/[0.03] p-4 transition-opacity ${
        isUpdating ? 'border-[#0E7C6B]/40' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.07]">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
          <Activity size={14} className="text-sky-600 dark:text-sky-400" />
          <span>{v2.mcTitle}</span>
          {mc && (
            <span className="font-mono font-normal text-slate-500 dark:text-slate-400">
              · {v2.mcRuns(mc.runs, mc.trainerCount)}
            </span>
          )}
        </div>
        {mc ? (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              VERDICT_STYLES[mc.verdict]
            }`}
          >
            {v2.mcVerdicts[mc.verdict]}
          </span>
        ) : (
          <span className="text-xs text-slate-500 dark:text-slate-400">{v2.mcUpdating}</span>
        )}
      </div>

      {mc && (
        <div className="mt-3 grid grid-cols-3 gap-3 text-left">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{v2.mcWinRate}</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {(mc.winRate * 100).toFixed(0)}%
            </div>
            <div className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
              {v2.mcWinsOf(mc.wins, mc.runs)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{v2.mcTimeLeft}</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {mc.wins > 0 ? `+${mc.timeRemaining.p50.toFixed(0)}s` : '—'}
            </div>
            <div className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
              {mc.wins > 0 ? v2.mcRange(mc.timeRemaining.p10, mc.timeRemaining.p90) : v2.mcNoWins}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{v2.mcEstimator}</div>
            <div className="font-mono text-lg font-bold tabular-nums text-sky-600 dark:text-sky-400">
              {mc.estimator.toFixed(2)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
