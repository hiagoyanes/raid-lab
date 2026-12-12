// Game icons: curated Pokémon GO WebP assets (/assets/go/) paired with crisp inline SVGs.
import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

const AssetImg: React.FC<{ src: string; size: number; className?: string }> = ({ src, size, className = '' }) => (
  <img
    src={src}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    loading="lazy"
    decoding="async"
    className={`inline-block shrink-0 object-contain ${className}`}
    style={{ width: size, height: size }}
  />
);

export const ShadowAuraIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <AssetImg src="/assets/go/icons/shadow.webp" size={size} className={className} />
);

export const MegaHelixIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <AssetImg src="/assets/go/icons/mega.webp" size={size} className={className} />
);

export const PurifiedIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <AssetImg src="/assets/go/icons/purified.webp" size={size} className={className} />
);

export const StardustIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/stardust.webp" size={size} className={className} />
);

export const CandyIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg
    src="/assets/go/icons/candy.webp"
    size={size}
    className={`brightness-0 opacity-65 dark:brightness-100 dark:opacity-90 ${className}`}
  />
);

export const RareCandyIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/rare-candy.webp" size={size} className={className} />
);

export const EliteTmIcon: React.FC<IconProps & { kind?: 'fast' | 'charged' }> = ({
  size = 16,
  kind = 'charged',
  className = '',
}) => (
  <AssetImg
    src={kind === 'fast' ? '/assets/go/icons/elite-fast-tm.webp' : '/assets/go/icons/elite-charged-tm.webp'}
    size={size}
    className={className}
  />
);

export const RaidPassIcon: React.FC<IconProps & { kind?: 'free' | 'premium' | 'remote' }> = ({
  size = 18,
  kind = 'free',
  className = '',
}) => <AssetImg src={`/assets/go/icons/raid-pass-${kind}.webp`} size={size} className={className} />;

const WEATHER_ASSET: Record<string, string> = {
  sunny: '/assets/go/weather/sunny.webp',
  rainy: '/assets/go/weather/rainy.webp',
  partly_cloudy: '/assets/go/weather/partly_cloudy.webp',
  cloudy: '/assets/go/weather/cloudy.webp',
  windy: '/assets/go/weather/windy.webp',
  snow: '/assets/go/weather/snow.webp',
  fog: '/assets/go/weather/fog.webp',
};

export const GoWeatherIcon: React.FC<IconProps & { weather: string }> = ({ weather, size = 18, className = '' }) => {
  const src = WEATHER_ASSET[weather] ?? '/assets/go/weather/clear.webp';
  return <AssetImg src={src} size={size} className={className} />;
};

export const PartyPowerIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="url(#partyPowerGrad)" />
    <path d="M13.4 6.2L8.2 13h3.6l-.8 4.8L16.2 11h-3.6l.8-4.8z" fill="#FFFFFF" />
    <defs>
      <linearGradient id="partyPowerGrad" x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0EA5E9" />
        <stop offset="1" stopColor="#2563EB" />
      </linearGradient>
    </defs>
  </svg>
);

export const WeatherBoostIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="4.2" fill="#F59E0B" />
    <path
      d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const FriendshipHeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 16,
  className = '',
  filled = true,
}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <path
      d="M12 20.2s-7.4-4.7-9.1-8.9C1.7 8.4 3.6 5.2 6.8 5.2c1.9 0 3.4 1 4.2 2.4.8-1.4 2.3-2.4 4.2-2.4 3.2 0 5.1 3.2 3.9 6.1-1.7 4.2-9.1 8.9-9.1 8.9z"
      fill={filled ? '#F43F5E' : 'none'}
      stroke="#F43F5E"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

const OFFICIAL_EGG_ASSET: Record<string, string> = {
  '1': '/assets/go/icons/raid-egg-t1.webp',
  '3': '/assets/go/icons/raid-egg-t3.webp',
  '4': '/assets/go/icons/raid-egg-t4.webp',
  '5': '/assets/go/icons/raid-egg-t5.webp',
  '6': '/assets/go/icons/raid-egg-t6.webp',
  '7': '/assets/go/icons/raid-egg-t7.webp',
};

export const RaidEggIcon: React.FC<IconProps & { tier: string }> = ({ size = 18, tier, className = '' }) => {
  if (OFFICIAL_EGG_ASSET[tier]) {
    return <AssetImg src={OFFICIAL_EGG_ASSET[tier]} size={size} className={className} />;
  }
  const palette: Record<string, [string, string]> = {
    '1': ['#F472B6', '#FB7185'],
    '3': ['#FACC15', '#F97316'],
    '4': ['#C084FC', '#7C3AED'],
    '5': ['#38BDF8', '#1D4ED8'],
    '6': ['#A855F7', '#EC4899'],
    '7': ['#F59E0B', '#DC2626'],
    custom: ['#64748B', '#334155'],
  };
  const [c1, c2] = palette[tier] || palette['5'];
  const gradId = `raidEggGrad_${tier}`;

  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
      <path
        d="M12 3.2c-4.2 0-7.2 5.2-7.2 10.2 0 4.3 3.1 7.4 7.2 7.4s7.2-3.1 7.2-7.4c0-5-3-10.2-7.2-10.2z"
        fill={`url(#${gradId})`}
      />
      <circle cx="9.8" cy="11.4" r="1.4" fill="#FFFFFF" fillOpacity="0.65" />
      <circle cx="14.5" cy="14.8" r="1.9" fill="#FFFFFF" fillOpacity="0.45" />
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="18" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const BestBuddyRibbonIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <AssetImg src="/assets/go/icons/best-buddy.webp" size={size} className={className} />
);

export const ShieldIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <AssetImg src="/assets/go/icons/shield.webp" size={size} className={className} />
);

export const MaxReviveIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/max-revive.webp" size={size} className={className} />
);

export const PowerUpIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/power-up.webp" size={size} className={className} />
);

export const BattleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/battle.webp" size={size} className={className} />
);

export const DefendIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/defend.webp" size={size} className={className} />
);

export const FriendsIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/friends.webp" size={size} className={className} />
);

export const AppraiseIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/appraise.webp" size={size} className={className} />
);

export const PokedexIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg
    src="/assets/go/icons/pokedex.webp"
    size={size}
    className={`brightness-0 opacity-75 dark:brightness-100 dark:opacity-100 ${className}`}
  />
);

export const ShinyIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/shiny.webp" size={size} className={className} />
);

export const LegendaryIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <AssetImg src="/assets/go/icons/legendary.webp" size={size} className={className} />
);

export const AppraisalStarIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <AssetImg src="/assets/go/icons/appraisal-star.webp" size={size} className={className} />
);

export const BrandPokeballIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="10" fill="url(#brandBallBg)" />
    <path d="M7.5 15.2a8.5 8.5 0 0 1 17 0h-5.1a3.4 3.4 0 0 0-6.8 0H7.5z" fill="#FFFFFF" fillOpacity="0.96" />
    <path d="M24.5 16.8a8.5 8.5 0 0 1-17 0h5.1a3.4 3.4 0 0 0 6.8 0h5.1z" fill="#FFFFFF" fillOpacity="0.48" />
    <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
    <defs>
      <linearGradient id="brandBallBg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0EA5E9" />
        <stop offset="1" stopColor="#2563EB" />
      </linearGradient>
    </defs>
  </svg>
);

export const AdventureEffectIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" aria-hidden="true">
    <path d="M12 2.8l2.2 6.3 6.5 2.1-6.5 2.1L12 19.6l-2.2-6.3-6.5-2.1 6.5-2.1L12 2.8z" fill="url(#advEffectGrad)" />
    <defs>
      <linearGradient id="advEffectGrad" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop stopColor="#38BDF8" />
        <stop offset="0.55" stopColor="#6366F1" />
        <stop offset="1" stopColor="#EC4899" />
      </linearGradient>
    </defs>
  </svg>
);
