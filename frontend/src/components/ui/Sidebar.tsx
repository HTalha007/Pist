import React, { useState } from 'react';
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

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeView,
  onSelectView,
  hasAnalyzed,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (view: NavView) => {
    onSelectView(view);
    setMobileOpen(false);
  };

  const renderNavItem = (
    id: NavView,
    label: string,
    Icon: LucideIcon,
    badge?: number | string,
    disabled?: boolean
  ) => {
    const isActive = activeView === id;
    return (
      <button
        key={id}
        type="button"
        disabled={disabled}
        onClick={() => handleNavClick(id)}
        aria-current={isActive ? 'page' : undefined}
        title={disabled ? 'Önce Kokpit’te bir ekstre analiz edin' : undefined}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-[13px] transition-colors duration-150 text-left hover:bg-hoverbg disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        style={{
          backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          fontWeight: isActive ? 600 : 500,
          border: isActive
            ? '1px solid var(--border-default)'
            : '1px solid transparent',
          borderRadius: 'var(--radius-control)',
          boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
        }}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
          <span className="truncate">{label}</span>
        </span>
        {badge !== undefined && badge !== 0 && (
          <span
            className="px-1.5 py-0.5 text-[11px] font-medium tabular-nums leading-none flex-shrink-0"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between gap-4 p-3 select-none overflow-y-auto">
      <div className="space-y-5">
        {/* Çalışma Alanı Kutusu */}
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
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            P
          </div>
          <div className="min-w-0">
            <div
              className="text-[13px] font-semibold leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Pist
            </div>
            <div
              className="text-[11px] leading-tight truncate mt-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Nakit ve kaynak haritası
            </div>
          </div>
        </div>

        {/* Rol bazlı menü grupları */}
        <nav className="space-y-4" aria-label="Ana gezinme">
          <div className="space-y-1">
            <div className="px-2.5 pb-1">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Startup olarak
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Nakit durumu ve kaynaklar
              </div>
            </div>
            {renderNavItem('cockpit', 'Kokpit', LayoutDashboard)}
            {renderNavItem('money-map', 'Para haritası', Map)}
            {renderNavItem('investor', 'Yatırımcı özeti', FileText, undefined, !hasAnalyzed)}
          </div>

          <div className="space-y-1">
            <div className="px-2.5 pb-1">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Kurum olarak
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Rapor doğrulama ve keşif
              </div>
            </div>
            {renderNavItem('corporate-eval', 'Kurumsal değerlendirme', ShieldCheck)}
            {renderNavItem('directory', 'Startup dizini', Compass)}
          </div>
        </nav>
      </div>

      {/* Alt not: tek satır */}
      <div
        className="pt-3 px-2.5 text-[11px] leading-snug flex items-start gap-1.5"
        style={{
          borderTop: '1px solid var(--border-default)',
          color: 'var(--text-muted)',
        }}
      >
        <Lock className="h-3 w-3 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
        <span>Veriler kaydedilmez · Finansal tavsiye değildir</span>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Masaüstü Sabit Sol Sidebar (232px) */}
      <aside
        className="hidden lg:block flex-shrink-0 sticky top-0 h-screen no-print"
        style={{
          width: 'var(--sidebar-width)',
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-default)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobil Çekmece Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0"
            style={{ backgroundColor: 'rgba(17, 17, 17, 0.25)' }}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative w-64 max-w-[80vw] h-full z-10 flex flex-col"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderRight: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-modal)',
            }}
          >
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-md"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Menüyü kapat"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Sağ Ana İçerik Sütunu */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* İnce Üst Breadcrumb Barı (Sticky 52px — içerikle asla çakışmaz) */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 no-print"
          style={{
            height: 'var(--topbar-height)',
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-default)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md transition-colors hover:bg-hoverbg"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Menüyü aç"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <PanelLeft
              className="hidden lg:block h-4 w-4 flex-shrink-0"
              style={{ color: 'var(--text-muted)' }}
              strokeWidth={1.75}
            />
            <span
              className="h-4 w-px flex-shrink-0"
              style={{ backgroundColor: 'var(--border-default)' }}
            />
            <nav aria-label="Konum" className="flex items-center gap-1.5 min-w-0 text-[13px]">
              <span className="hidden sm:inline truncate" style={{ color: 'var(--text-muted)' }}>
                {VIEW_GROUP[activeView]}
              </span>
              <span className="hidden sm:inline" style={{ color: 'var(--text-muted)' }}>/</span>
              <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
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

        {/* Ana Çalışma Alanı */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
