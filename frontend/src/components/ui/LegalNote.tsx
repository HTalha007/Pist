import React, { useState } from 'react';

interface LegalNoteProps {
  /** Tek satırlık kısa not */
  summary?: string;
  /** "Detay" ile açılan uzun açıklama */
  detail?: React.ReactNode;
  className?: string;
}

/** Yasal/çekince notu: tek satır + isteğe bağlı açılır "Detay". */
export const LegalNote: React.FC<LegalNoteProps> = ({
  summary = 'Karar destek prototipidir; finansal tavsiye veya kredi aracılığı değildir.',
  detail,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`text-[11px] leading-relaxed ${className}`} style={{ color: 'var(--text-muted)' }}>
      <span>{summary}</span>
      {detail && (
        <>
          {' '}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="font-medium underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            {open ? 'Gizle' : 'Detay'}
          </button>
          {open && <div className="mt-1">{detail}</div>}
        </>
      )}
    </div>
  );
};
