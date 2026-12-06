// Top bar: tab navigation plus share link, swap attacker and boss, reset, language and theme buttons.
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

/** Sticky top bar: brand, desktop tab navigation and the utility buttons. */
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
  return (
    <>
      {/* Top Floating Apple Glass Bar */}
      <header className="sticky top-0 z-50 px-4 pt-3 sm:px-6 lg:px-8">
        <div className="glass-bar mx-auto flex max-w-[1360px] items-center justify-between gap-3 sm:gap-6 rounded-[20px] px-4 py-2.5 sm:px-5">
          {/* Zone 1: Brand + Hyphenated Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            {homeHref ? (
              <a href={homeHref} className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity">
                <BrandPokeballIcon size={28} className="shrink-0" />
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  <span className="font-extrabold">RaidLab</span>
                  <span className="hidden md:inline font-normal text-[#435E61] dark:text-[#96B1B4]"> - </span>
                  <span className="hidden md:inline font-semibold text-slate-700 dark:text-slate-200">
                    {t.appTitle}
                  </span>
                </h1>
              </a>
            ) : (
              <>
                <BrandPokeballIcon size={28} className="shrink-0" />
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  <span className="font-extrabold">RaidLab</span>
                  <span className="hidden md:inline font-normal text-[#435E61] dark:text-[#96B1B4]"> - </span>
                  <span className="hidden md:inline font-semibold text-slate-700 dark:text-slate-200">
                    {t.appTitle}
                  </span>
                </h1>
              </>
            )}
          </div>

          {/* Zone 2: Pokémon GO-style thin-underline tabs (desktop; phones use the bottom bar) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 border-b border-[#CFE0DD] dark:border-[#23383D] max-w-full overflow-x-auto apple-scroll"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`-mb-px border-b-2 px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  activeTab === tab.id
                    ? 'border-[#0E7C6B] text-[#0E7C6B] dark:border-[#2DD4BF] dark:text-[#2DD4BF]'
                    : 'border-transparent text-[#435E61] hover:text-[#1A3538] dark:text-[#96B1B4] dark:hover:text-[#E8F3F4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Utilities (Swap, Reset, PT/EN Language Toggle, Light/Dark Toggle) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onCopyLink}
              title={linkCopied ? t.linkCopied : t.copyLinkTooltip}
              aria-label={t.copyLinkTooltip}
              className="glass-control inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {linkCopied ? <Check size={15} className="text-emerald-600" /> : <Link2 size={15} />}
            </button>
            <button
              type="button"
              onClick={onSwapMatchup}
              title={t.swapTooltip}
              aria-label={t.swapTooltip}
              className="glass-control inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ArrowLeftRight size={15} />
            </button>
            <button
              type="button"
              onClick={onReset}
              title={t.resetTooltip}
              aria-label={t.resetTooltip}
              className="glass-control hidden sm:inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              title={t.langToggleTooltip}
              aria-label={`${locale.toUpperCase()} — ${t.langToggleTooltip}`}
              className="glass-control inline-flex h-9 min-w-[44px] items-center justify-center px-2.5 font-mono text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? t.lightModeTooltip : t.darkModeTooltip}
              aria-label={darkMode ? t.lightModeTooltip : t.darkModeTooltip}
              className="glass-control inline-flex h-9 w-9 items-center justify-center text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
        {/* Compact Portal Switcher Strip (desktop): prevents getting trapped inside /raids */}
        <nav
          aria-label="Portal navigation"
          className="mx-auto mt-1.5 hidden md:flex max-w-[1360px] items-center justify-center gap-1.5 text-[11px] font-semibold"
        >
          {[
            { href: `/${locale}/`, label: t.raidV2.navWeek },
            { href: `/${locale}/max/`, label: t.maxLab.nav },
            { href: `/${locale}/roi/`, label: t.roi.navRoiBox },
            { href: `/${locale}/dex/`, label: t.portal.navDex },
            { href: `/${locale}/events/`, label: t.events.nav },
            { href: `/${locale}/tools/`, label: t.portal.navTools },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full border border-slate-900/[0.07] dark:border-white/[0.09] bg-white/60 dark:bg-slate-900/55 px-3 py-1 text-slate-600 hover:text-slate-900 hover:bg-white/90 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/80 transition-colors backdrop-blur-md"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </header>
    </>
  );
};
