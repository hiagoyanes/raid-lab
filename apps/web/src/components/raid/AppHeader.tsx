// Unified top portal bar + clean in-page simulator sub-navigation bar (zero double-menu confusion).
import React from 'react';
import { ArrowLeftRight, Check, Link2, Moon, RotateCcw, Sun } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { BrandPokeballIcon } from '@raid-lab/ui';

export type ActiveTab = 'simulator' | 'topCounters' | 'lobby' | 'team' | 'ranking' | 'compare' | 'method';

export interface AppTab {
  id: ActiveTab;
  label: string;
  /** Label for the phone bottom bar. */
  short: string;
}

interface AppHeaderProps {
  tabs: AppTab[];
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  locale: Locale;
  darkMode: boolean;
  linkCopied: boolean;
  homeHref?: string;
  onCopyLink: () => void;
  onSwapMatchup: () => void;
  onReset: () => void;
  onToggleLocale: () => void;
  onToggleDarkMode: () => void;
}

/** Global Portal Header (matching PortalHeader.astro) + in-page Simulator sub-tabs bar. */
export const AppHeader: React.FC<AppHeaderProps> = ({
  tabs,
  activeTab,
  onSelectTab,
  locale,
  darkMode,
  linkCopied,
  homeHref,
  onCopyLink,
  onSwapMatchup,
  onReset,
  onToggleLocale,
  onToggleDarkMode,
}) => {
  const t = TRANSLATIONS[locale];

  const portalPrimary = [
    { id: 'home', href: `/${locale}/`, label: t.raidV2.navWeek },
    { id: 'raids', href: `/${locale}/raids`, label: t.portal.navRaids },
    { id: 'max', href: `/${locale}/max`, label: t.maxLab.nav },
  ] as const;

  const portalSecondary = [
    { id: 'dex', href: `/${locale}/dex`, label: t.portal.navDex },
    { id: 'events', href: `/${locale}/events`, label: t.events.nav },
    { id: 'tools', href: `/${locale}/tools`, label: t.portal.navTools },
  ] as const;

  return (
    <>
      {/* 1. Unified Global Portal Header (identical hierarchy to PortalHeader.astro) */}
      <header className="relative z-50 px-3 pt-3 sm:px-6 lg:px-8">
        <div className="glass-bar mx-auto flex max-w-[1360px] flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-4 rounded-[20px] px-3 py-2.5 sm:px-5">
          <a
            href={homeHref ?? `/${locale}/`}
            aria-label="RaidLab"
            className="flex items-center gap-2.5 min-w-0 shrink-0 hover:opacity-90 transition-opacity"
          >
            <BrandPokeballIcon size={28} className="shrink-0" />
            <span className="hidden min-[400px]:inline truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              RaidLab
            </span>
            <span className="pokedex-leds hidden lg:inline-flex ml-1" aria-hidden="true">
              <span className="pokedex-led-main"></span>
              <span className="pokedex-led-dot bg-rose-500"></span>
              <span className="pokedex-led-dot bg-amber-400"></span>
              <span className="pokedex-led-dot bg-emerald-500"></span>
            </span>
          </a>

          <nav
            aria-label="Portal navigation"
            className="order-3 flex w-full md:order-none md:w-auto md:flex-initial min-w-0 items-center"
          >
            <div className="flex flex-1 sm:flex-initial min-w-0 items-center gap-1 rounded-[12px] bg-[#EAF2F0] dark:bg-[#17262A] p-1 overflow-x-auto overflow-y-hidden no-scrollbar">
              {portalPrimary.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={item.id === 'raids' ? 'page' : undefined}
                  className={`rounded-[9px] px-2.5 sm:px-3.5 py-1.5 text-xs md:text-[13px] font-semibold whitespace-nowrap transition-all ${
                    item.id === 'raids'
                      ? 'bg-white text-[#0E7C6B] shadow-xs dark:bg-[#111C1F] dark:text-[#2DD4BF]'
                      : 'text-[#435E61] hover:text-[#1A3538] dark:text-[#96B1B4] dark:hover:text-[#E8F3F4]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <span
                className="hidden sm:block h-4 w-px bg-[#CFE0DD] dark:bg-[#23383D] mx-0.5 shrink-0"
                aria-hidden="true"
              />
              {portalSecondary.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  className="rounded-[9px] px-2.5 sm:px-3.5 py-1.5 text-xs md:text-[13px] font-semibold whitespace-nowrap text-[#435E61] hover:text-[#1A3538] dark:text-[#96B1B4] dark:hover:text-[#E8F3F4] transition-all"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button data-global-search aria-label={t.field.search} className="glass-control">
              ⌕
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? t.lightModeTooltip : t.darkModeTooltip}
              aria-label={darkMode ? t.lightModeTooltip : t.darkModeTooltip}
              className="glass-control inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              title={t.langToggleTooltip}
              aria-label={`${locale.toUpperCase()} — ${t.langToggleTooltip}`}
              className="glass-control inline-flex h-9 min-w-[40px] items-center justify-center px-2.5 font-mono text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {locale.toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      {/* 2. In-Page Raid Simulator Sub-Navigation + Utility Actions (clean hierarchy, no vertical scrollbar) */}
      <div className="mx-auto w-full max-w-[1360px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-[#CFE0DD] dark:border-[#23383D] pb-3 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1A3538] dark:text-[#E8F3F4]">
              {t.appTitle}
            </h1>
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-1 overflow-x-auto overflow-y-hidden"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`border-b-2 px-3 pb-2 pt-1 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    activeTab === tab.id
                      ? 'border-[#0E7C6B] text-[#0E7C6B] dark:border-[#2DD4BF] dark:text-[#2DD4BF]'
                      : 'border-transparent text-[#435E61] hover:text-[#1A3538] dark:text-[#96B1B4] dark:hover:text-[#E8F3F4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pb-1">
            <button
              type="button"
              onClick={onCopyLink}
              title={linkCopied ? t.linkCopied : t.copyLinkTooltip}
              aria-label={t.copyLinkTooltip}
              className="glass-control inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {linkCopied ? <Check size={14} className="text-emerald-600" /> : <Link2 size={14} />}
              <span className="hidden sm:inline">{linkCopied ? t.linkCopied : t.copyLinkTooltip}</span>
            </button>
            <button
              type="button"
              onClick={onSwapMatchup}
              title={t.swapTooltip}
              aria-label={t.swapTooltip}
              className="glass-control inline-flex h-8 w-8 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ArrowLeftRight size={14} />
            </button>
            <button
              type="button"
              onClick={onReset}
              title={t.resetTooltip}
              aria-label={t.resetTooltip}
              className="glass-control inline-flex h-8 w-8 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
