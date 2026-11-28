import React from 'react';
import { AuditTrail } from '../types';
import { X, Calculator, ShieldCheck } from 'lucide-react';

interface AuditTrailDrawerProps {
  trail: AuditTrail | null;
  onClose: () => void;
}

export const AuditTrailDrawer: React.FC<AuditTrailDrawerProps> = ({ trail, onClose }) => {
  if (!trail) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full p-6 flex flex-col shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{trail.title}</h3>
              <p className="text-xs text-slate-400">Deterministik Hesaplama İzi (Audit Trail)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto py-5 space-y-5">
          {/* Formül Kutusu */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Açık Matematiksel Formül</span>
            <p className="text-sm font-bold font-mono text-white mt-1.5 break-words bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 text-emerald-300">
              {trail.formula_text}
            </p>
          </div>

          {/* Açıklama */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Türkçe Hesaplama Gerekçesi</span>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-3 rounded-lg border border-slate-800/80">
              {trail.explanation}
            </p>
          </div>

          {/* Sıfır AI Güven Vurgusu */}
          <div className="flex items-center space-x-2 text-xs text-slate-400 bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3">
            <ShieldCheck className="h-4 w-4 text-emerald-400 flex-shrink-0" />
            <span>Bu hesaplama LLM tarafından değil, Python tabanlı deterministik finans motoru ile hesaplanmıştır. Sapma payı %0'dır.</span>
          </div>

          {/* Kaynak CSV Satırları Önizlemesi */}
          {trail.source_rows_preview && trail.source_rows_preview.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Hesaplamaya Dahil Edilen Kaynak Satırlar ({trail.source_rows_preview.length} satır)
              </span>
              <div className="overflow-x-auto border border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[10px] uppercase font-semibold">
                    <tr>
                      <th className="p-2">ID</th>
                      <th className="p-2">Tarih</th>
                      <th className="p-2">Açıklama</th>
                      <th className="p-2 text-right">Tutar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                    {trail.source_rows_preview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-2 text-slate-500">{row.id}</td>
                        <td className="p-2 text-slate-300">{row.date}</td>
                        <td className="p-2 text-slate-200 font-sans max-w-[150px] truncate">{row.description}</td>
                        <td className="p-2 text-right text-emerald-400">{Math.round(row.amount).toLocaleString('tr-TR')} TL</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
