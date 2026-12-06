// Interactive WhatsApp / Campfire / Stories Tactical Card & Search String Studio for the Home Hub.
import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, MessageSquareShare, SlidersHorizontal } from 'lucide-react';
import {
  buildLobbySearchString,
  getBossMovesets,
  getDefensiveWeaknesses,
  POKEMON_MAP,
  rankTopCounters,
  recommendMegaForCandyXl,
  type BattleConfig,
  type PassVerdict,
  type RaidTier,
} from '@raid-lab/engine';
import { localizeMoveName, localizePokemonName, TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { downloadTacticalCardPng } from './tacticalCardCanvas';

export interface StudioBossOption {
  id: string;
  name: string;
  tierCode: RaidTier;
  isShadow: boolean;
  passVerdict: PassVerdict;
}

interface WeeklyCardStudioProps {
  locale: Locale;
  bosses: StudioBossOption[];
}

export const WeeklyCardStudio: React.FC<WeeklyCardStudioProps> = ({ locale, bosses }) => {
  const t = TRANSLATIONS[locale];
  const s = t.weekly.studio;

  const [selectedBossId, setSelectedBossId] = useState<string>(bosses[0]?.id ?? 'mewtwo');
  const [counterCount, setCounterCount] = useState<6 | 8 | 10>(6);
  const [attackerLevel, setAttackerLevel] = useState<40 | 50>(40);
  const [partyPower, setPartyPower] = useState<1 | 2 | 3 | 4>(1);
  const [includeShadow, setIncludeShadow] = useState(true);
  const [includeMega, setIncludeMega] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);

  const [eventTitle, setEventTitle] = useState<string>(s.defaultEventTitle);
  const [customRule, setCustomRule] = useState('');
  const [customMega, setCustomMega] = useState('');
  const [communityFooter, setCommunityFooter] = useState<string>(s.defaultFooter);

  const [copiedString, setCopiedString] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  const activeOption = bosses.find((b) => b.id === selectedBossId) ?? bosses[0];
  const bossPokemon = POKEMON_MAP[activeOption?.id ?? 'mewtwo'] ?? POKEMON_MAP.mewtwo;
  const bossDisplayName = activeOption?.name ?? localizePokemonName(bossPokemon.name, locale);

  const computed = useMemo(() => {
    const moveset = getBossMovesets(bossPokemon)[0];
    const cfg: BattleConfig = {
      attackerId: 'mewtwo',
      defenderId: bossPokemon.id,
      atkLevel: attackerLevel,
      atkIV: 15,
      defIV: 15,
      staIV: 15,
      atkFastId: 'PSYCHO_CUT',
      atkChargedId: 'PSYSTRIKE',
      atkShadow: false,
      defType1: bossPokemon.types[0],
      defType2: bossPokemon.types[1] ?? '',
      defFastId: moveset?.fast.id ?? 'TACKLE',
      defChargedId: moveset?.charged.id ?? 'STRUGGLE',
      bossShadow: activeOption?.isShadow ?? false,
      raidTier: activeOption?.tierCode ?? '5',
      customHp: 15000,
      weather: 'none',
      friendship: 1.1,
      megaAllyBoost: 1,
      partyPower,
      adventureEffect: 'none',
      dodgeBoss: 1,
    };

    const counters = rankTopCounters(
      cfg,
      { includeMega, oneMega: false, includeElite: true, includeShadow, includeUnreleased: false },
      'edps',
      attackerLevel,
      counterCount
    );

    const searchString = buildLobbySearchString(
      counters.map((c) => c.pokemon.id),
      { locale }
    );

    const weaknesses = getDefensiveWeaknesses(bossPokemon.types);
    const doubleWeak = weaknesses.doubleWeakTypes.map((tp) => TYPE_NAMES[locale][tp]);
    const singleWeak = weaknesses.weakTypes.map((tp) => TYPE_NAMES[locale][tp]);

    const megaRec = recommendMegaForCandyXl([bossPokemon], 1)[0];
    const autoMega = megaRec ? localizePokemonName(megaRec.mega.name, locale) : '—';

    const autoRule = activeOption?.isShadow
      ? s.ruleShadow
      : activeOption?.tierCode === '7'
        ? s.ruleSuperMega
        : doubleWeak.length > 0
          ? s.ruleDoubleWeak(doubleWeak.join(' / '))
          : s.ruleSingleWeak(singleWeak.slice(0, 3).join(', '));

    return { counters, searchString, doubleWeak, singleWeak, autoMega, autoRule };
  }, [bossPokemon, activeOption, attackerLevel, partyPower, includeMega, includeShadow, counterCount, locale, s]);

  const effectiveMega = customMega.trim() || computed.autoMega;
  const effectiveRule = customRule.trim() || computed.autoRule;
  const weaknessLine = [
    computed.doubleWeak.length > 0 ? `2.56× ${computed.doubleWeak.join(', ')}` : '',
    computed.singleWeak.length > 0 ? `1.6× ${computed.singleWeak.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  const handleCopySearch = () => {
    navigator.clipboard?.writeText(computed.searchString);
    setCopiedString(true);
    window.setTimeout(() => setCopiedString(false), 1800);
  };

  const handleCopyWhatsApp = () => {
    const lines = [
      `*${eventTitle}*`,
      `Boss: *${bossDisplayName}* (${t.weekly.passVerdicts[activeOption?.passVerdict ?? 'free_daily']})`,
      weaknessLine ? `${s.waWeaknesses}: ${weaknessLine}` : '',
      '',
      `*Top ${counterCount} Counters (Lv ${attackerLevel}${partyPower > 1 ? ` · Party Power ${partyPower}×` : ''}):*`,
      ...computed.counters.map(
        (c, i) =>
          `${i + 1}. ${localizePokemonName(c.pokemon.name, locale)} (${localizeMoveName(c.fastMove.id, c.fastMove.name, locale)} + ${localizeMoveName(c.chargedMove.id, c.chargedMove.name, locale)}) — ${c.edps.toFixed(1)} eDPS`
      ),
      '',
      `*${s.waMega}:* ${effectiveMega}`,
      `*${s.waTip}:* ${effectiveRule}`,
      '',
      `*${s.waSearch}:*`,
      computed.searchString,
      '',
      `${communityFooter} · https://raid-lab.pages.dev/${locale}/`,
    ].filter((l) => l !== '');

    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedWa(true);
    window.setTimeout(() => setCopiedWa(false), 1800);
  };

  const handleDownloadPng = () => {
    downloadTacticalCardPng({
      eventTitle,
      bossName: bossDisplayName,
      tierLabel: `Tier ${activeOption?.tierCode ?? '5'}${activeOption?.isShadow ? ' Shadow' : ''}`,
      passVerdictLabel: t.weekly.passVerdicts[activeOption?.passVerdict ?? 'free_daily'],
      weaknessLine,
      megaXlText: effectiveMega,
      tacticalRule: effectiveRule,
      searchString: computed.searchString,
      communityFooter,
      settingsSummary: `Lv ${attackerLevel} · ${partyPower > 1 ? `Party Power ${partyPower}×` : 'Solo / Neutral'} · Best Friends`,
      counters: computed.counters.map((c, idx) => ({
        rank: idx + 1,
        name: localizePokemonName(c.pokemon.name, locale),
        fastMove: localizeMoveName(c.fastMove.id, c.fastMove.name, locale),
        chargedMove: localizeMoveName(c.chargedMove.id, c.chargedMove.name, locale),
        edps: `${c.edps.toFixed(1)} eDPS`,
        ttw: c.canSolo ? `${c.totalTimeWithRelobby.toFixed(0)}s Solo` : `${c.recommended}+ tr.`,
        isShadow: c.isShadow,
        isMega: c.pokemon.id.includes('_mega') || c.pokemon.id.includes('_primal'),
      })),
      locale,
    });
  };

  if (bosses.length === 0) return null;

  return (
    <div className="go-tray p-4 sm:p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm md:text-base font-extrabold text-[#1A3538] dark:text-[#E8F3F4]">
            {s.heading(bossDisplayName)}
          </h3>
          <p className="text-xs md:text-sm text-[#435E61] dark:text-[#96B1B4]">{s.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditorOpen((prev) => !prev)}
          aria-expanded={editorOpen}
          className="glass-control inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
        >
          <SlidersHorizontal size={14} />
          <span>{s.customizeBtn}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={s.chooseBossAria}>
        {bosses.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setSelectedBossId(b.id);
              setCustomRule('');
              setCustomMega('');
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              b.id === activeOption?.id
                ? 'go-cta'
                : 'border border-[#CFE0DD] dark:border-[#23383D] bg-white dark:bg-[#111C1F] text-[#1A3538] dark:text-[#E8F3F4] hover:border-[#0E7C6B]/50'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {editorOpen && (
        <div className="rounded-[14px] border border-[#CFE0DD] dark:border-[#23383D] bg-white dark:bg-[#111C1F] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#435E61] dark:text-[#96B1B4]">{s.countLabel}</span>
            {([6, 8, 10] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCounterCount(n)}
                className={`rounded-full px-2.5 py-1 font-mono font-bold ${
                  counterCount === n ? 'bg-[#0E7C6B] text-white' : 'go-tray text-[#1A3538] dark:text-[#E8F3F4]'
                }`}
              >
                Top {n}
              </button>
            ))}
            <span className="ml-2 font-bold text-[#435E61] dark:text-[#96B1B4]">{s.levelLabel}</span>
            {([40, 50] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setAttackerLevel(lv)}
                className={`rounded-full px-2.5 py-1 font-mono font-bold ${
                  attackerLevel === lv ? 'bg-[#0E7C6B] text-white' : 'go-tray text-[#1A3538] dark:text-[#E8F3F4]'
                }`}
              >
                Lv {lv}
              </button>
            ))}
            <span className="ml-2 font-bold text-[#435E61] dark:text-[#96B1B4]">Party Power:</span>
            {([1, 2, 3, 4] as const).map((pp) => (
              <button
                key={pp}
                type="button"
                onClick={() => setPartyPower(pp)}
                className={`rounded-full px-2.5 py-1 font-mono font-bold ${
                  partyPower === pp ? 'bg-[#0E7C6B] text-white' : 'go-tray text-[#1A3538] dark:text-[#E8F3F4]'
                }`}
              >
                {pp === 1 ? 'Off' : `${pp}p`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIncludeShadow((v) => !v)}
              className={`ml-2 rounded-full px-2.5 py-1 font-bold ${
                includeShadow ? 'bg-purple-700 text-white' : 'go-tray text-[#435E61] dark:text-[#96B1B4]'
              }`}
            >
              {s.shadowsToggle}
            </button>
            <button
              type="button"
              onClick={() => setIncludeMega((v) => !v)}
              className={`rounded-full px-2.5 py-1 font-bold ${
                includeMega ? 'go-mega-pill' : 'go-tray text-[#435E61] dark:text-[#96B1B4]'
              }`}
            >
              Megas
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-[#435E61] dark:text-[#96B1B4]">
              <span>{s.eventTitleLabel}</span>
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                className="glass-control w-full px-3 py-1.5 text-xs text-[#1A3538] dark:text-[#E8F3F4]"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#435E61] dark:text-[#96B1B4]">
              <span>{s.footerLabel}</span>
              <input
                type="text"
                value={communityFooter}
                onChange={(e) => setCommunityFooter(e.target.value)}
                className="glass-control w-full px-3 py-1.5 text-xs text-[#1A3538] dark:text-[#E8F3F4]"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#435E61] dark:text-[#96B1B4]">
              <span>{s.megaLabel}</span>
              <input
                type="text"
                value={customMega}
                placeholder={computed.autoMega}
                onChange={(e) => setCustomMega(e.target.value)}
                className="glass-control w-full px-3 py-1.5 text-xs text-[#1A3538] dark:text-[#E8F3F4]"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#435E61] dark:text-[#96B1B4]">
              <span>{s.ruleLabel}</span>
              <input
                type="text"
                value={customRule}
                placeholder={computed.autoRule}
                onChange={(e) => setCustomRule(e.target.value)}
                className="glass-control w-full px-3 py-1.5 text-xs text-[#1A3538] dark:text-[#E8F3F4]"
              />
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-[14px] border border-[#CFE0DD] dark:border-[#23383D] bg-white dark:bg-[#111C1F] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]">
            {s.searchForBoss(counterCount, bossDisplayName)}
          </div>
          <code className="block truncate font-mono text-xs md:text-sm font-semibold text-[#0A5C50] dark:text-[#2DD4BF]">
            {computed.searchString}
          </code>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySearch}
            className="go-cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold"
          >
            {copiedString ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedString ? t.weekly.copiedStringBtn : t.weekly.copyStringBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
          >
            {copiedWa ? <Check size={14} className="text-emerald-600" /> : <MessageSquareShare size={14} />}
            <span>{copiedWa ? s.waCopied : s.waBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
          >
            <Download size={14} />
            <span>{s.pngBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
