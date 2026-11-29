import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useExitTransition } from '../../hooks/useExitTransition';

interface SideSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Sağdan açılan panel: giriş/çıkış animasyonlu, ESC ve arka plan tıklamasıyla kapanır. */
export const SideSheet: React.FC<SideSheetProps> = ({ open, onClose, title, subtitle, children, footer }) => {
  const { rendered, closing } = useExitTransition(open ? true : null, 200);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!rendered) return null;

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
        aria-label={title}
        data-closing={closing}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full p-5 sm:p-6 flex flex-col relative pist-drawer"
        style={{ backgroundColor: 'var(--bg-surface)', borderLeft: '1px solid var(--border-default)', boxShadow: 'var(--shadow-modal)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <div className="min-w-0">
            <h3 className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-hoverbg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto py-4 space-y-4">{children}</div>
        {footer && (
          <div className="pt-3 flex items-center justify-between gap-2" style={{ borderTop: '1px solid var(--border-default)' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
