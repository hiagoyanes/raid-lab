import React, { useMemo, useState } from 'react';
import { POKEMON_LIST, POKEMON_MAP, rankPvpSpread, type PvpLeague } from '@raid-lab/engine';
import { localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { PokemonIcon, SegmentedControl, TypeInlineList } from '@raid-lab/ui';

interface PvpRankPanelProps {
  locale: Locale;
  initialIvs?: [number, number, number];
}

function parseIvDraft(raw: string, fallback: number, floor: number): number {
  const base = !raw.trim() || !Number.isFinite(Number(raw)) ? fallback : Math.round(Number(raw));
  return Math.max(floor, Math.min(15, base));
}

export const PvpRankPanel: React.FC<PvpRankPanelProps> = ({ locale, initialIvs }) => {
  const t = TRANSLATIONS[locale];
  const [pokemonId, setPokemonId] = useState('azumarill');
  const [search, setSearch] = useState('');
  const [ivFloor, setIvFloor] = useState(0);
  const [atkDraft, setAtkDraft] = useState(String(initialIvs?.[0] ?? 0));
  const [defDraft, setDefDraft] = useState(String(initialIvs?.[1] ?? 15));
  const [staDraft, setStaDraft] = useState(String(initialIvs?.[2] ?? 15));
  const [league, setLeague] = useState<PvpLeague>('great');

  const atkIV = parseIvDraft(atkDraft, initialIvs?.[0] ?? 0, ivFloor);
  const defIV = parseIvDraft(defDraft, initialIvs?.[1] ?? 15, ivFloor);
  const staIV = parseIvDraft(staDraft, initialIvs?.[2] ?? 15, ivFloor);

  const handleFloorChange = (nextRaw: string) => {
    const nextFloor = Math.max(0, Math.min(15, Number(nextRaw) || 0));
    setIvFloor(nextFloor);
    setAtkDraft((prev) => String(parseIvDraft(prev, atkIV, nextFloor)));
    setDefDraft((prev) => String(parseIvDraft(prev, defIV, nextFloor)));
    setStaDraft((prev) => String(parseIvDraft(prev, staIV, nextFloor)));
  };

  const pokemon = POKEMON_MAP[pokemonId] ?? POKEMON_LIST[0];
  const result = useMemo(
    () => rankPvpSpread(pokemon, atkIV, defIV, staIV, league, 50, ivFloor),
    [pokemon, atkIV, defIV, staIV, league, ivFloor]
  );

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return POKEMON_LIST.filter(
      (p) => p.name.toLowerCase().includes(q) || localizePokemonName(p.name, 'pt').toLowerCase().includes(q)
    ).slice(0, 8);
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <div className="glass-control flex items-center gap-3 p-3">
            <PokemonIcon pokemonId={pokemon.id} name={pokemon.name} primaryType={pokemon.types[0]} size={48} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                {localizePokemonName(pokemon.name, locale)}
              </div>
              <div className="mt-0.5">
                <TypeInlineList types={pokemon.types} iconSize={14} locale={locale} />
              </div>
            </div>
          </div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t.tools.pvpPokemonLabel}
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={localizePokemonName(pokemon.name, locale)}
              className="glass-control mt-1.5 w-full px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </label>
          {matches.length > 0 && (
            <div className="glass-bar glass-menu rounded-[16px] p-1.5 divide-y divide-slate-900/[0.05] dark:divide-white/[0.06]">
              {matches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPokemonId(p.id);
                    setSearch('');
                  }}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-sky-500/10"
                >
                  <PokemonIcon pokemonId={p.id} name={p.name} primaryType={p.types[0]} size={24} showBadges={false} />
                  <span>{localizePokemonName(p.name, locale)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { label: t.atkIv, draft: atkDraft, resolved: atkIV, set: setAtkDraft },
                { label: t.defIv, draft: defDraft, resolved: defIV, set: setDefDraft },
                { label: t.staIv, draft: staDraft, resolved: staIV, set: setStaDraft },
              ] as const
            ).map((field) => (
              <label key={field.label} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {field.label}
                <input
                  type="number"
                  min={ivFloor}
                  max={15}
                  value={field.draft}
                  onChange={(e) => field.set(e.target.value)}
                  onBlur={() => field.set(String(field.resolved))}
                  className="glass-control mt-1 w-full px-3 py-2 font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{t.tools.pvpLeagueLabel}</span>
            <SegmentedControl
              ariaLabel={t.tools.pvpLeagueLabel}
              value={league}
              onChange={setLeague}
              options={[
                { value: 'great', label: t.tools.pvpLeagueGreat },
                { value: 'ultra', label: t.tools.pvpLeagueUltra },
                { value: 'master', label: t.tools.pvpLeagueMaster },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{t.tools.pvpFloorLabel}</span>
            <SegmentedControl
              ariaLabel={t.tools.pvpFloorLabel}
              value={String(ivFloor)}
              onChange={handleFloorChange}
              options={[
                { value: '0', label: t.tools.pvpFloorWild },
                { value: '5', label: t.tools.pvpFloorTrade },
                { value: '10', label: t.tools.pvpFloorRaid },
                { value: '12', label: t.tools.pvpFloorLucky },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[18px] border border-sky-500/30 bg-sky-500/[0.08] p-4">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t.tools.tabPvp}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
            #{result.rank}
            <span className="text-xs font-semibold text-slate-500"> / {result.totalSpreads}</span>
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
            {result.percentOfMax.toFixed(2)}% Stat Product
          </div>
        </div>

        <div className="rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.09] bg-white/50 dark:bg-white/[0.03] p-4">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t.tools.pvpYourSpread}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {t.cp} {result.spread.cp.toLocaleString(t.numberLocale)}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {t.lvShort}. {result.spread.level} · {result.spread.atkIV}/{result.spread.defIV}/{result.spread.staIV}
          </div>
        </div>

        <div className="rounded-[18px] border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Rank #1</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {result.bestSpread.atkIV}/{result.bestSpread.defIV}/{result.bestSpread.staIV}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {t.lvShort}. {result.bestSpread.level} · {t.cp} {result.bestSpread.cp.toLocaleString(t.numberLocale)}
          </div>
        </div>
      </div>

      <div className="rounded-[18px] border border-slate-900/[0.08] dark:border-white/[0.09] bg-white/55 dark:bg-white/[0.03] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tools.pvpTopTitle}</h3>
          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {localizePokemonName(pokemon.name, locale)}
          </span>
        </div>

        <div
          className="overflow-x-auto rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          tabIndex={0}
          role="region"
          aria-label={t.tools.pvpTopTitle}
        >
          <table className="w-full min-w-[680px] text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-900/[0.08] dark:border-white/[0.09] font-sans text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-2 text-left">{t.tools.pvpColRank}</th>
                <th className="py-2 px-2">{t.tools.pvpColLevel}</th>
                <th className="py-2 px-2">{t.tools.pvpColCp}</th>
                <th className="py-2 px-2">{t.tools.pvpColAtkIv}</th>
                <th className="py-2 px-2">{t.tools.pvpColDefIv}</th>
                <th className="py-2 px-2">{t.tools.pvpColStaIv}</th>
                <th className="py-2 px-2">{t.tools.pvpColPerfect}</th>
                <th className="py-2 px-2">{t.tools.pvpColPvpAtk}</th>
                <th className="py-2 px-2">{t.tools.pvpColPvpDef}</th>
                <th className="py-2 px-2">{t.tools.pvpColHp}</th>
                <th className="py-2 pl-2">{t.tools.pvpColStatProd}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.06]">
              {result.topSpreads.map((row) => {
                const isSelected = row.atkIV === atkIV && row.defIV === defIV && row.staIV === staIV;
                return (
                  <tr
                    key={`${row.atkIV}-${row.defIV}-${row.staIV}`}
                    onClick={() => {
                      setAtkDraft(String(row.atkIV));
                      setDefDraft(String(row.defIV));
                      setStaDraft(String(row.staIV));
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-500/12 dark:bg-sky-400/15 font-bold text-slate-900 dark:text-white'
                        : 'hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <td className="py-2 pr-2 text-left font-bold text-sky-700 dark:text-sky-400">#{row.rank}</td>
                    <td className="py-2 px-2">{row.level}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-white">
                      {row.cp.toLocaleString(t.numberLocale)}
                    </td>
                    <td className="py-2 px-2">{row.atkIV}</td>
                    <td className="py-2 px-2">{row.defIV}</td>
                    <td className="py-2 px-2">{row.staIV}</td>
                    <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{row.ivPercent.toFixed(1)}%</td>
                    <td className="py-2 px-2">{row.atk.toFixed(1)}</td>
                    <td className="py-2 px-2">{row.def.toFixed(1)}</td>
                    <td className="py-2 px-2">{row.sta}</td>
                    <td className="py-2 pl-2 font-bold text-emerald-700 dark:text-emerald-400">
                      {row.percentOfMax.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
