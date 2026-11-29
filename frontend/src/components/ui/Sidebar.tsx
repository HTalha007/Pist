import React, { useState } from 'react';
import {
  LayoutDashboard,
  Map,
  Compass,
  ShieldCheck,
  FileText,
  PanelLeft,
  RefreshCw,
  Upload,
  X,
  LucideIcon,
} from 'lucide-react';

export type NavView = 'cockpit' | 'money-map' | 'directory' | 'corporate-eval' | 'investor';

interface SidebarLayoutProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  moneyMapCount?: number;
  hasAnalyzed: boolean;
  isLoadingDemo: boolean;
  onLoadDemo: () => void;
  onJumpToUpload?: () => void;
  children: React.ReactNode;
}

const VIEW_LABELS: Record<NavView, string> = {
  cockpit: 'Kokpit',
  'money-map': 'Para haritası',
  directory: 'Startup dizini',
  'corporate-eval': 'Kurumsal değerlendirme',
  investor: 'Yatırımcı özeti',
};

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeView,
  onSelectView,
  moneyMapCount = 0,
  hasAnalyzed,
  isLoadingDemo,
  onLoadDemo,
  onJumpToUpload,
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
        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-[13px] transition-all text-left disabled:opacity-45 disabled:cursor-not-allowed"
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
    <div className="flex flex-col h-full justify-between p-3 select-none">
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
              Bellek içi · veri kaydedilmez
            </div>
          </div>
        </div>

        {/* Menü Grupları */}
        <nav className="space-y-4" aria-label="Ana gezinme">
          <div className="space-y-1">
            {renderNavItem('cockpit', 'Kokpit', LayoutDashboard)}
          </div>

          <div className="space-y-1">
            <div
              className="px-2.5 pb-1 text-[11px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Finans ve büyüme
            </div>
            {renderNavItem(
              'money-map',
              'Para haritası',
              Map,
              moneyMapCount > 0 ? moneyMapCount : undefined
            )}
          </div>

          <div className="space-y-1">
            <div
              className="px-2.5 pb-1 text-[11px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Keşif ve doğrulama
            </div>
            {renderNavItem('directory', 'Startup dizini', Compass)}
            {renderNavItem('corporate-eval', 'Kurumsal değerlendirme', ShieldCheck)}
            {renderNavItem('investor', 'Yatırımcı özeti', FileText, undefined, !hasAnalyzed)}
          </div>
        </nav>
      </div>

      {/* Alt Yasal Hatırlatma */}
      <div
        className="pt-3 px-2.5 text-[11px] leading-relaxed"
        style={{
          borderTop: '1px solid var(--border-default)',
          color: 'var(--text-muted)',
        }}
      >
        Karar destek prototipi. Finansal tavsiye veya kredi aracılığı sunmaz.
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
            <span
              className="text-[13px] font-medium truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {VIEW_LABELS[activeView]}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onLoadDemo}
              disabled={isLoadingDemo}
              aria-label="Örnek ekstre yükle"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoadingDemo ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline">
                {isLoadingDemo ? 'Yükleniyor...' : 'Örnek ekstre'}
              </span>
            </button>

            {onJumpToUpload && (
              <button
                type="button"
                onClick={onJumpToUpload}
                aria-label="Ekstre yükle"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Ekstre yükle</span>
              </button>
            )}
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
