import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useState, useId, type ReactNode } from 'react';
import { TRANSLATIONS, type Locale } from '@raid-lab/i18n';
import { GlassSelect, PokemonIcon } from '@raid-lab/ui';
import type { StudioBossOption } from './studioBosses';

interface Props {
  locale: Locale;
  bosses: StudioBossOption[];
  selected: string;
  onSelect: (value: string) => void;
  modes: ReactNode;
  controls: ReactNode;
  actions: ReactNode;
  preview: ReactNode;
}

export function HomeCardStudio({ locale, bosses, selected, onSelect, modes, controls, actions, preview }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { hub, studio } = TRANSLATIONS[locale].weekly;
  return (
    <section className="glass-panel grid items-center gap-6 p-4 sm:p-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]">
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-extrabold tracking-wider uppercase text-[#096757] dark:text-teal-300">
            {hub.studio}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{hub.share}</h2>
          <p className="text-sm text-[#435E61] dark:text-[#96B1B4]">{hub.subtitle}</p>
        </div>
        {modes}
        <div className="grid gap-3 sm:grid-cols-2 items-end">
          <div className="space-y-2 min-w-0">
            <p className="text-sm font-bold">{studio.chooseBossAria}</p>
            <GlassSelect
              ariaLabel={studio.chooseBossAria}
              value={selected}
              onChange={onSelect}
              options={bosses.map((b) => ({
                value: `${b.kind}:${b.id}`,
                label: b.name,
                icon: (
                  <div aria-hidden="true">
                    <PokemonIcon pokemonId={b.id} name={b.name} size={32} showBadges={false} />
                  </div>
                ),
              }))}
            />
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
            className="group glass-control flex min-h-[58px] items-center gap-2 px-4 text-sm font-bold cursor-pointer"
          >
            <SlidersHorizontal size={16} />
            {hub.edit}
            <ChevronDown size={16} className="ml-auto group-aria-expanded:rotate-180" />
          </button>
          <div hidden={!open} id={panelId} className="col-span-full min-w-0 [&_button]:min-h-9 [&_input]:min-h-10">
            {controls}
          </div>
        </div>
        <div className="border-t border-[#CFE0DD] dark:border-[#23383D] pt-5 max-sm:[&_button]:w-full max-sm:[&_button]:justify-center [&_button]:min-h-11 [&_button]:text-sm">
          {actions}
        </div>
      </div>
      <div className="go-tray p-5 lg:sticky lg:top-24 lg:self-start">
        <div className="mx-auto max-w-[210px]">{preview}</div>
        <p className="mt-3 text-center font-mono text-xs tabular-nums text-[#435E61] dark:text-[#96B1B4]">
          PNG · 1080 × 1920
        </p>
      </div>
    </section>
  );
}
