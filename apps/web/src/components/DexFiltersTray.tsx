// Collapsible "More filters" tray for Pokédex Generations and Types (with official GO TypeIcons).
import React from 'react';
import { ALL_TYPES, type PokemonGeneration } from '@raid-lab/engine';
import type { PokemonType } from '@raid-lab/engine/types';
import { TRANSLATIONS, TYPE_NAMES, type Locale } from '@raid-lab/i18n';
import { TypeIcon } from '@raid-lab/ui';

const GENERATIONS: ('all' | PokemonGeneration)[] = [
  'all',
  'gen1',
  'gen2',
  'gen3',
  'gen4',
  'gen5',
  'gen6',
  'gen7',
  'gen8',
  'gen9',
];

interface DexFiltersTrayProps {
  locale: Locale;
  selectedGen: 'all' | PokemonGeneration;
  selectedType: PokemonType | '';
  onSelectGen: (gen: 'all' | PokemonGeneration) => void;
  onSelectType: (type: PokemonType | '') => void;
}

export const DexFiltersTray: React.FC<DexFiltersTrayProps> = ({
  locale,
  selectedGen,
  selectedType,
  onSelectGen,
  onSelectType,
}) => {
  const t = TRANSLATIONS[locale];
  return (
    <div className="go-tray p-4 space-y-3.5">
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dex.filterByGen}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.dex.filterByGen}>
          {GENERATIONS.map((gen) => (
            <button
              key={gen}
              type="button"
              aria-pressed={selectedGen === gen}
              onClick={() => onSelectGen(selectedGen === gen && gen !== 'all' ? 'all' : gen)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                selectedGen === gen
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'glass-control text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
              }`}
            >
              {t.dex.generations[gen]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dex.filterByType}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.dex.filterByType}>
          <button
            type="button"
            aria-pressed={selectedType === ''}
            onClick={() => onSelectType('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              selectedType === ''
                ? 'bg-sky-700 text-white'
                : 'glass-control text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
            }`}
          >
            {t.all}
          </button>
          {ALL_TYPES.map((tp) => (
            <button
              key={tp}
              type="button"
              aria-pressed={selectedType === tp}
              onClick={() => onSelectType(selectedType === tp ? '' : tp)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                selectedType === tp
                  ? 'bg-sky-700 text-white'
                  : 'glass-control text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
              }`}
            >
              <TypeIcon type={tp} size={15} locale={locale} />
              <span>{TYPE_NAMES[locale][tp]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
