import React from 'react';
import { ShieldCheck, Sparkles, TrendingDown, Briefcase } from 'lucide-react';

interface NavbarProps {
  onLoadDemo: () => void;
  isLoadingDemo: boolean;
  onOpenInvestorSummary: () => void;
  hasAnalyzed: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onLoadDemo,
  isLoadingDemo,
  onOpenInvestorSummary,
  hasAnalyzed,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo & Slogan */}
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black tracking-wider">
            <TrendingDown className="h-5 w-5 transform rotate-45" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-extrabold tracking-tight text-white">PİST</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Para Haritası
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Startup'a para getiren platform</p>
          </div>
        </div>

        {/* Butonlar & Güven Rozeti */}
        <div className="flex items-center space-x-3">
          <div className="hidden md:flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Bellek içi analiz · Veri kaydedilmez</span>
          </div>

          {/* İkincil Buton: Yatırımcı Özeti (Arka Kapı Silahı) */}
          <button
            onClick={onOpenInvestorSummary}
            disabled={!hasAnalyzed}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              hasAnalyzed
                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30 shadow-sm active:scale-95'
                : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed opacity-60'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Yatırımcı Özeti</span>
          </button>

          {/* Örnek Ekstre Demo Butonu */}
          <button
            onClick={onLoadDemo}
            disabled={isLoadingDemo}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isLoadingDemo ? 'Yükleniyor...' : 'Örnek Startup Ekstresiyle Dene'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
