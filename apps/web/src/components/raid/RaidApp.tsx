// Root component: owns the BattleConfig, the saved team and comparisons, asks the engine for results and switches between the tabs.
import { useEffect, useMemo, useState } from 'react';
import type {
  BattleConfig,
  ComparisonSnapshot,
  Pokemon,
  SavedTeamPokemon,
  TopCounterEntry,
} from '@raid-lab/engine/types';
import {
  calculateRaidBattle,
  CHARGED_MOVES,
  FAST_MOVES,
  getDefaultMoveForPokemon,
  MOVES_MAP,
  POKEMON_LIST,
  POKEMON_MAP,
  rankAttackerMovesets,
} from '@raid-lab/engine';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { AppHeader, type ActiveTab, type AppTab } from './AppHeader';
import { AttackerPanel } from './AttackerPanel';
import { DefenderPanel } from './DefenderPanel';
import { BattleModifiersBar } from './BattleModifiersBar';
import { ResultsPanel } from './ResultsPanel';
import { MovesetRankingPanel } from './MovesetRankingPanel';
import { ComparePanel } from './ComparePanel';
import { TopCountersPanel } from './TopCountersPanel';
import { LobbyPlannerPanel } from './lobby/LobbyPlannerPanel';
import { PokemonQuickDexModal } from '../PokemonQuickDexModal';
import { hasLobbyHash } from './lobby/lobbyUrl';
import { TeamPanel } from './TeamPanel';
import { MethodPanel } from './MethodPanel';
import {
  detectLocale,
  loadInitialConfig,
  loadPrefs,
  loadSavedTeam,
  loadSnapshots,
  saveConfig,
  savePrefs,
  saveSavedTeam,
  saveSnapshots,
} from '../../state/persistence';
import { DEFAULT_CONFIG } from '../../state/defaultConfig';
import { dataMeta as DATA_META } from '@raid-lab/data';

export interface RaidAppProps {
  initialLocale?: Locale;
  homeHref?: string;
  localeSwitchHref?: string;
  privacyHref?: string;
}

export default function RaidApp({ initialLocale, homeHref, localeSwitchHref, privacyHref }: RaidAppProps = {}) {
  const [config, setConfig] = useState<BattleConfig>(() => loadInitialConfig(DEFAULT_CONFIG));
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    typeof window !== 'undefined' && hasLobbyHash(window.location.hash) ? 'lobby' : 'simulator'
  );
  const [snapshots, setSnapshots] = useState<ComparisonSnapshot[]>(() =>
    loadSnapshots(DEFAULT_CONFIG).flatMap((snap) => {
      const res = calculateRaidBattle(snap.config);
      return res ? [{ ...snap, result: res }] : [];
    })
  );
  const [linkCopied, setLinkCopied] = useState(false);
  const [savedTeam, setSavedTeam] = useState<SavedTeamPokemon[]>(() => loadSavedTeam());
  const [justPinned, setJustPinned] = useState(false);
  const [justSavedToTeam, setJustSavedToTeam] = useState(false);
  const [locale, setLocale] = useState<Locale>(() => initialLocale ?? loadPrefs().locale ?? detectLocale());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = loadPrefs().darkMode;
    return typeof saved === 'boolean'
      ? saved
      : typeof document !== 'undefined' &&
          (document.documentElement.classList.contains('dark') ||
            (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false));
  });

  useEffect(() => {
    saveConfig(config, DEFAULT_CONFIG);
  }, [config]);
  useEffect(() => {
    savePrefs({ locale, darkMode });
  }, [locale, darkMode]);
  useEffect(() => {
    saveSnapshots(snapshots.map(({ id, label, config: c }) => ({ id, label, config: c })));
  }, [snapshots]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Clipboard blocked: the address bar already has the link.
    }
  };

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    saveSavedTeam(savedTeam);
  }, [savedTeam]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
    document.title = `RaidLab - ${t.appTitle}`;
  }, [locale, t.appTitle]);

  const attacker = POKEMON_MAP[config.attackerId] || POKEMON_LIST[0];
  const defender = POKEMON_MAP[config.defenderId] || POKEMON_LIST[0];
  const fastMove = MOVES_MAP[config.atkFastId] || FAST_MOVES[0];
  const chargedMove = MOVES_MAP[config.atkChargedId] || CHARGED_MOVES[0];
  const defFast = MOVES_MAP[config.defFastId] || FAST_MOVES[0];
  const defCharged = MOVES_MAP[config.defChargedId] || CHARGED_MOVES[0];

  const result = useMemo(() => calculateRaidBattle(config), [config]);
  const movesetRankings = useMemo(() => rankAttackerMovesets(config), [config]);

  const updateConfig = (patch: Partial<BattleConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const isMegaForm = (id: string) => id.includes('_mega') || id.includes('_primal');

  const handleSelectAttacker = (pokemon: Pokemon) => {
    setConfig((prev) => ({
      ...prev,
      attackerId: pokemon.id,
      atkLevel: !isMegaForm(pokemon.id) && prev.atkLevel > 51 ? 51 : prev.atkLevel,
      atkFastId: getDefaultMoveForPokemon(pokemon, 'fast'),
      atkChargedId: getDefaultMoveForPokemon(pokemon, 'charged'),
      atkShadow: pokemon.id.endsWith('_shadow'),
    }));
  };

  const handleSelectDefender = (pokemon: Pokemon) => {
    setConfig((prev) => ({
      ...prev,
      defenderId: pokemon.id,
      defType1: pokemon.types[0] || 'Normal',
      defType2: pokemon.types[1] || '',
      defFastId: getDefaultMoveForPokemon(pokemon, 'fast'),
      defChargedId: getDefaultMoveForPokemon(pokemon, 'charged'),
      bossShadow: pokemon.id.endsWith('_shadow'),
      bossShadowSubdued: false,
    }));
  };

  const handleSwapMatchup = () => {
    setConfig((prev) => {
      const nextAtk = POKEMON_MAP[prev.defenderId] || POKEMON_LIST[0];
      const nextDef = POKEMON_MAP[prev.attackerId] || POKEMON_LIST[0];
      return {
        ...prev,
        attackerId: nextAtk.id,
        atkLevel: !isMegaForm(nextAtk.id) && prev.atkLevel > 51 ? 51 : prev.atkLevel,
        defenderId: nextDef.id,
        atkFastId: prev.defFastId,
        atkChargedId: prev.defChargedId,
        atkShadow: nextAtk.id.endsWith('_shadow') || prev.bossShadow,
        bossShadow: nextDef.id.endsWith('_shadow') || prev.atkShadow,
        bossShadowSubdued: false,
        defType1: nextDef.types[0] || 'Normal',
        defType2: nextDef.types[1] || '',
        defFastId: prev.atkFastId,
        defChargedId: prev.atkChargedId,
      };
    });
  };

  const handlePinComparison = () => {
    if (!result) return;
    const entry: ComparisonSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: `${result.attacker.name} vs ${result.defender.name}`,
      config: { ...config },
      result,
    };
    setSnapshots((prev) => [entry, ...prev].slice(0, 12));
    setJustPinned(true);
    window.setTimeout(() => setJustPinned(false), 1800);
  };

  const handleApplyRankedMoveset = (fastId: string, chargedId: string) => {
    updateConfig({ atkFastId: fastId, atkChargedId: chargedId });
    setActiveTab('simulator');
  };

  const handleLoadSnapshot = (snapshot: ComparisonSnapshot) => {
    setConfig({ ...snapshot.config });
    setActiveTab('simulator');
  };

  const handleUseCounter = (entry: TopCounterEntry, counterLevel: number) => {
    setConfig((prev) => ({
      ...prev,
      attackerId: entry.pokemon.id,
      atkLevel: counterLevel,
      atkIV: 15,
      defIV: 15,
      staIV: 15,
      atkFastId: entry.fastMove.id,
      atkChargedId: entry.chargedMove.id,
      atkShadow: entry.isShadow,
    }));
    setActiveTab('simulator');
  };

  const handleSaveCurrentToTeam = (nickname?: string) => {
    const entry: SavedTeamPokemon = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nickname: nickname || undefined,
      pokemonId: config.attackerId,
      level: config.atkLevel,
      atkIV: config.atkIV,
      defIV: config.defIV,
      staIV: config.staIV,
      fastMoveId: config.atkFastId,
      chargedMoveId: config.atkChargedId,
      isShadow: config.atkShadow,
      createdAt: Date.now(),
    };
    setSavedTeam((prev) => [entry, ...prev]);
    setJustSavedToTeam(true);
    window.setTimeout(() => setJustSavedToTeam(false), 1800);
  };

  const handleSaveCounterToTeam = (entry: TopCounterEntry, counterLevel: number) => {
    const member: SavedTeamPokemon = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      pokemonId: entry.pokemon.id,
      level: counterLevel,
      atkIV: 15,
      defIV: 15,
      staIV: 15,
      fastMoveId: entry.fastMove.id,
      chargedMoveId: entry.chargedMove.id,
      isShadow: entry.isShadow,
      createdAt: Date.now(),
    };
    setSavedTeam((prev) => [member, ...prev]);
  };

  const handleLoadTeamMember = (member: SavedTeamPokemon) => {
    setConfig((prev) => ({
      ...prev,
      attackerId: member.pokemonId,
      atkLevel: member.level,
      atkIV: member.atkIV,
      defIV: member.defIV,
      staIV: member.staIV,
      atkFastId: member.fastMoveId,
      atkChargedId: member.chargedMoveId,
      atkShadow: member.isShadow,
    }));
    setActiveTab('simulator');
  };

  const totalMovesCount = FAST_MOVES.length + CHARGED_MOVES.length;

  const tabs: AppTab[] = [
    { id: 'simulator', label: t.navSimulator, short: t.navSimulator },
    { id: 'topCounters', label: t.navTopCounters, short: t.navTopCountersShort },
    { id: 'lobby', label: t.lobby.navLobby, short: t.lobby.navLobbyShort },
    {
      id: 'team',
      label: savedTeam.length > 0 ? `${t.navTeam} (${savedTeam.length})` : t.navTeam,
      short: t.navTeam,
    },
    { id: 'ranking', label: t.navMovesets, short: t.navMovesets },
    {
      id: 'compare',
      label: snapshots.length > 0 ? `${t.navCompare} (${snapshots.length})` : t.navCompare,
      short: t.navCompare,
    },
    { id: 'method', label: t.navMethod, short: t.navMethodShort },
  ];

  const scrollToResults = () => {
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleLocale = () => {
    const nextLocale: Locale = locale === 'pt' ? 'en' : 'pt';
    savePrefs({ locale: nextLocale, darkMode });
    if (localeSwitchHref && typeof window !== 'undefined') {
      window.location.assign(`${localeSwitchHref}${window.location.hash}`);
      return;
    }
    setLocale(nextLocale);
  };

  return (
    <div className="glass-canvas min-h-screen text-slate-900 dark:text-slate-100 transition-colors flex flex-col">
      <AppHeader
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        locale={locale}
        darkMode={darkMode}
        linkCopied={linkCopied}
        homeHref={homeHref}
        onCopyLink={handleCopyLink}
        onSwapMatchup={handleSwapMatchup}
        onReset={() => setConfig(DEFAULT_CONFIG)}
        onToggleLocale={handleToggleLocale}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      {/* Main Content Viewport */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 pb-36 md:pb-6 sm:px-6 lg:px-8 space-y-6"
      >
        {activeTab === 'simulator' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Tactical Setup Column (Attacker, Boss, Modifiers) */}
            <div className="relative z-30 xl:col-span-5 space-y-5">
              <AttackerPanel
                attacker={attacker}
                fastMove={fastMove}
                chargedMove={chargedMove}
                attackerCp={result?.attackerCp ?? 0}
                config={config}
                locale={locale}
                onSelectPokemon={handleSelectAttacker}
                onChange={updateConfig}
                onSaveToTeam={() => handleSaveCurrentToTeam()}
                justSavedToTeam={justSavedToTeam}
              />

              <DefenderPanel
                defender={defender}
                defFast={defFast}
                defCharged={defCharged}
                config={config}
                locale={locale}
                onSelectPokemon={handleSelectDefender}
                onChange={updateConfig}
              />

              <BattleModifiersBar config={config} locale={locale} onChange={updateConfig} />
            </div>

            {/* Right Sticky Live Verdict Column (above the fold on desktop) */}
            {result && (
              <div id="results" className="xl:col-span-7 xl:sticky xl:top-20 scroll-mt-24">
                <ResultsPanel
                  result={result}
                  config={config}
                  locale={locale}
                  onPinComparison={handlePinComparison}
                  justPinned={justPinned}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'topCounters' && (
          <TopCountersPanel
            defender={defender}
            defFast={defFast}
            defCharged={defCharged}
            config={config}
            locale={locale}
            onSelectDefender={handleSelectDefender}
            onChangeConfig={updateConfig}
            onUseCounter={handleUseCounter}
            onSaveCounterToTeam={handleSaveCounterToTeam}
          />
        )}

        {activeTab === 'lobby' && <LobbyPlannerPanel config={config} savedTeam={savedTeam} locale={locale} />}

        {activeTab === 'team' && (
          <TeamPanel
            team={savedTeam}
            config={config}
            currentAttacker={attacker}
            currentFastMove={fastMove}
            currentChargedMove={chargedMove}
            currentCp={result?.attackerCp ?? 0}
            defender={defender}
            locale={locale}
            onSaveCurrentAttacker={handleSaveCurrentToTeam}
            onImportTeamMembers={(members) => setSavedTeam((prev) => [...members, ...prev])}
            onLoadTeamMember={handleLoadTeamMember}
            onDeleteTeamMember={(id) => setSavedTeam((prev) => prev.filter((item) => item.id !== id))}
            onClearTeam={() => setSavedTeam([])}
          />
        )}

        {activeTab === 'ranking' && (
          <MovesetRankingPanel
            attacker={attacker}
            defender={defender}
            isShadow={config.atkShadow}
            locale={locale}
            rankings={movesetRankings}
            onApplyMoveset={handleApplyRankedMoveset}
          />
        )}

        {activeTab === 'method' && <MethodPanel locale={locale} />}

        {activeTab === 'compare' && (
          <ComparePanel
            snapshots={snapshots}
            locale={locale}
            onSaveCurrent={handlePinComparison}
            onRemove={(id) => setSnapshots((prev) => prev.filter((s) => s.id !== id))}
            onClearAll={() => setSnapshots([])}
            onLoadSnapshot={handleLoadSnapshot}
          />
        )}
      </main>

      <footer className="mx-auto w-full max-w-[1360px] px-5 pb-10 pt-4 text-center space-y-1.5 text-xs md:text-sm text-[#435E61] dark:text-[#96B1B4]">
        <p className="font-medium text-[#1A3538] dark:text-[#E8F3F4]">
          {t.footerMeta(POKEMON_LIST.length.toLocaleString(t.numberLocale), totalMovesCount)}
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>
            {t.footerDataDate(
              new Date(DATA_META.generatedAt).toLocaleDateString(t.numberLocale, { dateStyle: 'medium' })
            )}
          </span>
          {' · '}
          <a
            href="https://github.com/hiagoyanes/raid-lab/issues/new?template=sugestao.yml"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0A5C50] dark:text-[#2DD4BF] hover:underline"
          >
            {locale === 'pt' ? 'Feedback' : 'Feedback'}
          </a>
          {privacyHref && (
            <>
              {' · '}
              <a href={privacyHref} className="hover:underline">
                {t.privacyLink}
              </a>
            </>
          )}
        </p>
      </footer>

      {/* Phone: result summary + bottom tab bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] space-y-2">
        {activeTab === 'simulator' && result && (
          <button
            type="button"
            onClick={scrollToResults}
            className="glass-bar w-full rounded-[16px] px-4 py-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <span>
              DPS <span className="font-mono text-sky-600 dark:text-sky-400">{result.dps.toFixed(1)}</span>
            </span>
            <span>
              TDO <span className="font-mono">{result.tdo.toFixed(0)}</span>
            </span>
            <span
              className={
                result.canSolo ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }
            >
              {result.canSolo ? t.soloOk : t.needsTrainers(result.recommended)}
            </span>
          </button>
        )}
        <nav aria-label="Primary navigation" className="glass-bar grid grid-cols-7 gap-0.5 rounded-[18px] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`rounded-[13px] px-0.5 py-2 text-[10.5px] font-semibold leading-tight truncate transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.short}
            </button>
          ))}
        </nav>
      </div>
      <PokemonQuickDexModal locale={locale} />
    </div>
  );
}
