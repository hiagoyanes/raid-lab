import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Ticket } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { MegaHelixIcon, PokemonIcon, TypeInlineList } from '@raid-lab/ui';
import { MegaXlTimerCard } from './MegaXlTimerCard';
import type { HomeBoss } from './homeShowcaseData';

function Tier({ boss }: { boss: HomeBoss }) {
  const mega = boss.tierCode === '4' || boss.tierCode === '7';
  const color = mega
    ? 'text-[#AE1555] dark:text-pink-300'
    : boss.isShadow
      ? 'text-violet-800 dark:text-violet-300'
      : 'text-[#096757] dark:text-teal-300';
  return (
    <span className={`flex items-center gap-1.5 text-xs uppercase tracking-wide font-extrabold ${color}`}>
      {mega && <MegaHelixIcon size={17} />}
      {boss.tier}
    </span>
  );
}

export function ActiveRaidsShowcase({ locale, bosses }: { locale: Locale; bosses: HomeBoss[] }) {
  const weekly = TRANSLATIONS[locale].weekly;
  const t = weekly.hub;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState<boolean>();
  const boss = bosses[active];
  const others = bosses.map((item, index) => ({ item, index })).filter(({ index }) => index !== active);
  const link =
    'inline-flex gap-1.5 items-center min-h-11 text-sm font-bold text-[#096757] dark:text-teal-300 hover:underline';
  return (
    <div className="space-y-5">
      <div className={boss.megas.length ? 'grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(360px,1fr)]' : ''}>
        <section className="relative overflow-hidden rounded-2xl border border-[#C3DED8] dark:border-[#25474B] bg-[#E3F3EE] dark:bg-[#12292C] p-5 sm:p-9 grid items-center grid-cols-[1fr_32%] gap-x-2 gap-y-5">
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="absolute w-[52%] -right-[10%] -bottom-[25%] opacity-[0.07] text-teal-700 dark:text-teal-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
          >
            <circle cx="50" cy="50" r="45" />
            <circle cx="50" cy="50" r="14" />
            <path d="M5 50H36M64 50H95" />
          </svg>
          <div className="relative min-w-0 self-end space-y-3">
            <Tier boss={boss} />
            <h2
              aria-live="polite"
              className="font-extrabold tracking-tight text-2xl sm:text-4xl xl:text-[2.65rem] [overflow-wrap:anywhere]"
            >
              {boss.name}
            </h2>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              <TypeInlineList types={boss.types} locale={locale} className="flex-wrap" />
              <span className="inline-flex items-center gap-1.5 text-sm text-[#365658] dark:text-[#B6D2D4]">
                <Ticket size={17} />
                {weekly.passVerdicts[boss.passVerdict]}
              </span>
            </div>
          </div>
          <div aria-hidden="true" className="relative flex justify-center sm:row-span-2">
            <PokemonIcon
              pokemonId={boss.id}
              name={boss.name}
              primaryType={boss.types[0]}
              showBadges={false}
              size={240}
              className="max-w-[120%] h-auto! aspect-square"
            />
          </div>
          <a
            className="go-cta relative col-span-2 sm:col-span-1 sm:self-start justify-self-start inline-flex items-center gap-3 rounded-xl px-5 py-3 font-bold"
            href={boss.href}
          >
            {t.simulate} {boss.shortName}
            <ArrowRight size={18} />
          </a>
        </section>
        {boss.megas.length > 0 && (
          <MegaXlTimerCard key={active} locale={locale} megas={boss.megas} paused={paused} onPause={setPaused} />
        )}
      </div>
      <section>
        <div className="flex items-center justify-between gap-2 mb-2">
          {others.length > 0 && <h2 className="font-extrabold text-lg">{t.rotation}</h2>}
          {others.length > 0 && (
            <div className="flex gap-2">
              {[-1, 1].map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-label={step < 0 ? t.prev : t.next}
                  onClick={() => setActive((active + step + bosses.length) % bosses.length)}
                  className="glass-control grid size-11 place-items-center rounded-full! hover:text-teal-700 dark:hover:text-teal-300"
                >
                  {step < 0 ? <ChevronLeft size={19} /> : <ChevronRight size={19} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          {others.map(({ item, index }, slot) => (
            <div
              key={slot}
              className="glass-panel relative grid grid-cols-[auto_1fr] min-[420px]:flex items-center gap-x-3 px-4 py-3 hover:border-teal-600!"
            >
              <span
                aria-hidden="true"
                className="hidden xl:inline font-mono tabular-nums text-xs text-[#435E61] dark:text-[#96B1B4]"
              >
                {String(slot + 1).padStart(2, '0')} / {String(others.length).padStart(2, '0')}
              </span>
              <div aria-hidden="true">
                <PokemonIcon
                  pokemonId={item.id}
                  name={item.name}
                  primaryType={item.types[0]}
                  size={54}
                  showBadges={false}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <Tier boss={item} />
                <button
                  className="block font-extrabold text-left after:absolute after:z-10 after:inset-0 after:rounded-2xl hover:underline [overflow-wrap:anywhere]"
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={t.focus(item.name)}
                >
                  {item.name}
                </button>
                <TypeInlineList types={item.types} locale={locale} iconSize={15} className="flex-wrap" />
              </div>
              <a className={`${link} relative z-20 ml-auto col-span-full`} href={item.href}>
                {t.simulate}
                <span className="sr-only">{item.name}</span>
                <ArrowRight size={16} />
              </a>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-1">
          <a className={link} href={`/${locale}/events/`}>
            {t.schedule}
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
    </div>
  );
}
