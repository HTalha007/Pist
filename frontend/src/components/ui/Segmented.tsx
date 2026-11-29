import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  selected: T[];
  onToggle: (id: T) => void;
  className?: string;
}

/** Segmentli kontrol: tek seçimde seçili göstergesi kayar; çoklu seçimde her öğe kendi tonunu alır. */
export function Segmented<T extends string>({ options, selected, onToggle, className = '' }: SegmentedProps<T>) {
  const refs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});
  const single = selected.length === 1 ? selected[0] : null;
  const [ind, setInd] = useState<{ x: number; y: number; w: number; h: number; ready: boolean }>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const el = single ? refs.current[single] : null;
    if (!el) return;
    setInd((p) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, ready: p.ready || el.offsetWidth > 0 }));
  }, [single]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  return (
    <div
      className={`relative inline-flex flex-wrap items-center gap-1 p-0.5 ${className}`}
      style={{ backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
    >
      {single && (
        <div
          className="pist-indicator left-0 top-0"
          aria-hidden="true"
          style={{
            width: ind.w,
            height: ind.h,
            transform: `translate(${ind.x}px, ${ind.y}px)`,
            opacity: ind.ready ? 1 : 0,
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: 'var(--shadow-xs)',
          }}
        />
      )}
      {options.map((opt) => {
        const isActive = selected.includes(opt.id);
        return (
          <button
            key={opt.id}
            ref={(el) => {
              refs.current[opt.id] = el;
            }}
            type="button"
            aria-pressed={isActive}
            onClick={() => onToggle(opt.id)}
            className="relative z-[1] px-2.5 py-1 text-[12px] whitespace-nowrap"
            style={{
              backgroundColor: !single && isActive ? 'var(--bg-surface)' : 'transparent',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: isActive ? 600 : 500,
              borderRadius: 'var(--radius-sm)',
              boxShadow: !single && isActive ? 'var(--shadow-xs)' : 'none',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
