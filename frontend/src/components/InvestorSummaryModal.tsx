import React, { useState, useEffect } from 'react';
import { InvestorSummary, CorporateShowcase, ShowcaseVerifyResponse } from '../types';
import { verifyShowcase } from '../api';
import { Printer, Copy, Check, Link2, Download, Lock } from 'lucide-react';
import { Card, KpiCard, LegalNote, PageHeader, Pill, PillVariant, Tabs } from './ui';
import {
  formatCurrencyTR,
  formatDateTR,
  formatMonthsTR,
  formatPercentTR,
  prettifyEngineText,
  prettifySourceNote,
  stripWarningPrefix,
  tierLabel,
  verificationLabel,
} from '../utils/format';

interface InvestorSummaryModalProps {
  summary: InvestorSummary | null;
  showcase?: CorporateShowcase | null;
  onClose: () => void;
}

export const InvestorSummaryModal: React.FC<InvestorSummaryModalProps> = ({
  summary,
  showcase,
}) => {
  const [activeTab, setActiveTab] = useState<'investor' | 'corporate'>('investor');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [editableAnswers, setEditableAnswers] = useState<string[]>([]);
  const [verifyResult, setVerifyResult] = useState<ShowcaseVerifyResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (summary?.hard_questions) {
      // Taslağın ilk hali okunaklı biçime çevrilir (%40.6 -> %40,6); kullanıcı sonra serbestçe düzenler.
      setEditableAnswers(summary.hard_questions.map((q) => prettifyEngineText(q.draft_answer)));
    }
  }, [summary]);

  if (!summary) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    const qaText = summary.hard_questions
      .map(
        (q, idx) =>
          `Soru: ${prettifyEngineText(q.question)}\nCevap: ${editableAnswers[idx] ?? q.draft_answer}${q.source_metric_note ? `\nDayanak: ${prettifySourceNote(q.source_metric_note)}` : ''}`
      )
      .join('\n\n');
    navigator.clipboard.writeText(qaText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyShowcaseLink = () => {
    if (!showcase) return;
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
    if (!showcase) return;
    const blob = new Blob([JSON.stringify(showcase, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pist-kurumsal-vitrin-${showcase.generated_at.slice(0, 10)}.pist.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleVerifyOnServer = async () => {
    if (!showcase) return;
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
    showcase?.hygiene_tier === 'Seviye A'
      ? 'positive'
      : showcase?.hygiene_tier === 'Seviye B'
      ? 'warning'
      : 'negative';

  const runwayBadge =
    summary.runway_months === null
      ? { text: 'Pozitif', variant: 'positive' as PillVariant }
      : summary.runway_months < 3
      ? { text: 'Kritik', variant: 'negative' as PillVariant }
      : summary.runway_months < 5.5
      ? { text: 'Dikkat', variant: 'warning' as PillVariant }
      : { text: 'Rahat', variant: 'positive' as PillVariant };

  const concentrated = summary.top_customer_share > 0.35;
  const cleanCriteria = (c: string) => c.replace(/\s*\(Seviye [ABC] eşiği:[^)]*\)/, '');
  const secondaryBtn: React.CSSProperties = {
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-control)',
  };
  const primaryBtn: React.CSSProperties = {
    backgroundColor: 'var(--btn-primary-bg)',
    color: 'var(--btn-primary-text)',
    borderRadius: 'var(--radius-control)',
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Yatırımcı özeti"
        subtitle="Yatırımcıya tam rakamlar; kurumlara nakit ömrünüzü gizleyen paylaşım raporu."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            {activeTab === 'investor' && (
              <button
                type="button"
                onClick={handleCopy}
                title="Soruları ve düzenlediğiniz cevapları panoya kopyalar"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg"
                style={secondaryBtn}
              >
                {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
                <span key={String(copied)} className="pist-crossfade">{copied ? 'Panoya kopyalandı' : 'Soru ve cevapları kopyala'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              title="Yazdırma penceresi açılır; hedef olarak “PDF olarak kaydet” seçin."
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium hover:opacity-90"
              style={primaryBtn}
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>PDF olarak kaydet</span>
            </button>
          </div>
        }
      />

      <div className="no-print">
        <Tabs
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as 'investor' | 'corporate')}
          items={[
            { id: 'investor', label: 'Yatırımcıya', count: summary.hard_questions.length },
            ...(showcase ? [{ id: 'corporate', label: 'Kurumlara (gizlilik korumalı)' }] : []),
          ]}
        />
      </div>

      {activeTab === 'investor' && (
        <div key="investor" className="space-y-4 pist-crossfade">
          {/* 4 kart, aynı iskelet: başlık + değer + alt satır */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
            {[
              <KpiCard
                key="runway"
                label="Nakit ömrü"
                value={formatMonthsTR(summary.runway_months)}
                subtext="Mevcut kasanın kaç ay yettiği"
                badgeText={runwayBadge.text}
                badgeVariant={runwayBadge.variant}
              />,
              <KpiCard
                key="gap"
                label="Nakit açığı tarihi"
                value={summary.cash_gap_date ? formatDateTR(summary.cash_gap_date) : '180+ gün'}
                subtext={summary.cash_gap_amount > 0 ? `İlk açık: ${formatCurrencyTR(summary.cash_gap_amount)}` : 'Açık öngörülmüyor'}
              />,
              <KpiCard
                key="burn"
                label="Net aylık yakım"
                value={formatCurrencyTR(summary.net_monthly_burn)}
                subtext="Gider − müşteri geliri"
              />,
              <KpiCard
                key="usd"
                label="Döviz gider oranı"
                value={formatPercentTR(summary.usd_expense_ratio)}
                subtext="Bulut, yapay zekâ ve SaaS payı"
              />,
            ].map((card, i) => (
              <div key={i} className="pist-stagger flex [&>*]:flex-1" style={{ ['--i' as string]: i } as React.CSSProperties}>
                {card}
              </div>
            ))}
          </div>

          {/* Tek satır yoğunlaşma notu (etiket + metin tekrarı yok) */}
          <Card padding="sm" className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <Pill variant={concentrated ? 'warning' : 'positive'}>{concentrated ? 'Müşteri yoğunlaşması' : 'Dengeli müşteri dağılımı'}</Pill>
            <span style={{ color: 'var(--text-secondary)' }}>{stripWarningPrefix(summary.top_customer_risk)}</span>
          </Card>

          {summary.hard_questions.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Yatırımcının soracağı {summary.hard_questions.length} zor soru
                  </h2>
                  <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Cevaplar kendi rakamlarınızdan taslak olarak hazırlandı; paylaşmadan önce düzenleyin.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {summary.hard_questions.map((q, idx) => {
                  const value = editableAnswers[idx] ?? q.draft_answer;
                  return (
                    <div key={idx} className="pist-stagger" style={{ ['--i' as string]: idx } as React.CSSProperties}>
                      <Card padding="md" className="space-y-2">
                        <p className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                          {idx + 1}. {prettifyEngineText(q.question)}
                        </p>
                        <textarea
                          aria-label={`Cevap ${idx + 1}`}
                          rows={Math.max(2, Math.ceil(value.length / 120))}
                          value={value}
                          onChange={(e) => {
                            const next = [...editableAnswers];
                            next[idx] = e.target.value;
                            setEditableAnswers(next);
                          }}
                          className="w-full px-3 py-2 text-[13px] leading-relaxed resize-none"
                          style={{
                            backgroundColor: 'var(--bg-page)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-control)',
                            ['fieldSizing' as string]: 'content',
                          } as React.CSSProperties}
                        />
                        {q.source_metric_note && (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            Dayanak: {prettifySourceNote(q.source_metric_note)}
                          </p>
                        )}
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'corporate' && showcase && (
        <div key="corporate" className="space-y-4 pist-crossfade">
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Kurumlar bu raporu görür: ödeme düzeniniz ve veri yeterliliğiniz. Nakit ömrünüz ve nakit açığı tutarınız raporda yer almaz.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
            {[
              <KpiCard
                key="tier"
                label="Veri yeterliliği"
                value={tierLabel(showcase.hygiene_tier)}
                badgeText={showcase.late_sgk_payment_detected ? 'Gecikme görüldü' : 'Düzenli ödeme'}
                badgeVariant={showcase.late_sgk_payment_detected ? 'warning' : tierVariant}
                subtext={`${showcase.data_period_days} gün · ${showcase.distinct_sgk_months} ay SGK/vergi`}
              />,
              <KpiCard
                key="src"
                label="Bilginin kaynağı"
                value={verificationLabel(showcase.verification_level).replace(/\s*\(.*\)$/, '')}
                subtext="Banka ekstresine dayanır; resmi belgeyle teyit edilmedi"
              />,
              <KpiCard
                key="band"
                label="Nakit ömrü aralığı"
                value={showcase.optional_runway_band || 'Paylaşılmadı'}
                badgeText="Kesin süre gizli"
                badgeVariant="neutral"
                subtext="Kokpit'ten isteğe bağlı açılabilir"
              />,
            ].map((card, i) => (
              <div key={i} className="pist-stagger flex [&>*]:flex-1" style={{ ['--i' as string]: i } as React.CSSProperties}>
                {card}
              </div>
            ))}
          </div>

          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
              <div>
                <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {showcase.company_title || 'Şirket ünvanı belirtilmemiş'}
                </div>
                <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {showcase.tax_id_vkn ? `VKN ${showcase.tax_id_vkn} · ` : ''}
                  {showcase.identity_verification_note}
                </div>
              </div>
              <Pill variant="neutral">
                <Lock className="h-3 w-3" strokeWidth={1.75} />
                <span>Nakit ömrü gizli</span>
              </Pill>
            </div>

            <div className="space-y-1.5">
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Değerlendirme neye dayanıyor?
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                {showcase.tier_criteria.map((c, idx) => (
                  <li key={idx}>{cleanCriteria(c)}</li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 space-y-3 text-[12px]" style={{ backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Doğrulama kodu{' '}
                  <span className="font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                    {showcase.signature.slice(0, 16)}…
                  </span>
                </span>
                <span style={{ color: 'var(--text-muted)' }}>Geçerli olduğu son gün: {formatDateTR(showcase.expires_at)}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <button type="button" onClick={handleCopyShowcaseLink} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:opacity-90" style={primaryBtn}>
                  {linkCopied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  <span key={String(linkCopied)} className="pist-crossfade">{linkCopied ? 'Bağlantı kopyalandı' : 'Rapor bağlantısını kopyala'}</span>
                </button>
                <button type="button" onClick={handleDownloadPistJson} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg" style={secondaryBtn}>
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Rapor dosyasını indir</span>
                </button>
                <button
                  type="button"
                  onClick={handleVerifyOnServer}
                  disabled={verifying}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg disabled:opacity-60"
                  style={{ ...secondaryBtn, color: 'var(--text-secondary)' }}
                >
                  <span>{verifying ? 'Kontrol ediliyor…' : 'Değiştirilmediğini kontrol et'}</span>
                </button>
              </div>

              {verifyError && (
                <p className="text-[11px]" style={{ color: 'var(--pill-negative-text)' }}>
                  {verifyError}
                </p>
              )}
              {verifyResult && (
                <div className="pist-enter">
                  <Pill variant={verifyResult.is_valid ? 'positive' : 'negative'} className="whitespace-normal py-1 px-2.5 rounded-md">
                    {verifyResult.status_label}
                  </Pill>
                </div>
              )}
            </div>

            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Bağlantı sunucuda saklanmaz ve 14 gün geçerlidir. Likidite, kredi veya iflas etmeme garantisi değildir.
            </p>
          </Card>
        </div>
      )}

      <LegalNote summary="Karar destek çıktısıdır; yatırım veya finansal tavsiye değildir." />
    </div>
  );
};
