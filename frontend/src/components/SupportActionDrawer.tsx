import React, { useState, useEffect } from 'react';
import { SupportItem, ApplicationPackageResponse, FinancialMetrics } from '../types';
import { fetchApplicationPackage } from '../api';
import { X, Check, Copy } from 'lucide-react';
import { formatCurrencyTR, formatDateTR, formatMonthsTR, prettifyEngineText, tierLabel } from '../utils/format';
import { useExitTransition } from '../hooks/useExitTransition';

interface SupportActionDrawerProps {
  item: SupportItem | null;
  productDescription: string;
  metrics?: FinancialMetrics | null;
  regularSgkTax?: boolean;
  onClose: () => void;
}

export const SupportActionDrawer: React.FC<SupportActionDrawerProps> = ({
  item: itemProp,
  productDescription,
  metrics,
  regularSgkTax,
  onClose,
}) => {
  // Kapanış animasyonu bitene kadar son içerik ekranda kalır
  const { rendered: item, closing } = useExitTransition(itemProp);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [packageData, setPackageData] = useState<ApplicationPackageResponse | null>(null);
  const [kvkkConsented, setKvkkConsented] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadPackage = () => {
    if (!item) return;
    setLoading(true);
    setLoadError(null);
    setPackageData(null);
    setKvkkConsented(false);
    setCopied(false);
    const metricsPayload = metrics
      ? {
          current_balance: metrics.current_balance,
          monthly_revenue: metrics.monthly_revenue,
          monthly_burn: metrics.monthly_burn,
          net_monthly_burn: metrics.net_monthly_burn,
          usd_expense_ratio: metrics.usd_expense_ratio,
          runway_months: metrics.runway_months,
          is_cash_positive: metrics.is_cash_positive,
          cash_gap_date: metrics.cash_gap_date,
          cash_gap_amount: metrics.cash_gap_amount,
          regular_sgk_tax: regularSgkTax,
        }
      : null;
    fetchApplicationPackage(item.id, productDescription, metricsPayload)
      .then((res) => setPackageData(res))
      .catch(() => setLoadError('Başvuru hazırlık dosyası şu anda yüklenemedi.'))
      .finally(() => setLoading(false));
  };

  // KVKK: paket yüklemesi ve onay sıfırlaması gerçek açılışa (prop) bağlıdır — kapanış animasyonu
  // sırasında aynı seçenek yeniden açılsa bile onay her açılışta sıfırlanır.
  useEffect(() => {
    if (itemProp) {
      loadPackage();
    }
  }, [itemProp, productDescription, metrics, regularSgkTax]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const displayRunway = metrics
    ? formatMonthsTR(metrics.runway_months)
    : (packageData?.financial_snapshot.runway_months || '—');
  // "Operasyonel Hijyen — Seviye A" -> "Veri yeterliliği: Güçlü"
  const displayHygiene = (packageData?.financial_snapshot.hygiene_badge || '—').replace(
    /^.*?(Seviye [ABC]).*$/,
    (_m: string, tier: string) => `Veri yeterliliği: ${tierLabel(tier)}`
  );
  const displayCashGapDate = metrics
    ? metrics.cash_gap_date
      ? formatDateTR(metrics.cash_gap_date)
      : '180+ gün pozitif'
    : (packageData?.financial_snapshot.cash_gap_date
        ? formatDateTR(packageData.financial_snapshot.cash_gap_date)
        : '—');
  const displayCashGapAmount = metrics
    ? formatCurrencyTR(Math.abs(metrics.cash_gap_amount || 0))
    : (packageData?.financial_snapshot.cash_gap_amount || '—');

  const handleCopy = () => {
    if (!packageData) return;
    const textToCopy = `=== ${packageData.title} ===\nProgram: ${packageData.program_name}\n\nFinansal Durum Özeti:\n• Nakit ömrü: ${displayRunway}\n• Beklenen nakit açığı: ${displayCashGapDate} (${displayCashGapAmount})\n• ${displayHygiene}\n\nÖzet:\n${packageData.summary_bullets.map((b) => '• ' + prettifyEngineText(b)).join('\n')}\n\nGerekli Evraklar:\n${packageData.checklist.map((c) => '[ ] ' + c).join('\n')}\n\nNot: ${packageData.disclaimer}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden flex justify-end pist-backdrop"
      data-closing={closing}
      style={{ backgroundColor: 'rgba(17, 17, 17, 0.25)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full p-5 sm:p-6 flex flex-col relative pist-drawer"
        data-closing={closing}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Başlık */}
        <div
          className="flex items-start justify-between pb-4"
          style={{ borderBottom: '1px solid var(--border-default)' }}
        >
          <div>
            <h3 className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {item.name}
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Başvuru hazırlık dosyası
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md transition-colors hover:bg-hoverbg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Hazırlık dosyası derleniyor">
              <div className="pist-skeleton h-24 w-full" />
              <div className="grid grid-cols-2 gap-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="pist-skeleton h-14" />
                ))}
              </div>
              <div className="pist-skeleton h-32 w-full" />
            </div>
          ) : loadError ? (
            <div className="py-10 text-center space-y-2.5 text-[12px]">
              <p style={{ color: 'var(--pill-negative-text)' }}>{loadError}</p>
              <button
                type="button"
                onClick={loadPackage}
                className="px-3 py-1.5 text-[12px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                Tekrar dene
              </button>
            </div>
          ) : packageData ? (
            <>
              {/* Ön Değerlendirme Özeti */}
              <div
                className="p-3.5 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <div className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Ön değerlendirme ve dosya özeti
                </div>
                <ul className="list-disc list-inside space-y-1 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  {packageData.summary_bullets.map((bullet, idx) => (
                    <li key={idx}>{prettifyEngineText(bullet)}</li>
                  ))}
                </ul>
              </div>

              {/* Otomatik Doldurulmuş Finansal Özet */}
              <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                <div
                  className="p-3"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Nakit ömrü
                  </span>
                  <span className="text-[14px] font-semibold tabular-nums mt-0.5 block" style={{ color: 'var(--text-primary)' }}>
                    {displayRunway}
                  </span>
                </div>
                <div
                  className="p-3"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Nakit açığı tarihi
                  </span>
                  <span className="text-[14px] font-semibold tabular-nums mt-0.5 block" style={{ color: 'var(--text-primary)' }}>
                    {displayCashGapDate}
                  </span>
                </div>
                <div
                  className="p-3"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    İlk açık tutarı
                  </span>
                  <span className="text-[14px] font-semibold tabular-nums mt-0.5 block" style={{ color: 'var(--text-primary)' }}>
                    {displayCashGapAmount}
                  </span>
                </div>
                <div
                  className="p-3"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Ödeme düzeni
                  </span>
                  <span className="text-[12px] font-medium mt-0.5 block" style={{ color: 'var(--text-primary)' }}>
                    {displayHygiene.replace('Veri yeterliliği: ', '')}
                  </span>
                </div>
              </div>

              {/* Evrak Kontrol Listesi */}
              <div className="space-y-1.5">
                <div className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Başvuru için gerekli evraklar
                </div>
                <div
                  className="p-3.5 space-y-2 text-[12px]"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  {packageData.checklist.map((doc, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <input type="checkbox" defaultChecked className="mt-0.5 h-3.5 w-3.5" />
                      <span>{doc}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* KVKK Aydınlatma Özeti */}
              {packageData.kvkk_notice && (
                <div
                  className="p-3.5 space-y-1 text-[12px] leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    KVKK aydınlatma ve veri minimizasyonu özeti
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{packageData.kvkk_notice}</p>
                </div>
              )}

              {/* Zorunlu KVKK Açık Rıza Onayı */}
              {packageData.requires_kvkk_consent && (
                <div
                  className="p-3.5 space-y-2 text-[12px]"
                  style={{
                    backgroundColor: 'var(--pill-warning-bg)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <div className="font-semibold" style={{ color: 'var(--pill-warning-text)' }}>
                    Zorunlu KVKK açık rıza onayı
                  </div>
                  <label className="flex items-start gap-2 cursor-pointer" style={{ color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={kvkkConsented}
                      onChange={(e) => setKvkkConsented(e.target.checked)}
                      className="mt-0.5 h-4 w-4"
                    />
                    <span className="leading-snug">
                      Finansal özet dosyamın yalnızca açık onayımla girişimci bankacılığı ekibine iletilmesini kabul ediyorum.
                    </span>
                  </label>
                </div>
              )}

              {/* Hukuki Uyarı */}
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {packageData.disclaimer}
              </p>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div
          className="pt-3 flex items-center justify-between gap-2"
          style={{ borderTop: '1px solid var(--border-default)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            Kapat
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={
              closing ||
              loading ||
              !packageData ||
              ((item.requires_kvkk_consent || packageData.requires_kvkk_consent) && !kvkkConsented)
            }
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
            <span>{copied ? 'Dosya kopyalandı' : 'Onayla ve dosyayı kopyala'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
