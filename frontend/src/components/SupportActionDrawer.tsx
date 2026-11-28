import React, { useState, useEffect } from 'react';
import { SupportItem, ApplicationPackageResponse, FinancialMetrics } from '../types';
import { fetchApplicationPackage } from '../api';
import { X, Landmark, ShieldCheck, Check, Copy, AlertCircle } from 'lucide-react';

interface SupportActionDrawerProps {
  item: SupportItem | null;
  productDescription: string;
  metrics?: FinancialMetrics | null;
  onClose: () => void;
}

export const SupportActionDrawer: React.FC<SupportActionDrawerProps> = ({
  item,
  productDescription,
  metrics,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [packageData, setPackageData] = useState<ApplicationPackageResponse | null>(null);
  const [kvkkConsented, setKvkkConsented] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (item) {
      setLoading(true);
      setKvkkConsented(false);
      setCopied(false);
      fetchApplicationPackage(item.id, productDescription)
        .then((res) => setPackageData(res))
        .catch((err) => console.error('Başvuru paketi alınamadı:', err))
        .finally(() => setLoading(false));
    }
  }, [item, productDescription]);

  if (!item) return null;

  const displayRunway = metrics ? `${metrics.runway_months} Ay` : (packageData?.financial_snapshot.runway_months || '4.1 Ay');
  const displayCashGapDate = metrics ? (metrics.cash_gap_date || '180+ gün güvenli') : (packageData?.financial_snapshot.cash_gap_date || '2026-04-01');
  const displayCashGapAmount = metrics ? `${Math.abs(metrics.cash_gap_amount || 0).toLocaleString('tr-TR')} TL` : (packageData?.financial_snapshot.cash_gap_amount || '90.317 TL');

  const handleCopy = () => {
    if (!packageData) return;
    const textToCopy = `=== ${packageData.title} ===\nProgram: ${packageData.program_name}\n\nFinansal Durum Özeti:\n• Mevcut Runway: ${displayRunway}\n• Beklenen Nakit Açığı: ${displayCashGapDate} (${displayCashGapAmount})\n• Hijyen Rozeti: ${packageData.financial_snapshot.hygiene_badge}\n\nÖzet:\n${packageData.summary_bullets.map((b) => '• ' + b).join('\n')}\n\nGerekli Evraklar:\n${packageData.checklist.map((c) => '[ ] ' + c).join('\n')}\n\nNot: ${packageData.disclaimer}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full p-6 flex flex-col shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{item.name}</h3>
              <p className="text-xs text-slate-400">Başvuru Hazırlık Dosyası</p>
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
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <div className="h-8 w-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-xs text-slate-400">Ekstre verilerinden başvuru dosyası derleniyor...</p>
            </div>
          ) : packageData ? (
            <>
              {/* Program ve Ön Değerlendirme Özeti */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Ön Değerlendirme ve Dosya Özeti
                </span>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {packageData.summary_bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Finansal Özet Tablosu */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Otomatik Doldurulmuş Finansal Röntgen
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">Mevcut Runway</span>
                    <p className="font-bold text-white mt-0.5">{displayRunway}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">Nakit Açığı Tarihi</span>
                    <p className="font-bold text-rose-400 mt-0.5">{displayCashGapDate}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">Tepe Açık Tutarı</span>
                    <p className="font-bold text-white mt-0.5">{displayCashGapAmount}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">SGK / Vergi Durumu</span>
                    <p className="font-bold text-emerald-400 mt-0.5">{packageData.financial_snapshot.hygiene_badge}</p>
                  </div>
                </div>
              </div>

              {/* Gerekli Evraklar Kontrol Listesi */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Başvuru İçin Gerekli Evraklar
                </span>
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs text-slate-300">
                  {packageData.checklist.map((doc, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 h-3.5 w-3.5 bg-slate-900"
                      />
                      <span>{doc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Zorunlu KVKK Açık Rıza Kutusu (Banka Kredisi İse) */}
              {packageData.requires_kvkk_consent && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-amber-300">
                    <ShieldCheck className="h-4 w-4 text-amber-400" />
                    <span>Zorunlu KVKK Açık Rıza Onayı</span>
                  </div>
                  <label className="flex items-start space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kvkkConsented}
                      onChange={(e) => setKvkkConsented(e.target.checked)}
                      className="mt-0.5 rounded border-amber-500/50 text-amber-500 focus:ring-amber-500 h-4 w-4 bg-slate-900"
                    />
                    <span className="text-xs text-slate-300 leading-snug">
                      Finansal özet dosyamın yalnızca açık onayımla girişimci bankacılığı ekibine iletilmesini kabul ediyorum.
                    </span>
                  </label>
                </div>
              )}

              {/* Hukuki Uyarı */}
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] text-slate-400 flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-slate-500 flex-shrink-0 mt-0.5" />
                <span>{packageData.disclaimer}</span>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer Butonları */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            Kapat
          </button>

          <button
            onClick={handleCopy}
            disabled={packageData?.requires_kvkk_consent && !kvkkConsented}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-md active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Dosya Kopyalandı!' : 'Onayla ve Başvuru Dosyasını Kopyala'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
