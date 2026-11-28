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

export function Segmented<T extends string>({
  options,
  selected,
  onToggle,
  className = '',
}: SegmentedProps<T>) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-0.5 ${className}`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-control)',
      }}
    >
      {options.map((opt) => {
        const isActive = selected.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onToggle(opt.id)}
            className="px-2.5 py-1 text-[12px] transition-all whitespace-nowrap"
            style={{
              backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: isActive ? 600 : 500,
              borderRadius: 'var(--radius-sm)',
              boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
