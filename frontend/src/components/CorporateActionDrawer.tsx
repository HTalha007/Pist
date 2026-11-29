import React, { useState, useEffect } from 'react';
import { CorporateLead, CorporateShowcase, ShowcaseVerifyResponse } from '../types';
import { fetchSalesMessage, verifyShowcase } from '../api';
import { X, Copy, Check, Download, Link2, Lock } from 'lucide-react';
import { Pill, PillVariant, Tabs } from './ui';
import { formatDateTR, TIER_HELP, tierLabel, verificationLabel } from '../utils/format';
import { useExitTransition } from '../hooks/useExitTransition';

interface CorporateActionDrawerProps {
  lead: CorporateLead | null;
  productDescription: string;
  showcase: CorporateShowcase;
  onClose: () => void;
}

export const CorporateActionDrawer: React.FC<CorporateActionDrawerProps> = ({
  lead: leadProp,
  productDescription,
  showcase,
  onClose,
}) => {
  // Kapanış animasyonu bitene kadar son içerik ekranda kalır
  const { rendered: lead, closing } = useExitTransition(leadProp);
  const [activeTab, setActiveTab] = useState<'message' | 'showcase'>('message');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [verifyResult, setVerifyResult] = useState<ShowcaseVerifyResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const loadSalesDraft = () => {
    if (!lead) return;
    setLoading(true);
    setLoadError(null);
    setSubject('');
    setMessage('');
    setCopied(false);
    setLinkCopied(false);
    setVerifyResult(null);
    setVerifyError(null);
    fetchSalesMessage(lead.id, productDescription)
      .then((res) => {
        setSubject(res.subject);
        setMessage(res.message);
      })
      .catch(() => setLoadError('Satış mesajı taslağı şu anda oluşturulamadı.'))
      .finally(() => setLoading(false));
  };

  // Taslak her gerçek açılışta (prop) yenilenir; kapanış animasyonu bunu etkilemez.
  useEffect(() => {
    if (leadProp) {
      setActiveTab('message');
      loadSalesDraft();
    }
  }, [leadProp, productDescription]);

  useEffect(() => {
    if (!lead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lead, onClose]);

  if (!lead) return null;

  const handleCopy = () => {
    const fullText = `Konu: ${subject}\n\n${message}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyShowcaseLink = () => {
    const jsonStr = JSON.stringify(showcase);
    const bytes = new TextEncoder().encode(jsonStr);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const shareUrl = `${window.location.origin}${window.location.pathname}#showcase=${encoded}`;
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  const handleDownloadPistJson = () => {
    const blob = new Blob([JSON.stringify(showcase, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pist-kurumsal-vitrin-${showcase.generated_at.slice(0, 10)}.pist.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleVerifyOnServer = async () => {
    try {
      setVerifying(true);
      setVerifyError(null);
      const res = await verifyShowcase(showcase);
      setVerifyResult(res);
    } catch {
      setVerifyError('Doğrulama şu anda tamamlanamadı. Lütfen tekrar deneyin.');
    } finally {
      setVerifying(false);
    }
  };

  const tierVariant: PillVariant =
    showcase.hygiene_tier === 'Seviye A'
      ? 'positive'
      : showcase.hygiene_tier === 'Seviye B'
      ? 'warning'
      : 'negative';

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
        aria-label={`${lead.company_name} — Satış mesajı ve vitrin`}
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
              {lead.company_name}
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Satış mesajı ve imzalı kurumsal vitrin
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

        {/* Sekmeler */}
        <div className="py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <Tabs
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as 'message' | 'showcase')}
            items={[
              { id: 'message', label: 'Tanışma mesajı' },
              { id: 'showcase', label: 'Paylaşılacak rapor' },
            ]}
          />
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {activeTab === 'message' && (
            <>
              {loading ? (
                <div className="space-y-3" aria-busy="true" aria-label="Mesaj taslağı hazırlanıyor">
                  <div className="pist-skeleton h-20 w-full" />
                  <div className="pist-skeleton h-9 w-full" />
                  <div className="pist-skeleton h-48 w-full" />
                </div>
              ) : loadError ? (
                <div className="py-8 text-center space-y-2.5 text-[12px]">
                  <p style={{ color: 'var(--pill-negative-text)' }}>{loadError}</p>
                  <button
                    type="button"
                    onClick={loadSalesDraft}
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
              ) : (
                <div className="space-y-3.5">
                  <div
                    className="p-3.5 space-y-1.5 text-[12px]"
                    style={{
                      backgroundColor: 'var(--bg-page)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Gözlenen ihtiyaç
                      </span>
                      <Pill variant={lead.is_verified_source ? 'positive' : 'neutral'}>
                        {lead.is_verified_source
                          ? `Kamuya açık kaynak${lead.accessed_at ? ` · ${formatDateTR(lead.accessed_at)}` : ''}`
                          : 'Örnek sinyal'}
                      </Pill>
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>{lead.signal_summary}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Hedef birim: {lead.contact_role_target}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                      E-posta veya LinkedIn başlığı
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                      style={{
                        backgroundColor: 'var(--bg-page)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Mesaj taslağı
                      </label>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Düzenlenebilir
                      </span>
                    </div>
                    <textarea
                      rows={9}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full p-3 text-[12px] leading-relaxed resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                      style={{
                        backgroundColor: 'var(--bg-page)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    />
                  </div>

                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Pist mesajı sizin yerinize göndermez; kopyalayıp kendi kanalınızdan iletirsiniz. {lead.is_verified_source ? '' : 'İhtiyaç sinyali örnektir.'}
                  </p>
                </div>
              )}
            </>
          )}

          {activeTab === 'showcase' && (
            <div className="space-y-3.5 text-[12px]">
              <p style={{ color: 'var(--text-secondary)' }}>
                Kuruma bu raporu gönderirsiniz. Ödeme düzeninizi gösterir; kesin nakit ömrünüz ve nakit açığı tutarınız raporda yer almaz.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  className="p-3 space-y-1.5"
                  title={TIER_HELP[showcase.hygiene_tier]}
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Veri yeterliliği
                  </span>
                  <Pill variant={tierVariant}>{tierLabel(showcase.hygiene_tier)}</Pill>
                </div>

                <div
                  className="p-3 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Bilginin kaynağı
                  </span>
                  <Pill variant="neutral">{verificationLabel(showcase.verification_level)}</Pill>
                </div>
              </div>

              {/* Şirket Kimliği Beyanı */}
              {(showcase.company_title || showcase.tax_id_vkn) && (
                <div
                  className="p-3 flex items-start justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <div>
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {showcase.company_title || 'Ünvan belirtilmedi'}
                    </div>
                    {showcase.tax_id_vkn && (
                      <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        VKN: {showcase.tax_id_vkn}
                      </div>
                    )}
                  </div>
                  <Pill variant="neutral">{showcase.identity_verification_note}</Pill>
                </div>
              )}

              {/* Ölçütler */}
              <div
                className="p-3.5 space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Bu değerlendirme neye dayanıyor?
                </div>
                <ul className="list-disc pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  {showcase.tier_criteria.map((c, idx) => (
                    <li key={idx}>{c.replace(/\s*\(Seviye [ABC] eşiği:[^)]*\)/, '')}</li>
                  ))}
                </ul>
              </div>

              {/* İsteğe Bağlı Nakit Ömrü Bandı */}
              <div
                className="p-3 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <div>
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                    Nakit ömrü aralığı (isteğe bağlı)
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {showcase.optional_runway_band || 'Paylaşılmadı'}
                  </span>
                </div>
                <Pill variant="neutral">
                  <Lock className="h-3 w-3" strokeWidth={1.75} />
                  <span>Kesin nakit ömrü gizli</span>
                </Pill>
              </div>

              {/* İmza & Bütünlük Doğrulaması */}
              <div
                className="p-3.5 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Doğrulama kodu</span>
                  <span className="font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                    {showcase.signature.slice(0, 20)}...
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Geçerli olduğu son gün</span>
                  <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatDateTR(showcase.expires_at)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleVerifyOnServer}
                  disabled={verifying}
                  className="w-full py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  {verifying ? 'Kontrol ediliyor…' : 'Raporun değiştirilmediğini kontrol et'}
                </button>
                {verifyError && (
                  <p className="text-[11px]" style={{ color: 'var(--pill-negative-text)' }}>
                    {verifyError}
                  </p>
                )}
                {verifyResult && (
                  <div className="pt-1">
                    <Pill variant={verifyResult.is_valid ? 'positive' : 'negative'} className="whitespace-normal text-left py-1.5 px-2.5 rounded-md">
                      {verifyResult.status_label}
                    </Pill>
                  </div>
                )}
              </div>

              {/* Paylaşım Butonları */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyShowcaseLink}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  {linkCopied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  <span>{linkCopied ? 'Bağlantı kopyalandı' : 'Rapor bağlantısını kopyala'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPistJson}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors hover:bg-hoverbg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Rapor dosyasını indir</span>
                </button>
              </div>

              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Bağlantı sunucuda saklanmaz ve 14 gün geçerlidir. Likidite veya kredi garantisi değildir.
              </p>
            </div>
          )}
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

          {activeTab === 'message' && (
            <button
              type="button"
              onClick={handleCopy}
              disabled={loading || !message}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
              <span>{copied ? 'Mesaj kopyalandı' : 'Mesajı kopyala'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
