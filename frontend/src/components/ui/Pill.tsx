import React from 'react';

export type PillVariant = 'neutral' | 'positive' | 'negative' | 'warning';

interface PillProps {
  variant?: PillVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<PillVariant, React.CSSProperties> = {
  neutral: {
    backgroundColor: 'var(--pill-neutral-bg)',
    color: 'var(--pill-neutral-text)',
  },
  positive: {
    backgroundColor: 'var(--pill-positive-bg)',
    color: 'var(--pill-positive-text)',
  },
  negative: {
    backgroundColor: 'var(--pill-negative-bg)',
    color: 'var(--pill-negative-text)',
  },
  warning: {
    backgroundColor: 'var(--pill-warning-bg)',
    color: 'var(--pill-warning-text)',
  },
};

export const Pill: React.FC<PillProps> = ({
  variant = 'neutral',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${className}`}
      style={{
        ...VARIANT_STYLES[variant],
        borderRadius: 'var(--radius-pill)',
      }}
    >
      {children}
    </span>
  );
};
