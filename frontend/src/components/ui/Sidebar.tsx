import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Map,
  Compass,
  ShieldCheck,
  FileText,
  PanelLeft,
  Lock,
  X,
  LucideIcon,
} from 'lucide-react';

export type NavView = 'cockpit' | 'money-map' | 'directory' | 'corporate-eval' | 'investor';

interface SidebarLayoutProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  hasAnalyzed: boolean;
  children: React.ReactNode;
}

const VIEW_LABELS: Record<NavView, string> = {
  cockpit: 'Kokpit',
  'money-map': 'Para haritası',
  directory: 'Startup dizini',
  'corporate-eval': 'Kurumsal değerlendirme',
  investor: 'Yatırımcı özeti',
};

const VIEW_GROUP: Record<NavView, string> = {
  cockpit: 'Startup olarak',
  'money-map': 'Startup olarak',
  investor: 'Startup olarak',
  'corporate-eval': 'Kurum olarak',
  directory: 'Kurum olarak',
};

const NAV_GROUPS: { title: string; sub: string; items: { id: NavView; label: string; icon: LucideIcon }[] }[] = [
  {
    title: 'Startup olarak',
    sub: 'Nakit durumu ve kaynaklar',
    items: [
      { id: 'cockpit', label: 'Kokpit', icon: LayoutDashboard },
      { id: 'money-map', label: 'Para haritası', icon: Map },
      { id: 'investor', label: 'Yatırımcı özeti', icon: FileText },
    ],
  },
  {
    title: 'Kurum olarak',
    sub: 'Rapor doğrulama ve keşif',
    items: [
      { id: 'corporate-eval', label: 'Kurumsal değerlendirme', icon: ShieldCheck },
      { id: 'directory', label: 'Startup dizini', icon: Compass },
    ],
  },
];

interface NavPanelProps {
  activeView: NavView;
  hasAnalyzed: boolean;
  onNavigate: (view: NavView) => void;
}

/** Menü içeriği: seçili göstergesi öğeler arasında kayarak geçer (yalnızca transform). */
const NavPanel: React.FC<NavPanelProps> = ({ activeView, hasAnalyzed, onNavigate }) => {
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Partial<Record<NavView, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ y: number; h: number; ready: boolean }>({ y: 0, h: 0, ready: false });

  const measure = useCallback(() => {
    const el = itemRefs.current[activeView];
    if (!el || !navRef.current) return;
    setIndicator((prev) => ({ y: el.offsetTop, h: el.offsetHeight, ready: prev.ready || el.offsetHeight > 0 }));
  }, [activeView]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  return (
    <div className="flex flex-col h-full justify-between gap-4 p-3 select-none overflow-y-auto">
      <div className="space-y-5">
        <div
          className="px-3 py-2.5 flex items-center gap-2.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div
            className="h-6 w-6 flex items-center justify-center text-[12px] font-bold flex-shrink-0"
            style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-sm)' }}
          >
            P
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
              Pist
            </div>
            <div className="text-[11px] leading-tight truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Nakit ve kaynak haritası
            </div>
          </div>
        </div>

        <nav ref={navRef} className="relative space-y-4" aria-label="Ana gezinme">
          {/* Kayan seçili göstergesi */}
          <div
            className="pist-indicator left-0 right-0 top-0"
            aria-hidden="true"
            style={{
              height: indicator.h,
              transform: `translateY(${indicator.y}px)`,
              opacity: indicator.ready ? 1 : 0,
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
              boxShadow: 'var(--shadow-xs)',
            }}
          />
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 pb-1">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {group.title}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {group.sub}
                </div>
              </div>
              {group.items.map(({ id, label, icon: Icon }) => {
                const isActive = activeView === id;
                const disabled = id === 'investor' && !hasAnalyzed;
                return (
                  <button
                    key={id}
                    ref={(el) => {
                      itemRefs.current[id] = el;
                    }}
                    type="button"
                    disabled={disabled}
                    onClick={() => onNavigate(id)}
                    aria-current={isActive ? 'page' : undefined}
                    title={disabled ? 'Önce Kokpit’te bir ekstre analiz edin' : undefined}
                    className="relative z-[1] w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] text-left disabled:opacity-45 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: 'transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: isActive ? 600 : 500,
                      border: '1px solid transparent',
                      borderRadius: 'var(--radius-control)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive && !disabled) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div
        className="pt-3 px-2.5 text-[11px] leading-snug flex items-start gap-1.5"
        style={{ borderTop: '1px solid var(--border-default)', color: 'var(--text-muted)' }}
      >
        <Lock className="h-3 w-3 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
        <span>Veriler kaydedilmez · Finansal tavsiye değildir</span>
      </div>
    </div>
  );
};

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({ activeView, onSelectView, hasAnalyzed, children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileClosing, setMobileClosing] = useState(false);
  const supportsViewTransition = typeof document !== 'undefined' && 'startViewTransition' in document;

  const closeMobile = () => {
    setMobileClosing(true);
    window.setTimeout(() => {
      setMobileOpen(false);
      setMobileClosing(false);
    }, 200);
  };

  const handleNavigate = (view: NavView) => {
    onSelectView(view);
    if (mobileOpen) closeMobile();
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}>
      {/* Masaüstü sabit sol menü */}
      <aside
        className="hidden lg:block flex-shrink-0 sticky top-0 h-screen no-print"
        style={{ width: 'var(--sidebar-width)', backgroundColor: 'var(--bg-sidebar)', borderRight: '1px solid var(--border-default)' }}
      >
        <NavPanel activeView={activeView} hasAnalyzed={hasAnalyzed} onNavigate={handleNavigate} />
      </aside>

      {/* Mobil çekmece menü: giriş/çıkış animasyonlu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 pist-backdrop"
            data-closing={mobileClosing}
            style={{ backgroundColor: 'rgba(17, 17, 17, 0.25)' }}
            onClick={closeMobile}
          />
          <aside
            className="relative w-64 max-w-[80vw] h-full z-10 flex flex-col pist-drawer-left"
            data-closing={mobileClosing}
            style={{ backgroundColor: 'var(--bg-sidebar)', borderRight: '1px solid var(--border-default)', boxShadow: 'var(--shadow-modal)' }}
          >
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={closeMobile}
                className="p-1.5 rounded-md hover:bg-hoverbg"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Menüyü kapat"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavPanel activeView={activeView} hasAnalyzed={hasAnalyzed} onNavigate={handleNavigate} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 no-print"
          style={{ height: 'var(--topbar-height)', backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-default)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md hover:bg-hoverbg"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Menüyü aç"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <PanelLeft className="hidden lg:block h-4 w-4 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            <span className="h-4 w-px flex-shrink-0" style={{ backgroundColor: 'var(--border-default)' }} />
            <nav aria-label="Konum" className="flex items-center gap-1.5 min-w-0 text-[13px]">
              <span className="hidden sm:inline truncate" style={{ color: 'var(--text-muted)' }}>
                {VIEW_GROUP[activeView]}
              </span>
              <span className="hidden sm:inline" style={{ color: 'var(--text-muted)' }}>/</span>
              <span key={activeView} className="font-medium truncate pist-crossfade" style={{ color: 'var(--text-primary)' }}>
                {VIEW_LABELS[activeView]}
              </span>
            </nav>
          </div>

          <div
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] flex-shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title="Yüklediğiniz ekstre yalnızca bellekte işlenir; diske veya veritabanına yazılmaz."
          >
            <Lock className="h-3 w-3" strokeWidth={1.75} />
            <span>Veriler yalnızca bellekte işlenir</span>
          </div>
        </header>

        {/* İçerik alanı: sayfa geçişinde yalnızca bu alan hareket eder */}
        {/* view-transition-name yalnızca geçiş sırasında verilir (html.pist-vt); aksi halde yığın bağlamı
            oluşturup içerikteki çekmece/panelleri üst barın altına iterdi. */}
        <main className="pist-main flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <div key={activeView} className={supportsViewTransition ? undefined : 'pist-enter'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
