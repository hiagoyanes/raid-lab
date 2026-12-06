// Interactive WhatsApp / Campfire / Stories Tactical Card PNG & Search String Studio (Raids + Active Dynamax).
import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, MapPin, MessageSquareShare, SlidersHorizontal } from 'lucide-react';
import { POKEMON_MAP } from '@raid-lab/engine';
import { localizePokemonName, TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { PokemonIcon } from '@raid-lab/ui';
import { CardPreviewFrame } from './CardPreviewFrame';
import { CommunityLogoField } from './CommunityLogoField';
import { computeStudioCardData, type StudioBossOption } from './studioBosses';
import { downloadTacticalCardPng, renderTacticalCardDataUrl, type TacticalCardPayload } from './tacticalCardCanvas';

export type { StudioBossOption };

interface WeeklyCardStudioProps {
  locale: Locale;
  bosses: StudioBossOption[];
  layout?: 'compact' | 'studio';
}

export const WeeklyCardStudio: React.FC<WeeklyCardStudioProps> = ({ locale, bosses, layout = 'compact' }) => {
  const t = TRANSLATIONS[locale];
  const s = t.weekly.studio;
  const isStudio = layout === 'studio';

  const raidBosses = useMemo(() => bosses.filter((b) => b.kind === 'raid'), [bosses]);
  const maxBosses = useMemo(() => bosses.filter((b) => b.kind !== 'raid'), [bosses]);

  const [mode, setMode] = useState<'raid' | 'max'>(raidBosses.length > 0 ? 'raid' : 'max');
  const visibleBosses = mode === 'raid' ? raidBosses : maxBosses;
  const [selectedKey, setSelectedKey] = useState<string>(
    bosses[0] ? `${bosses[0].kind}:${bosses[0].id}` : 'raid:mewtwo'
  );
  const [counterCount, setCounterCount] = useState<6 | 8>(6);
  const [attackerLevel, setAttackerLevel] = useState<40 | 50>(40);
  const [partyPower, setPartyPower] = useState<1 | 2 | 3 | 4>(1);
  const [includeShadow, setIncludeShadow] = useState(true);
  const [includeMega, setIncludeMega] = useState(true);
  const [editorOpen, setEditorOpen] = useState(isStudio);

  const [eventTitle, setEventTitle] = useState<string>(s.defaultEventTitle);
  const [meetingAddress, setMeetingAddress] = useState('');
  const [customRule, setCustomRule] = useState('');
  const [customMega, setCustomMega] = useState('');
  const [communityFooter, setCommunityFooter] = useState<string>(s.defaultFooter);
  const [communityLogoDataUrl, setCommunityLogoDataUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const [copiedString, setCopiedString] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const activeOption = visibleBosses.find((b) => `${b.kind}:${b.id}` === selectedKey) ?? visibleBosses[0] ?? bosses[0];
  const bossPokemon = POKEMON_MAP[activeOption?.id ?? 'mewtwo'] ?? POKEMON_MAP.mewtwo;
  const bossDisplayName = activeOption?.name ?? localizePokemonName(bossPokemon.name, locale);
  const isMaxBoss = activeOption?.kind === 'dynamax' || activeOption?.kind === 'gigantamax';

  const computed = useMemo(
    () =>
      computeStudioCardData({
        bossPokemon,
        activeOption: activeOption ?? {
          id: bossPokemon.id,
          name: bossDisplayName,
          kind: 'raid',
          tierCode: '5',
          isShadow: false,
          passVerdict: 'free_daily',
        },
        attackerLevel,
        partyPower,
        includeMega,
        includeShadow,
        counterCount,
        locale,
      }),
    [
      bossPokemon,
      activeOption,
      bossDisplayName,
      attackerLevel,
      partyPower,
      includeMega,
      includeShadow,
      counterCount,
      locale,
    ]
  );

  const effectiveMega = customMega.trim() || computed.autoMega;
  const effectiveRule = customRule.trim() || computed.autoRule;

  const cardPayload: TacticalCardPayload = useMemo(() => {
    const fmt = (v: number) => v.toLocaleString(t.numberLocale);
    return {
      eventTitle,
      bossId: bossPokemon.id,
      bossDex: bossPokemon.dex,
      bossName: bossDisplayName,
      bossTypes: bossPokemon.types,
      bossKind: activeOption?.kind ?? 'raid',
      tierLabel: isMaxBoss
        ? activeOption?.kind === 'gigantamax'
          ? 'Gigantamax'
          : 'Dynamax'
        : `Tier ${activeOption?.tierCode ?? '5'}${activeOption?.isShadow ? ' Shadow' : ''}`,
      catchCp20Text: `${t.lvShort}. 20: ${fmt(computed.catchCp20Min)} – ${fmt(computed.catchCp20Max)}`,
      catchCp25Text: isMaxBoss
        ? null
        : `${t.lvShort}. 25: ${fmt(computed.catchCp25Min)} – ${fmt(computed.catchCp25Max)}`,
      doubleWeakTypes: computed.doubleWeakTypes,
      weakTypes: computed.weakTypes,
      megaXlText: effectiveMega,
      megaXlId: computed.autoMegaId,
      megaXlDex: computed.autoMegaDex,
      tacticalRule: effectiveRule,
      meetingAddress,
      communityFooter,
      communityLogoDataUrl,
      settingsSummary: isMaxBoss
        ? `${t.lvShort} ${attackerLevel} · Max Lv 3`
        : `${t.lvShort} ${attackerLevel}${partyPower > 1 ? ` · Party ${partyPower}×` : ''}`,
      counters: computed.counters,
      locale,
    };
  }, [
    eventTitle,
    bossPokemon,
    bossDisplayName,
    activeOption,
    isMaxBoss,
    computed,
    effectiveMega,
    effectiveRule,
    meetingAddress,
    communityFooter,
    communityLogoDataUrl,
    attackerLevel,
    partyPower,
    locale,
    t.lvShort,
    t.numberLocale,
  ]);

  useEffect(() => {
    if (!isStudio && !editorOpen) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setIsRendering(true);
      void renderTacticalCardDataUrl(cardPayload).then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setIsRendering(false);
        }
      });
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cardPayload, isStudio, editorOpen]);

  const handleModeSwitch = (nextMode: 'raid' | 'max') => {
    setMode(nextMode);
    const nextList = nextMode === 'raid' ? raidBosses : maxBosses;
    if (nextList[0]) {
      setSelectedKey(`${nextList[0].kind}:${nextList[0].id}`);
    }
    setCustomRule('');
    setCustomMega('');
    if (eventTitle === s.defaultEventTitle || eventTitle === s.defaultMaxTitle) {
      setEventTitle(nextMode === 'max' ? s.defaultMaxTitle : s.defaultEventTitle);
    }
  };

  const handleCopySearch = () => {
    navigator.clipboard?.writeText(computed.searchString);
    setCopiedString(true);
    window.setTimeout(() => setCopiedString(false), 1800);
  };

  const handleCopyWhatsApp = () => {
    const lines = [
      `*${eventTitle}*`,
      `Boss: *${bossDisplayName}*`,
      meetingAddress.trim() ? `📍 ${meetingAddress.trim()}` : '',
      computed.weaknessLine ? `${s.waWeaknesses}: ${computed.weaknessLine}` : '',
      '',
      `*Top ${counterCount} Counters (${t.lvShort} ${attackerLevel}):*`,
      ...computed.counters.map((c, i) => `${i + 1}. ${c.name} (${c.fastMove} + ${c.chargedMove}) — ${c.metricLabel}`),
      '',
      !isMaxBoss ? `*${s.waMega}:* ${effectiveMega}` : '',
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

  if (bosses.length === 0) return null;

  return (
    <div className={isStudio ? 'space-y-5' : 'go-tray p-4 sm:p-5 space-y-4'}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm md:text-base font-extrabold text-[#1A3538] dark:text-[#E8F3F4]">
            {s.heading(bossDisplayName)}
          </h3>
          <p className="text-xs md:text-sm text-[#435E61] dark:text-[#96B1B4]">{s.subtitle}</p>
        </div>
        {!isStudio && (
          <button
            type="button"
            onClick={() => setEditorOpen((prev) => !prev)}
            aria-expanded={editorOpen}
            className="glass-control inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
          >
            <SlidersHorizontal size={14} />
            <span>{s.customizeBtn}</span>
          </button>
        )}
      </div>

      {/* Category Switcher: Active Raids vs Active Dynamax/Gigantamax */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-[14px] bg-slate-900/[0.06] dark:bg-white/[0.07] p-1">
          <button
            type="button"
            aria-pressed={mode === 'raid'}
            onClick={() => handleModeSwitch('raid')}
            className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition-all ${
              mode === 'raid'
                ? 'bg-white text-[#0E7C6B] shadow-xs dark:bg-slate-800 dark:text-[#2DD4BF]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {s.modeRaids} ({raidBosses.length})
          </button>
          <button
            type="button"
            aria-pressed={mode === 'max'}
            onClick={() => handleModeSwitch('max')}
            className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition-all ${
              mode === 'max'
                ? 'bg-white text-pink-700 shadow-xs dark:bg-slate-800 dark:text-pink-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {s.modeMax} ({maxBosses.length})
          </button>
        </div>
      </div>

      {/* Boss Selector Pills with Pokémon Sprites */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={s.chooseBossAria}>
        {visibleBosses.map((b) => {
          const key = `${b.kind}:${b.id}`;
          const isActive = activeOption && `${activeOption.kind}:${activeOption.id}` === key;
          const pok = POKEMON_MAP[b.id];
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelectedKey(key);
                setCustomRule('');
                setCustomMega('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                isActive
                  ? b.kind !== 'raid'
                    ? 'go-mega-pill'
                    : 'go-cta'
                  : 'border border-[#CFE0DD] dark:border-[#23383D] bg-white dark:bg-[#111C1F] text-[#1A3538] dark:text-[#E8F3F4] hover:border-[#0E7C6B]/50'
              }`}
            >
              {pok && (
                <PokemonIcon pokemonId={pok.id} name={b.name} primaryType={pok.types[0]} size={20} showBadges={false} />
              )}
              <span>{b.name}</span>
            </button>
          );
        })}
      </div>

      {(isStudio || editorOpen) && (
        <div className={`grid grid-cols-1 gap-5 ${isStudio ? 'lg:grid-cols-[1fr_320px] lg:items-start' : ''}`}>
          {/* Controls Column */}
          <div className="rounded-[16px] border border-[#CFE0DD] dark:border-[#23383D] bg-white dark:bg-[#111C1F] p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#435E61] dark:text-[#96B1B4]">{s.countLabel}</span>
              {([6, 8] as const).map((n) => (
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
              <span className="ml-1 font-bold text-[#435E61] dark:text-[#96B1B4]">{s.levelLabel}</span>
              {([40, 50] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setAttackerLevel(lv)}
                  className={`rounded-full px-2.5 py-1 font-mono font-bold ${
                    attackerLevel === lv ? 'bg-[#0E7C6B] text-white' : 'go-tray text-[#1A3538] dark:text-[#E8F3F4]'
                  }`}
                >
                  {t.lvShort} {lv}
                </button>
              ))}
              {!isMaxBoss && (
                <>
                  <span className="ml-1 font-bold text-[#435E61] dark:text-[#96B1B4]">Party:</span>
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
                    className={`rounded-full px-2.5 py-1 font-bold ${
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
                </>
              )}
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
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} />
                  {s.meetingAddressLabel}
                </span>
                <input
                  type="text"
                  value={meetingAddress}
                  placeholder={s.meetingAddressPlaceholder}
                  onChange={(e) => setMeetingAddress(e.target.value)}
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

              {!isMaxBoss && (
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
              )}

              <label className="space-y-1 text-xs font-semibold text-[#435E61] dark:text-[#96B1B4] sm:col-span-2">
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

            <CommunityLogoField
              label={s.communityLogoLabel}
              uploadLabel={s.communityLogoUpload}
              removeLabel={s.communityLogoRemove}
              errorType={s.communityLogoErrorType}
              errorSize={s.communityLogoErrorSize}
              logoDataUrl={communityLogoDataUrl}
              error={logoError}
              onChangeLogo={setCommunityLogoDataUrl}
              onChangeError={setLogoError}
            />
          </div>

          {/* Live 9:16 Phone Preview */}
          <CardPreviewFrame
            title={s.previewTitle}
            loadingLabel={s.previewLoading}
            previewUrl={previewUrl}
            isRendering={isRendering}
          />
        </div>
      )}

      {/* Action Bar: Search String + Copy + WhatsApp + Download PNG */}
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
            onClick={() => void downloadTacticalCardPng(cardPayload)}
            className="go-cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold"
          >
            <Download size={14} />
            <span>{s.pngBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleCopySearch}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
          >
            {copiedString ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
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
        </div>
      </div>
    </div>
  );
};
