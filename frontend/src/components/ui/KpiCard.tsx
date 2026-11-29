import React from 'react';
import { Info } from 'lucide-react';
import { Card } from './Card';
import { Pill, PillVariant } from './Pill';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  badgeText?: string;
  badgeVariant?: PillVariant;
  onInfoClick?: () => void;
  infoTitle?: string;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  badgeText,
  badgeVariant = 'neutral',
  onInfoClick,
  infoTitle = 'Hesaplama izini görüntüle',
  className = '',
}) => {
  return (
    <Card
      padding="sm"
      className={`flex flex-col justify-between min-h-[92px] ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-[12px] font-medium truncate"
            style={{ color: 'var(--text-secondary)' }}
          >
            {label}
          </span>
          {onInfoClick && (
            <button
              type="button"
              onClick={onInfoClick}
              title={infoTitle}
              aria-label={infoTitle}
              className="inline-flex items-center justify-center rounded-full p-1.5 transition-colors hover:bg-hoverbg"
              style={{ color: 'var(--text-muted)' }}
            >
              <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
        {badgeText && <Pill variant={badgeVariant}>{badgeText}</Pill>}
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span
          className="text-[21px] font-semibold tracking-tight tabular-nums leading-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {value}
        </span>
      </div>

      {subtext && (
        <span
          className="mt-1 text-[11px] truncate tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          {subtext}
        </span>
      )}
    </Card>
  );
};
