import React, { useEffect } from 'react';
import { AuditTrail } from '../types';
import { X } from 'lucide-react';
import { Pill } from './ui';
import { formatCurrencyTR, formatShortDateTR, prettifyEngineText as prettifyTrailText } from '../utils/format';
import { useExitTransition } from '../hooks/useExitTransition';

interface AuditTrailDrawerProps {
  trail: AuditTrail | null;
  onClose: () => void;
}

export const AuditTrailDrawer: React.FC<AuditTrailDrawerProps> = ({ trail: trailProp, onClose }) => {
  // Kapanış animasyonu bitene kadar son içerik ekranda kalır
  const { rendered: trail, closing } = useExitTransition(trailProp);
  useEffect(() => {
    if (!trail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trail, onClose]);

  if (!trail) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden flex justify-end pist-backdrop"
      data-closing={closing}
      style={{ backgroundColor: 'rgba(17, 17, 17, 0.25)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={trail.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full p-5 sm:p-6 flex flex-col relative pist-drawer"
        data-closing={closing}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Başlık */}
        <div
          className="flex items-start justify-between pb-4"
          style={{ borderBottom: '1px solid var(--border-default)' }}
        >
          <div>
            <h3
              className="text-[16px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {prettifyTrailText(trail.title)}
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Bu rakam nasıl hesaplandı?
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md transition-colors hover:bg-hoverbg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          <div className="space-y-1.5">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Formül
            </span>
            <p
              className="p-3 text-[13px] font-medium tabular-nums break-words"
              style={{
                backgroundColor: 'var(--bg-page)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {prettifyTrailText(trail.formula_text)}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Açıklama
            </span>
            <p
              className="p-3 text-[13px] leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-page)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {prettifyTrailText(trail.explanation)}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <Pill variant="positive">Doğrudan hesap</Pill>
            <span>Yapay zekâ tahmini değildir; ekstre satırlarından hesaplanır.</span>
          </div>

          {trail.source_rows_preview && trail.source_rows_preview.length > 0 && (
            <div className="space-y-2">
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Hesaba giren ekstre satırları ({trail.source_rows_preview.length})
              </span>
              <div
                className="overflow-x-auto"
                style={{
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: 'var(--bg-page)',
                        borderBottom: '1px solid var(--border-default)',
                      }}
                    >
                      <th className="h-9 px-3 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Satır
                      </th>
                      <th className="h-9 px-3 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Tarih
                      </th>
                      <th className="h-9 px-3 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Açıklama
                      </th>
                      <th className="h-9 px-3 text-[11px] font-medium text-right" style={{ color: 'var(--text-muted)' }}>
                        Tutar
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {trail.source_rows_preview.map((row, idx) => (
                      <tr
                        key={idx}
                        className="h-9"
                        style={{
                          borderBottom: '1px solid var(--border-default)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        <td className="px-3 text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          {String(row.id).replace(/^txn_/, '#')}
                        </td>
                        <td className="px-3 text-[12px] tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                          {formatShortDateTR(row.date)}
                        </td>
                        <td className="px-3 text-[12px] max-w-[150px] truncate" style={{ color: 'var(--text-primary)' }}>
                          {row.description}
                        </td>
                        <td className="px-3 text-[12px] tabular-nums font-medium text-right whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                          {formatCurrencyTR(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="pt-3 flex justify-end"
          style={{ borderTop: '1px solid var(--border-default)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
