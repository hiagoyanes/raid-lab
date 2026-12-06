interface EnergyBarIndicatorProps {
  /** Absolute energy cost of the charged move (typically 33, 50, or 100; negative values are normalized). */
  energy: number;
  /** Optional accessible label; if omitted, the indicator is decorative (aria-hidden). */
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Pokémon GO-native segmented charged-move energy bar (1, 2, or 3 skewed electric-blue bars).
 */
export function EnergyBarIndicator({ energy, label, size = 'sm', className = '' }: EnergyBarIndicatorProps) {
  const absEnergy = Math.abs(energy);
  const bars = absEnergy <= 35 ? 3 : absEnergy <= 55 ? 2 : 1;
  const barWidth =
    size === 'md'
      ? bars === 1
        ? 'w-14'
        : bars === 2
          ? 'w-6'
          : 'w-4'
      : bars === 1
        ? 'w-10'
        : bars === 2
          ? 'w-4'
          : 'w-3';
  const barHeight = size === 'md' ? 'h-2.5' : 'h-2';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
    >
      {Array.from({ length: bars }, (_, idx) => (
        <span
          key={idx}
          className={`${barWidth} ${barHeight} -skew-x-12 rounded-[2px] bg-[#0369A1] dark:bg-[#0EA5E9] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]`}
        />
      ))}
    </span>
  );
}
