// Pokémon icon with fallbacks: the local WebP first, then Pokémon Showdown, then a type-coloured placeholder.
import React, { useMemo, useState } from 'react';
import { getPokemonArtworkUrls, getPokemonSpriteUrls } from '@raid-lab/data';
import { POKEMON_MAP } from '@raid-lab/engine';
import type { PokemonType } from '@raid-lab/engine/types';
import { TYPE_META } from './TypeIcon';
import { MegaHelixIcon, ShadowAuraIcon } from './GameIcons';

interface PokemonIconProps {
  pokemonId: string;
  name: string;
  primaryType?: PokemonType;
  size?: number;
  isShadow?: boolean;
  showBadges?: boolean;
  /** 'artwork' (default) prioritizes HD Official Artwork everywhere; 'icon' prioritizes compact local WebP. */
  variant?: 'icon' | 'artwork';
  dex?: number;
  className?: string;
}

export const PokemonIcon: React.FC<PokemonIconProps> = ({
  pokemonId,
  name,
  primaryType = 'Normal',
  size = 56,
  isShadow = false,
  showBadges = true,
  variant = 'artwork',
  dex,
  className = '',
}) => {
  const resolvedDex = dex ?? POKEMON_MAP[pokemonId]?.dex;
  const urls = useMemo(
    () => (variant === 'artwork' ? getPokemonArtworkUrls(pokemonId, resolvedDex) : getPokemonSpriteUrls(pokemonId)),
    [pokemonId, variant, resolvedDex]
  );
  // Which fallback URL failed last, per Pokémon: a new pokemonId starts again
  // from the local icon on its very first render, not one render later.
  const [failed, setFailed] = useState({ id: pokemonId, index: 0 });
  const urlIndex = failed.id === pokemonId ? failed.index : 0;

  const currentUrl = urls[urlIndex];
  const isMega = pokemonId.includes('_mega') || pokemonId.includes('_primal');
  const shadowActive = isShadow || pokemonId.endsWith('_shadow');
  const typeColor = TYPE_META[primaryType]?.color || '#64748B';

  const initials = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle type-tinted optical halo */}
      <div
        className="absolute inset-1 rounded-full opacity-20 dark:opacity-25 blur-md pointer-events-none"
        style={{ backgroundColor: shadowActive ? '#9333EA' : typeColor }}
      />

      {currentUrl ? (
        <img
          src={currentUrl}
          alt={name}
          width={size}
          height={size}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed({ id: pokemonId, index: urlIndex + 1 })}
          className="relative z-10 h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.16)] dark:drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-200"
        />
      ) : (
        <div
          className="relative z-10 flex h-full w-full items-center justify-center rounded-2xl border border-white/50 dark:border-white/15 font-bold text-white shadow-inner"
          style={{
            background: `linear-gradient(135deg, ${typeColor}cc, ${typeColor}88)`,
            fontSize: Math.max(12, Math.round(size * 0.3)),
          }}
        >
          {initials}
        </div>
      )}

      {showBadges && shadowActive && (
        <span
          className="absolute -bottom-0.5 -right-0.5 z-20 flex items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 p-0.5 shadow-sm ring-1 ring-purple-500/30"
          title="Shadow Pokémon"
        >
          <ShadowAuraIcon size={Math.max(13, Math.round(size * 0.28))} />
        </span>
      )}

      {showBadges && !shadowActive && isMega && (
        <span
          className="absolute -bottom-0.5 -right-0.5 z-20 flex items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 p-0.5 shadow-sm ring-1 ring-sky-500/30"
          title="Mega / Primal"
        >
          <MegaHelixIcon size={Math.max(13, Math.round(size * 0.28))} />
        </span>
      )}
    </div>
  );
};
