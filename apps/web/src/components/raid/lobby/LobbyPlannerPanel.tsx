// Shareable Duo/Trio/Quad Lobby Planner with live Monte Carlo verdict & PNG share card.
import React, { useState } from 'react';
import { Check, Download, Link2 } from 'lucide-react';
import {
  buildDefaultLobbyPlan,
  getDefaultMoveForPokemon,
  MEGA_ALLY_BOOSTS,
  POKEMON_MAP,
  savedTeamToBoxSlots,
  type BattleConfig,
  type LobbyPlanConfig,
  type Pokemon,
  type SavedTeamPokemon,
} from '@raid-lab/engine';
import { localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { FriendsIcon, MaxReviveIcon, SegmentedControl } from '@raid-lab/ui';
import { ClickablePokemonAvatar } from '../../ClickablePokemonAvatar';
import { BattleProtocolCard } from '../BattleProtocolCard';
import { MonteCarloSummaryCard } from '../MonteCarloSummaryCard';
import { PokemonPicker } from '../PokemonPicker';
import { renderLobbyShareCardPng } from './lobbyShareCard';
import { lobbyPlanFromHash, lobbyPlanToHash } from './lobbyUrl';
import { useLobbyWorker } from './useLobbyWorker';

interface LobbyPlannerPanelProps {
  config: BattleConfig;
  savedTeam: SavedTeamPokemon[];
  locale: Locale;
}

const LEVEL_PRESETS = [30, 35, 40, 50] as const;

export const LobbyPlannerPanel: React.FC<LobbyPlannerPanelProps> = ({ config, savedTeam, locale }) => {
  const t = TRANSLATIONS[locale];
  const l = t.lobby;
  const [plan, setPlan] = useState<LobbyPlanConfig>(() => {
    const fallback = buildDefaultLobbyPlan(config);
    fallback.trainers = fallback.trainers.map((tr, i) => ({ ...tr, label: l.trainerDefault(i + 1) }));
    if (typeof window !== 'undefined') {
      const fromHash = lobbyPlanFromHash(window.location.hash, fallback);
      if (fromHash) return fromHash;
    }
    return fallback;
  });
  const [copiedLink, setCopiedLink] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);

  const boss = POKEMON_MAP[plan.bossId] ?? POKEMON_MAP[config.defenderId];
  const { result: lobbyResult, isUpdating } = useLobbyWorker(plan, savedTeam, 160);

  const setGroupSize = (count: number) => {
    setPlan((prev) => {
      const next = [...prev.trainers];
      while (next.length < count) {
        const template = next[next.length - 1] ?? next[0];
        next.push({
          ...template,
          id: `t${next.length + 1}`,
          label: l.trainerDefault(next.length + 1),
          level: 35,
          useBox: false,
        });
      }
      return { ...prev, trainers: next.slice(0, count) };
    });
  };

  const updateTrainer = (idx: number, patch: Partial<LobbyPlanConfig['trainers'][number]>) => {
    setPlan((prev) => ({
      ...prev,
      trainers: prev.trainers.map((tr, i) => (i === idx ? { ...tr, ...patch } : tr)),
    }));
  };

  const handleTrainerPokemon = (idx: number, pokemon: Pokemon) => {
    updateTrainer(idx, {
      pokemonId: pokemon.id,
      fastMoveId: getDefaultMoveForPokemon(pokemon, 'fast'),
      chargedMoveId: getDefaultMoveForPokemon(pokemon, 'charged'),
      isShadow: pokemon.id.endsWith('_shadow'),
    });
  };

  const handleCopyLobbyLink = async () => {
    if (typeof window === 'undefined') return;
    // Embed Box snapshots for any trainer using their Box so the shared URL reproduces identically.
    const portablePlan: LobbyPlanConfig = {
      ...plan,
      trainers: plan.trainers.map((tr) =>
        tr.useBox && !tr.boxSlots?.length && savedTeam.length > 0
          ? { ...tr, boxSlots: savedTeamToBoxSlots(savedTeam) }
          : tr
      ),
    };
    const hash = lobbyPlanToHash(portablePlan);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${hash}`);
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadCard = () => {
    if (!lobbyResult) return;
    const dataUrl = renderLobbyShareCardPng(plan, lobbyResult, locale);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `raidlab-lobby-${plan.bossId}.png`;
    a.click();
    setCardSaved(true);
    window.setTimeout(() => setCardSaved(false), 1800);
  };

  return (
    <div className="space-y-6">
      {plan.raidTier === '7' && <BattleProtocolCard mode="superMega" locale={locale} />}
      {plan.bossShadow && <BattleProtocolCard mode="shadow" locale={locale} />}

      <section className="glass-panel p-5 sm:p-7 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            {boss && (
              <ClickablePokemonAvatar
                pokemonId={boss.id}
                name={localizePokemonName(boss.name, locale)}
                primaryType={boss.types[0]}
                size={56}
                locale={locale}
                isShadow={plan.bossShadow}
                variant="artwork"
                dex={boss.dex}
              />
            )}
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {l.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{l.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              data-tool="lobby"
              type="button"
              onClick={handleCopyLobbyLink}
              className="glass-control inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Link2 size={14} />}
              <span>{copiedLink ? l.lobbyLinkCopied : l.copyLobbyLink}</span>
            </button>
            <button
              data-tool="lobby"
              type="button"
              onClick={handleDownloadCard}
              className="rounded-[14px] bg-sky-700 px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
            >
              <Download size={14} />
              <span>{cardSaved ? l.shareCardReady : l.downloadShareCard}</span>
            </button>
          </div>
        </div>

        {/* Shared Lobby Controls */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <FriendsIcon size={16} />
              {l.groupSize}
            </span>
            <SegmentedControl
              value={plan.trainers.length}
              options={[1, 2, 3, 4].map((n) => ({ value: n, label: `${n}` }))}
              onChange={setGroupSize}
              ariaLabel={l.groupSize}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{l.partyPowerFree}</span>
            <SegmentedControl
              value={plan.partyPowerEnabled ? 1 : 0}
              options={[
                { value: 0, label: t.partyOff },
                { value: 1, label: `${Math.max(2, plan.trainers.length)}P` },
              ]}
              onChange={(v) => setPlan((p) => ({ ...p, partyPowerEnabled: v === 1 }))}
              ariaLabel={l.partyPowerFree}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{l.megaLobbyLabel}</span>
            <SegmentedControl
              value={plan.megaLobbyBoost}
              options={MEGA_ALLY_BOOSTS.map((v) => ({ value: v, label: v === 1 ? t.megaOff : `${v}×` }))}
              onChange={(megaLobbyBoost) => setPlan((p) => ({ ...p, megaLobbyBoost }))}
              ariaLabel={l.megaLobbyLabel}
            />
          </div>
        </div>

        {/* Live Verdict & Relobby Strategy */}
        {lobbyResult && (
          <div className="space-y-3">
            <MonteCarloSummaryCard mc={lobbyResult.mc} isUpdating={isUpdating} locale={locale} />
            <div className="flex items-start gap-2 rounded-[14px] border border-sky-500/25 bg-sky-500/8 px-4 py-2.5 text-xs text-slate-800 dark:text-slate-100">
              <MaxReviveIcon size={16} className="mt-0.5" />
              <span>
                <strong className="text-sky-700 dark:text-sky-300">{l.relobbyTitle}:</strong>{' '}
                {l.relobbyAdvice[lobbyResult.relobbyAdvice]}
              </span>
            </div>
          </div>
        )}

        {/* Trainer Roster Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {plan.trainers.map((tr, idx) => {
            const sp = POKEMON_MAP[tr.pokemonId] ?? POKEMON_MAP[config.attackerId];
            return (
              <div
                key={tr.id}
                className="rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/50 dark:bg-white/[0.03] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={tr.label}
                    maxLength={24}
                    aria-label={`${l.groupSize} ${idx + 1}`}
                    onChange={(e) => updateTrainer(idx, { label: e.target.value })}
                    className="glass-control w-36 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-white"
                  />
                  <div className="flex items-center gap-1">
                    {LEVEL_PRESETS.map((lv) => (
                      <button
                        data-tool="lobby"
                        key={lv}
                        type="button"
                        onClick={() => updateTrainer(idx, { level: lv })}
                        className={`rounded-lg px-2 py-1 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          tr.level === lv ? 'bg-sky-700 text-white' : 'glass-control text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lv}
                      </button>
                    ))}
                  </div>
                </div>

                {sp && (
                  <PokemonPicker
                    selected={sp}
                    locale={locale}
                    placeholder={t.searchAttacker}
                    ariaLabel={`${tr.label} — ${t.attackerTitle}`}
                    onSelect={(p) => handleTrainerPokemon(idx, p)}
                  />
                )}

                {savedTeam.length > 0 && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tr.useBox)}
                      onChange={(e) =>
                        updateTrainer(idx, {
                          useBox: e.target.checked,
                          boxSlots: e.target.checked ? savedTeamToBoxSlots(savedTeam) : undefined,
                        })
                      }
                      className="rounded border-slate-400 text-sky-600 focus:ring-sky-500"
                    />
                    <span>
                      {l.useMyBox} ({Math.min(6, savedTeam.length)})
                    </span>
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
