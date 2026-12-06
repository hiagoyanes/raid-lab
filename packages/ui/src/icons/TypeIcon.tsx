// Official Pokémon GO circular type emblems (/assets/go/types/*.webp): palette and pt-BR/en labels.
import React from 'react';
import type { PokemonType } from '@raid-lab/engine/types';
import { normalizeType } from '@raid-lab/engine';
import { TYPE_NAMES, type Locale } from '@raid-lab/i18n';

export const TYPE_META: Record<PokemonType, { color: string; bgTint: string; labelPt: string }> = {
  Normal: { color: '#9299A1', bgTint: 'rgba(146, 153, 161, 0.14)', labelPt: 'Normal' },
  Fire: { color: '#F08030', bgTint: 'rgba(240, 128, 48, 0.14)', labelPt: 'Fogo' },
  Water: { color: '#539DDF', bgTint: 'rgba(83, 157, 223, 0.14)', labelPt: 'Água' },
  Grass: { color: '#5FBD58', bgTint: 'rgba(95, 189, 88, 0.14)', labelPt: 'Planta' },
  Electric: { color: '#E5C531', bgTint: 'rgba(229, 197, 49, 0.16)', labelPt: 'Elétrico' },
  Ice: { color: '#64C2B3', bgTint: 'rgba(100, 194, 179, 0.14)', labelPt: 'Gelo' },
  Fighting: { color: '#D3425F', bgTint: 'rgba(211, 66, 95, 0.14)', labelPt: 'Lutador' },
  Poison: { color: '#B763CF', bgTint: 'rgba(183, 99, 207, 0.14)', labelPt: 'Venenoso' },
  Ground: { color: '#DA7C4D', bgTint: 'rgba(218, 124, 77, 0.14)', labelPt: 'Terrestre' },
  Flying: { color: '#8FA8DD', bgTint: 'rgba(143, 168, 221, 0.14)', labelPt: 'Voador' },
  Psychic: { color: '#F85888', bgTint: 'rgba(248, 88, 136, 0.14)', labelPt: 'Psíquico' },
  Bug: { color: '#92BC2C', bgTint: 'rgba(146, 188, 44, 0.15)', labelPt: 'Inseto' },
  Rock: { color: '#C9B57B', bgTint: 'rgba(201, 181, 123, 0.16)', labelPt: 'Pedra' },
  Ghost: { color: '#5F6DBC', bgTint: 'rgba(95, 109, 188, 0.14)', labelPt: 'Fantasma' },
  Dragon: { color: '#0C69C8', bgTint: 'rgba(12, 105, 200, 0.14)', labelPt: 'Dragão' },
  Dark: { color: '#595761', bgTint: 'rgba(89, 87, 97, 0.16)', labelPt: 'Sombrio' },
  Steel: { color: '#5695A3', bgTint: 'rgba(86, 149, 163, 0.16)', labelPt: 'Aço' },
  Fairy: { color: '#EE90E6', bgTint: 'rgba(238, 144, 230, 0.14)', labelPt: 'Fada' },
};

interface TypeIconProps {
  type: string;
  size?: number;
  locale?: Locale;
  className?: string;
}

export const TypeIcon: React.FC<TypeIconProps> = ({ type, size = 20, locale = 'pt', className = '' }) => {
  const normalized = normalizeType(type);
  const localizedName = TYPE_NAMES[locale][normalized];
  const src = `/assets/go/types/${normalized.toLowerCase()}.webp`;

  return (
    <img
      src={src}
      alt={localizedName}
      title={localizedName}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 rounded-full object-contain shadow-xs ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

interface TypeInlineListProps {
  types: string[];
  iconSize?: number;
  showText?: boolean;
  locale?: Locale;
  className?: string;
}

/**
 * Unboxed typographic Type display (zero-pill metadata discipline).
 * Shows crisp official Pokémon GO circular type emblem + clean text label.
 */
export const TypeInlineList: React.FC<TypeInlineListProps> = ({
  types,
  iconSize = 18,
  showText = true,
  locale = 'pt',
  className = '',
}) => {
  const validTypes = types.filter(Boolean);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {validTypes.map((t, index) => {
        const normalized = normalizeType(t);
        const localizedName = TYPE_NAMES[locale][normalized];
        return (
          <React.Fragment key={`${normalized}-${index}`}>
            {index > 0 && (
              <span className="text-slate-400 dark:text-slate-600 select-none" aria-hidden="true">
                ·
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
              <TypeIcon type={normalized} size={iconSize} locale={locale} />
              {showText && <span>{localizedName}</span>}
            </span>
          </React.Fragment>
        );
      })}
    </span>
  );
};
