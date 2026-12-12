// Investment ROI Planner: Lv. 30->40 vs. 40->50 efficiency, Meta Coverage Index & Elite TM delta.
import schedule from '@raid-lab/data/live-events.json';
import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  analyzeInvestmentRoi,
  getDefaultMoveForPokemon,
  getPokemonNativeMoves,
  POKEMON_MAP,
  type Pokemon,
  type PowerUpVariant,
  type RoiVerdict,
} from '@raid-lab/engine';
import { localizeMoveName, localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { CandyIcon, EliteTmIcon, GlassSelect, SegmentedControl, StardustIcon, TypeInlineList } from '@raid-lab/ui';
import { ClickablePokemonAvatar } from '../ClickablePokemonAvatar';
import { PokemonQuickDexModal } from '../PokemonQuickDexModal';
import { openQuickDex } from '../quickDexBus';
import { PokemonPicker } from '../raid/PokemonPicker';

function getInitialRoiPokemonId(): string {
  if (typeof window === 'undefined') return 'mewtwo';
  const match = window.location.hash.match(/(?:^#|&)p=([a-z0-9_]+)/i);
  const candidate = match?.[1] ? decodeURIComponent(match[1]) : '';
  return candidate && Object.hasOwn(POKEMON_MAP, candidate) ? candidate : 'mewtwo';
}

function encodeSimHash(payload: Record<string, unknown>): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return `#s=${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

const LEVEL_PRESETS = [15, 20, 25, 30, 35, 40] as const;

const VERDICT_PILL: Record<RoiVerdict, string> = {
  high_roi: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  balanced: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  xl_tier: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  already_reached: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25',
};

export const InvestmentRoiPanel: React.FC<{ locale: Locale }> = ({ locale }) => {
  const t = TRANSLATIONS[locale];
  const r = t.roi;
  const [pokemonId, setPokemonId] = useState(getInitialRoiPokemonId);
  const initSp = POKEMON_MAP[pokemonId] ?? POKEMON_MAP.mewtwo;
  const [fastMoveId, setFastMoveId] = useState(() => getDefaultMoveForPokemon(initSp, 'fast'));
  const [chargedMoveId, setChargedMoveId] = useState(() => getDefaultMoveForPokemon(initSp, 'charged'));
  const [currentLevel, setCurrentLevel] = useState<number>(30);
  const [variant, setVariant] = useState<PowerUpVariant>(() => (initSp.id.endsWith('_shadow') ? 'shadow' : 'normal'));
  const [partyPower, setPartyPower] = useState<number>(1);

  const pokemon = POKEMON_MAP[pokemonId] ?? POKEMON_MAP.mewtwo;
  const fastMoves = useMemo(() => getPokemonNativeMoves(pokemon, 'fast'), [pokemon]);
  const chargedMoves = useMemo(() => getPokemonNativeMoves(pokemon, 'charged'), [pokemon]);

  const handleSelectPokemon = (p: Pokemon) => {
    setPokemonId(p.id);
    setFastMoveId(getDefaultMoveForPokemon(p, 'fast'));
    setChargedMoveId(getDefaultMoveForPokemon(p, 'charged'));
    if (p.id.endsWith('_shadow')) setVariant('shadow');
    else if (variant === 'shadow') setVariant('normal');
  };

  const result = useMemo(
    () =>
      analyzeInvestmentRoi({
        pokemonId: pokemon.id,
        fastMoveId,
        chargedMoveId,
        currentLevel,
        ivs: [15, 15, 15],
        variant,
        partyPower,
      }),
    [pokemon.id, fastMoveId, chargedMoveId, currentLevel, variant, partyPower]
  );

  const [pinned, setPinned] = useState<typeof result>(null);
  const future = result?.coveredBosses.filter((b) =>
    schedule.events.some((e) => {
      const start = Date.parse(e.start ?? ''),
        delta = start - Date.now();
      return delta >= 0 && delta < 60 * 86400000 && e.name.toLowerCase().includes(b.bossName.toLowerCase());
    })
  );
  const displayName = localizePokemonName(pokemon.name, locale);
  const num = (v: number) => v.toLocaleString(t.numberLocale);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <section className="glass-panel relative z-20 p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r.selectSpecies}</span>
            <PokemonPicker
              selected={pokemon}
              locale={locale}
              placeholder={t.searchAttacker}
              ariaLabel={r.selectSpecies}
              onSelect={handleSelectPokemon}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r.variantLabel}</span>
            <SegmentedControl
              value={variant}
              options={[
                { value: 'normal' as const, label: r.variantNormal },
                { value: 'shadow' as const, label: r.variantShadow },
                { value: 'lucky' as const, label: r.variantLucky },
                { value: 'purified' as const, label: r.variantPurified },
              ]}
              onChange={setVariant}
              ariaLabel={r.variantLabel}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r.currentLevel}</span>
            <SegmentedControl
              value={currentLevel}
              options={LEVEL_PRESETS.map((lv) => ({ value: lv, label: `${lv}` }))}
              onChange={setCurrentLevel}
              ariaLabel={r.currentLevel}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{t.fastAttack}</span>
            <GlassSelect
              value={fastMoveId}
              options={fastMoves.map((m) => ({ value: m.id, label: localizeMoveName(m.id, m.name, locale) }))}
              onChange={setFastMoveId}
              ariaLabel={t.fastAttack}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{t.chargedAttack}</span>
            <GlassSelect
              value={chargedMoveId}
              options={chargedMoves.map((m) => ({ value: m.id, label: localizeMoveName(m.id, m.name, locale) }))}
              onChange={setChargedMoveId}
              ariaLabel={t.chargedAttack}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r.partyPowerLabel}</span>
            <SegmentedControl
              value={partyPower}
              options={[
                { value: 1, label: t.partyOff },
                { value: 2, label: t.raidV2.party2p },
                { value: 3, label: t.raidV2.party3p },
                { value: 4, label: t.raidV2.party4p },
              ]}
              onChange={setPartyPower}
              ariaLabel={r.partyPowerLabel}
            />
          </div>
        </div>
      </section>

      {result && (
        <>
          {/* Summary Hero: Artwork + Meta Coverage + Elite TM ROI */}
          <section className="glass-panel p-5 sm:p-6 grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr] md:items-center">
            <div className="flex items-center gap-4">
              <ClickablePokemonAvatar
                pokemonId={pokemon.id}
                name={displayName}
                primaryType={pokemon.types[0]}
                size={84}
                locale={locale}
                isShadow={variant === 'shadow' || pokemon.id.endsWith('_shadow')}
                variant="artwork"
                dex={pokemon.dex}
              />
              <div className="min-w-0 flex flex-col items-start gap-1.5">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">{displayName}</h2>
                <TypeInlineList types={pokemon.types} iconSize={16} locale={locale} />
                <a
                  href={`/${locale}/raids${encodeSimHash({
                    attackerId: pokemon.id,
                    atkFastId: fastMoveId,
                    atkChargedId: chargedMoveId,
                    atkLevel: currentLevel,
                    atkShadow: variant === 'shadow' || pokemon.id.endsWith('_shadow'),
                  })}`}
                  className="mt-1 inline-flex items-center rounded-[10px] bg-sky-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-800 transition-colors whitespace-nowrap"
                >
                  {t.dexDetail.simAttacker}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[16px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/50 dark:bg-white/[0.03] p-4 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300">
                  <TrendingUp size={14} />
                  <span>{r.metaCoverageTitle}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  {r.metaCoverageSummary(
                    result.coveredBosses.length,
                    result.totalBenchmarkBosses,
                    result.metaCoveragePct
                  )}
                </p>
              </div>

              <div className="rounded-[16px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/50 dark:bg-white/[0.03] p-4 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <EliteTmIcon size={16} />
                  <span>{r.eliteTmTitle}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  {result.usesEliteTm ? r.eliteTmGain(result.eliteTmGainPct) : r.eliteTmNotNeeded}
                </p>
              </div>
            </div>
          </section>

          <section className="glass-panel space-y-3 p-4">
            <h2 className="font-bold">{t.field.upcoming}</h2>
            <p>{future?.map((b) => b.bossName).join(' · ') || t.field.noData}</p>
            <button className="go-cta px-4" onClick={() => setPinned(result)}>
              {t.field.compare} · A = {displayName}
            </button>
            {pinned && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[pinned, result].map((item, index) => (
                  <div key={index} className="go-tray p-3 text-sm">
                    <strong>
                      {index ? 'B' : 'A'} · {localizePokemonName(item.pokemon.name, locale)}
                    </strong>
                    {item.milestones.map((m) => (
                      <div key={m.id} className="my-2">
                        {m.fromLevel}→{m.toLevel} · {m.avgEdpsAfter.toFixed(2)} eDPS ({m.gainPct.toFixed(1)}%)
                        <p>
                          {num(m.stardust)} {r.dustCost} · {m.candy} {r.candyCost} · {m.xlCandy} XL
                        </p>
                      </div>
                    ))}
                    {item.usesEliteTm ? r.eliteTmGain(item.eliteTmGainPct) : r.eliteTmNotNeeded}
                  </div>
                ))}
              </div>
            )}
          </section>
          {/* Upgrade Milestones Comparison (30->40 vs 40->50) */}
          <section className="glass-panel p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{r.milestonesTitle}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {result.milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/55 dark:bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {t.lvShort}. {m.fromLevel} → {m.toLevel}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${VERDICT_PILL[m.verdict]}`}
                    >
                      {r.verdicts[m.verdict]}
                    </span>
                  </div>

                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">{r.edpsGain}</dt>
                      <dd className="font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                        +{m.gainPct.toFixed(1)}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <StardustIcon size={14} />
                        {r.dustCost}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {num(m.stardust)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <CandyIcon size={14} />
                        {r.candyCost}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {num(m.candy)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">{r.xlCandyCost}</dt>
                      <dd className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                        {num(m.xlCandy)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-900/[0.06] dark:border-white/[0.07] pt-1.5">
                      <dt className="text-slate-500 dark:text-slate-400">{r.efficiencyLabel}</dt>
                      <dd className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        +{m.gainPer100kDust.toFixed(1)}%
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </section>

          {/* Covered Meta Bosses Table */}
          <section className="glass-panel p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{r.coveredBossesTitle}</h2>
            {result.coveredBosses.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{r.noCoveredBosses}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-900/[0.07] dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3">{t.defenderTitle}</th>
                      <th className="py-2 px-2 text-right">Mult.</th>
                      <th className="py-2 px-2 text-right">Nv. 30</th>
                      <th className="py-2 px-2 text-right">Nv. 40</th>
                      <th className="py-2 pl-2 text-right">Nv. 50</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.06] font-mono tabular-nums">
                    {result.coveredBosses.map((b) => (
                      <tr key={b.bossId}>
                        <td className="py-2 pr-3 font-sans font-semibold text-slate-900 dark:text-white">
                          <button
                            type="button"
                            onClick={() => openQuickDex(b.bossId)}
                            className="text-left hover:text-sky-600 dark:hover:text-sky-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
                          >
                            {localizePokemonName(b.bossName, locale)}
                          </button>
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {b.effectiveness >= 2.5 ? '2.56×' : '1.6×'}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                          {b.edps30.toFixed(1)}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-sky-600 dark:text-sky-400">
                          {b.edps40.toFixed(1)}
                        </td>
                        <td className="py-2 pl-2 text-right text-slate-900 dark:text-white">{b.edps50.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      <PokemonQuickDexModal locale={locale} />
    </div>
  );
};
