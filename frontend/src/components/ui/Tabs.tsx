import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

/** Sekmeler: seçili göstergesi sekmeler arasında kayar (transform + genişlik). */
export const Tabs: React.FC<TabsProps> = ({ items, activeId, onChange, className = '' }) => {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [ind, setInd] = useState<{ x: number; w: number; h: number; ready: boolean }>({ x: 0, w: 0, h: 0, ready: false });

  const measure = useCallback(() => {
    const el = refs.current[activeId];
    if (!el) return;
    setInd((prev) => ({ x: el.offsetLeft, w: el.offsetWidth, h: el.offsetHeight, ready: prev.ready || el.offsetWidth > 0 }));
  }, [activeId]);

  useLayoutEffect(measure, [measure, items.length]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  return (
    <div className={`relative flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto ${className}`} role="tablist">
      <div
        className="pist-indicator left-0 top-0"
        aria-hidden="true"
        style={{
          width: ind.w,
          height: ind.h,
          transform: `translateX(${ind.x}px)`,
          opacity: ind.ready ? 1 : 0,
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-control)',
          boxShadow: 'var(--shadow-xs)',
        }}
      />
      {items.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className="relative z-[1] inline-flex flex-shrink-0 items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-[13px] whitespace-nowrap"
            style={{
              backgroundColor: 'transparent',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: isActive ? 600 : 500,
              border: '1px solid transparent',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className="px-1.5 py-0.5 text-[11px] font-medium tabular-nums leading-none"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)' }}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
