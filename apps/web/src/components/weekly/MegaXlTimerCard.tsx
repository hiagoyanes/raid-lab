import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { MegaHelixIcon, PokemonIcon, TypeInlineList } from '@raid-lab/ui';
import type { HomeBoss } from './homeShowcaseData';

const motion = '(prefers-reduced-motion: reduce)';
function subscribe(update: () => void) {
  const query = window.matchMedia(motion);
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}
const tickMs = 100;
const duration = 8000 / tickMs;

export function MegaXlTimerCard({
  locale,
  megas,
  paused,
  onPause,
}: {
  locale: Locale;
  megas: HomeBoss['megas'];
  paused: boolean | undefined;
  onPause: (value: boolean) => void;
}) {
  const t = TRANSLATIONS[locale].weekly.hub;
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(motion).matches,
    () => true
  );
  const [tick, setTick] = useState(0);
  const index = Math.floor(tick / duration);
  const mega = megas[index];
  const stopped = paused ?? reduced;
  const multiple = megas.length > 1;
  useEffect(() => {
    if (stopped || !multiple) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setTick((n) => (n + 1) % (duration * megas.length));
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [stopped, multiple, megas.length]);
  const remaining = duration - (tick % duration);
  return (
    <section className="glass-panel flex flex-col gap-3 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide uppercase text-[#AE1555] dark:text-pink-300">
          <MegaHelixIcon size={18} />
          {t.mega}
        </h2>
        {multiple && (
          <div className="flex">
            {megas.map((m, i) => (
              <button
                key={m.id}
                type="button"
                aria-label={t.focus(m.name)}
                aria-pressed={i === index}
                onClick={() => {
                  setTick(i * duration);
                  onPause(true);
                }}
                className="grid size-8 place-items-center rounded-lg hover:bg-pink-500/10"
              >
                <span
                  className={
                    i === index
                      ? 'w-5 h-2 rounded-full bg-pink-700 dark:bg-pink-400'
                      : 'size-2 rounded-full bg-slate-500 dark:bg-slate-400'
                  }
                />
              </button>
            ))}
          </div>
        )}
      </div>
      <a
        href={`/${locale}/dex/${mega.id}/`}
        onFocus={() => onPause(true)}
        onMouseEnter={() => onPause(true)}
        className="group flex items-center gap-3 rounded-lg"
      >
        <div aria-hidden="true">
          <PokemonIcon pokemonId={mega.id} name={mega.name} size={68} showBadges={false} primaryType={mega.types[0]} />
        </div>
        <div className="min-w-0">
          <h3 className="text-lg sm:text-xl font-extrabold tracking-tight group-hover:underline">{mega.name}</h3>
          <TypeInlineList types={mega.types} locale={locale} iconSize={16} className="flex-wrap mt-1" />
        </div>
      </a>
      <div className="flex-1 space-y-1">
        <div className="grid text-sm font-bold text-[#AE1555] dark:text-pink-300">
          {megas.map((m, i) => (
            <p key={m.id} className={i === index ? 'col-start-1 row-start-1' : 'col-start-1 row-start-1 invisible'}>
              {t.benefit(m.benefits)}
            </p>
          ))}
        </div>
        <p className="text-sm text-[#435E61] dark:text-[#96B1B4]">{t.tip}</p>
      </div>
      {multiple && (
        <div>
          <div aria-hidden="true" className="h-1 rounded-full overflow-hidden bg-pink-500/15">
            <div
              className="origin-left h-full bg-pink-700 dark:bg-pink-400 motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear"
              style={{ transform: `scaleX(${remaining / duration})` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-mono text-xs tabular-nums text-[#435E61] dark:text-[#96B1B4]">
              {stopped ? t.paused : t.timer(Math.ceil((remaining * tickMs) / 1000))}
            </span>
            <button
              type="button"
              className="flex items-center gap-1.5 min-h-10 text-sm font-bold text-[#096757] dark:text-teal-300 hover:underline"
              onClick={() => onPause(!stopped)}
            >
              {stopped ? <Play size={15} /> : <Pause size={15} />}
              {stopped ? t.resume : t.pause}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
