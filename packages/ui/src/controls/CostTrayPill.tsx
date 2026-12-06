import type { ReactNode } from 'react';

interface CostTrayPillProps {
  /** Primary action label rendered inside the GO Teal pill. */
  actionLabel: string;
  /** Resource cost or secondary summary rendered inside the fused tray on the right. */
  trayContent: ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Pokémon GO-inspired fused action pill + resource cost tray (e.g. POWER UP | 13,000 Stardust + 15 XL).
 */
export function CostTrayPill({
  actionLabel,
  trayContent,
  onClick,
  href,
  disabled = false,
  className = '',
}: CostTrayPillProps) {
  const inner = (
    <>
      <span className="go-cta inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
        {actionLabel}
      </span>
      <span className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold text-[#1A3538] dark:text-[#E8F3F4] tabular-nums">
        {trayContent}
      </span>
    </>
  );

  const containerClass = `go-tray inline-flex items-center rounded-full p-0.5 pr-1 text-left transition ${
    disabled ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#0E7C6B]/50'
  } ${className}`;

  if (href) {
    return (
      <a href={href} className={containerClass}>
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={containerClass}>
        {inner}
      </button>
    );
  }

  return <div className={containerClass}>{inner}</div>;
}
