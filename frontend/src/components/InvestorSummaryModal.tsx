import React, { useState } from 'react';
import { InvestorSummary } from '../types';
import { X, TrendingUp, Printer, Copy, Check, HelpCircle, AlertTriangle } from 'lucide-react';

interface InvestorSummaryModalProps {
  summary: InvestorSummary | null;
  onClose: () => void;
}

export const InvestorSummaryModal: React.FC<InvestorSummaryModalProps> = ({ summary, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!summary) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTR = (val: number) => `${Math.round(val).toLocaleString('tr-TR')} TL`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Yatırımcı (VC / Angel) Özeti</h3>
              <p className="text-xs text-slate-400">Arka Kapı Silahı: Tam Finansal Röntgen & Savunma Taslakları</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 VC Metrik Kartı */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400">Net Runway</span>
            <p className="text-xl font-black font-mono text-white mt-0.5">
              {summary.runway_months.toFixed(1)} <span className="text-xs text-slate-400 font-sans">Ay</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400">Nakit Açığı Tarihi</span>
            <p className="text-sm font-bold font-mono text-rose-400 mt-1 truncate">
              {summary.cash_gap_date || '180+ Gün Güvenli'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400">Net Aylık Yakım</span>
            <p className="text-sm font-bold font-mono text-slate-200 mt-1">
              {formatTR(summary.net_monthly_burn)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400">Döviz Gider Oranı</span>
            <p className="text-sm font-bold font-mono text-amber-400 mt-1">
              %{(summary.usd_expense_ratio * 100).toFixed(1)}
            </p>
          </div>
        </div>

        {/* Konsantrasyon Riski Notu */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start space-x-2">
          <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <span>{summary.top_customer_risk}</span>
        </div>

        {/* Yatırımcı Zor Soruları & Savunma Taslakları */}
        {summary.hard_questions && summary.hard_questions.length > 0 && (
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
              <HelpCircle className="h-4 w-4 text-emerald-400" />
              <span>Yatırımcı Zor Soruları & Veriye Dayalı Savunma Taslakları</span>
            </span>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {summary.hard_questions.map((q, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <p className="text-xs font-bold text-white">Soru: "{q.question}"</p>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    <strong className="text-emerald-400">Pist Savunması:</strong> {q.draft_answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Butonları */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Kopyalandı!' : 'Linki Kopyala'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>PDF Çıktısı Al</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
