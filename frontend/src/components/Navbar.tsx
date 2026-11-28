import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface NavbarProps {
  onLoadDemo: () => void;
  isLoadingDemo: boolean;
  onOpenInvestorSummary: () => void;
  onOpenCorporateEvaluator: () => void;
  hasAnalyzed: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onLoadDemo,
  isLoadingDemo,
  onOpenInvestorSummary,
  onOpenCorporateEvaluator,
  hasAnalyzed,
}) => {
  return (
    <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8 no-print">
      <div className="max-w-6xl mx-auto bg-surface rounded-full shadow-float px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        {/* Marka */}
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="h-8 w-8 rounded-full bg-ink flex items-center justify-center flex-shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          </div>
          <div className="flex items-center space-x-2 min-w-0">
            <span className="text-base font-bold tracking-tight text-ink">Pist</span>
            <span className="hidden md:inline-block text-xs text-ink-muted">·</span>
            <span className="hidden md:inline-block text-xs text-ink-secondary truncate">
              Bellek içi analiz, veri kaydedilmez
            </span>
          </div>
        </div>

        {/* Aksiyonlar (Mobil uyumlu hap butonlar) */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
          <button
            type="button"
            onClick={onOpenCorporateEvaluator}
            className="px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle transition-colors whitespace-nowrap"
          >
            <span className="hidden sm:inline">Kurumsal değerlendirme</span>
            <span className="sm:hidden">Kurumsal</span>
          </button>

          <button
            type="button"
            onClick={onOpenInvestorSummary}
            disabled={!hasAnalyzed}
            className="px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <span className="hidden sm:inline">Yatırımcı özeti</span>
            <span className="sm:hidden">Yatırımcı</span>
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            disabled={isLoadingDemo}
            className="flex items-center space-x-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold bg-ink hover:bg-ink/85 text-white transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
          >
            <span>{isLoadingDemo ? 'Yükleniyor...' : 'Örnek ekstre'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
};
