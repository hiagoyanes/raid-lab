import React, { useRef, useState } from 'react';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { IvVisionPanel } from './IvVisionPanel';
import { InvestmentRoiPanel } from './InvestmentRoiPanel';
import { PowerUpPanel } from './PowerUpPanel';
import { PvpRankPanel } from './PvpRankPanel';
import { SearchStringPanel } from './SearchStringPanel';
import { WeeklyCardStudio, type StudioBossOption } from '../weekly/WeeklyCardStudio';

type ToolTab = 'pvp' | 'search' | 'powerup' | 'vision' | 'roi' | 'card';

interface ToolsWorkbenchProps {
  locale: Locale;
  bosses?: StudioBossOption[];
}

export const ToolsWorkbench: React.FC<ToolsWorkbenchProps> = ({ locale, bosses = [] }) => {
  const t = TRANSLATIONS[locale];
  const [tab, setTab] = useState<ToolTab>('pvp');
  const [scannedIvs, setScannedIvs] = useState<[number, number, number] | undefined>(undefined);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: ReadonlyArray<{ id: ToolTab; label: string }> = [
    { id: 'pvp', label: t.tools.tabPvp },
    { id: 'search', label: t.tools.tabSearch },
    { id: 'powerup', label: t.tools.tabPowerUp },
    { id: 'vision', label: t.tools.tabVision },
    { id: 'roi', label: t.roi.tabLabel },
    { id: 'card', label: t.weekly.studio.tabCardPng },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = tabs.findIndex((item) => item.id === tab);
    if (currentIndex < 0) return;
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex >= 0) {
      e.preventDefault();
      setTab(tabs[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section className="glass-panel p-4 sm:p-7 space-y-6">
      <div
        role="tablist"
        aria-label={t.tools.availableToolsAria}
        onKeyDown={handleTabKeyDown}
        className="flex max-w-full flex-wrap items-center gap-1 rounded-[16px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1 w-fit"
      >
        {tabs.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`tool-tab-${item.id}`}
            type="button"
            role="tab"
            tabIndex={tab === item.id ? 0 : -1}
            aria-selected={tab === item.id}
            aria-controls={`tool-panel-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`rounded-[12px] px-3.5 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              tab === item.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div id={`tool-panel-${tab}`} role="tabpanel" aria-labelledby={`tool-tab-${tab}`}>
        {tab === 'pvp' && (
          <PvpRankPanel key={scannedIvs?.join('-') ?? 'default'} locale={locale} initialIvs={scannedIvs} />
        )}
        {tab === 'search' && <SearchStringPanel locale={locale} />}
        {tab === 'powerup' && <PowerUpPanel locale={locale} />}
        {tab === 'vision' && (
          <IvVisionPanel
            locale={locale}
            onApplyIvs={(ivs) => {
              setScannedIvs(ivs);
              setTab('pvp');
            }}
          />
        )}
        {tab === 'roi' && <InvestmentRoiPanel locale={locale} />}
        {tab === 'card' && <WeeklyCardStudio locale={locale} bosses={bosses} layout="studio" />}
      </div>
    </section>
  );
};
