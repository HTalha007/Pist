import React, { useState, useEffect } from 'react';
import { InvestorSummary, CorporateShowcase, ShowcaseVerifyResponse } from '../types';
import { verifyShowcase } from '../api';
import { Printer, Copy, Check, Link2, Download, Lock } from 'lucide-react';
import { Card, KpiCard, Pill, PillVariant, Tabs } from './ui';
import { formatCurrencyTR, formatDateTR, SAFE_PRIVACY_NOTE } from '../utils/format';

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
      setEditableAnswers(summary.hard_questions.map((q) => q.draft_answer));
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
          `Soru: ${q.question}\nCevap: ${editableAnswers[idx] ?? q.draft_answer}\n(${q.source_metric_note || ''})`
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

  const formatTR = formatCurrencyTR;

  const tierVariant: PillVariant =
    showcase?.hygiene_tier === 'Seviye A'
      ? 'positive'
      : showcase?.hygiene_tier === 'Seviye B'
      ? 'warning'
      : 'negative';

  return (
    <div className="space-y-4">
      {/* Üst Başlık ve Eylemler */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Paylaşım ve yatırımcı özeti
          </h1>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Yatırımcı için tam finansal metrikler ve kurumsal alıcılar için gizlilik kalkanlı vitrin.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          {activeTab === 'investor' && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
              <span>{copied ? 'Taslaklar kopyalandı' : 'Taslakları kopyala'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>PDF çıktısı al</span>
          </button>
        </div>
      </div>

      {/* Sekmeler: Yatırımcı vs Kurumsal Versiyon */}
      <div className="no-print">
        <Tabs
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as 'investor' | 'corporate')}
          items={[
            {
              id: 'investor',
              label: 'Yatırımcı versiyonu (tam metrik)',
              count: summary.hard_questions.length,
            },
            ...(showcase
              ? [
                  {
                    id: 'corporate',
                    label: 'Kurumsal versiyon (nakit ömrü gizli)',
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* SEKME 1: YATIRIMCI VERSİYONU */}
      {activeTab === 'investor' && (
        <div className="space-y-4">
          {/* 4 Eşit Yükseklikli KPI Kartı */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              label="Nakit ömrü (Runway)"
              value={summary.runway_months !== null ? `${summary.runway_months.toFixed(1)} ay` : 'Nakit pozitif'}
              badgeText={
                summary.runway_months === null
                  ? 'Pozitif'
                  : summary.runway_months < 3
                  ? 'Kritik'
                  : summary.runway_months < 5.5
                  ? 'Dikkat'
                  : 'Rahat'
              }
              badgeVariant={
                summary.runway_months === null
                  ? 'positive'
                  : summary.runway_months < 3
                  ? 'negative'
                  : summary.runway_months < 5.5
                  ? 'warning'
                  : 'positive'
              }
            />
            <KpiCard
              label="Nakit açığı tarihi"
              value={summary.cash_gap_date ? formatDateTR(summary.cash_gap_date) : '180+ gün'}
              subtext={
                summary.cash_gap_amount > 0
                  ? `İlk açık: ${formatTR(summary.cash_gap_amount)}`
                  : 'Açık öngörülmüyor'
              }
            />
            <KpiCard
              label="Net aylık yakım"
              value={formatTR(summary.net_monthly_burn)}
              subtext="Operasyonel gider − müşteri geliri"
            />
            <KpiCard
              label="Döviz gider oranı"
              value={`%${(summary.usd_expense_ratio * 100).toFixed(1)}`}
              subtext="Bulut, AI ve SaaS gider payı"
            />
          </div>

          {/* Konsantrasyon Uyarısı */}
          <Card padding="sm" className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <Pill variant={summary.top_customer_share > 0.35 ? 'warning' : 'positive'}>
              {summary.top_customer_share > 0.35 ? 'Konsantrasyon uyarısı' : 'Dengeli portföy'}
            </Pill>
            <span style={{ color: 'var(--text-secondary)' }}>{summary.top_customer_risk}</span>
          </Card>

          {/* Zor Sorular & Düzenlenebilir Taslak Cevaplar */}
          {summary.hard_questions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Yatırımcı soruları ve düzenlenebilir cevap taslakları
                </h2>
                <span className="text-[11px] no-print" style={{ color: 'var(--text-muted)' }}>
                  Paylaşmadan önce kendi verilerinizle gözden geçirin
                </span>
              </div>

              <div className="space-y-3">
                {summary.hard_questions.map((q, idx) => (
                  <Card key={idx} padding="md" className="space-y-2.5">
                    <p className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                      {q.question}
                    </p>
                    <textarea
                      rows={3}
                      value={editableAnswers[idx] ?? q.draft_answer}
                      onChange={(e) => {
                        const next = [...editableAnswers];
                        next[idx] = e.target.value;
                        setEditableAnswers(next);
                      }}
                      className="w-full p-3 text-[13px] leading-relaxed resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                      style={{
                        backgroundColor: 'var(--bg-page)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-control)',
                      }}
                    />
                    {q.source_metric_note && (
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {q.source_metric_note}
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SEKME 2: KURUMSAL VERSİYON (GİZLİLİK KALKANLI — HAM RUNWAY YOK) */}
      {activeTab === 'corporate' && showcase && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiCard
              label="Eksen 1 · Veri yeterliliği"
              value={showcase.hygiene_tier}
              badgeText={showcase.late_sgk_payment_detected ? 'Gecikme notlu' : 'Düzenli'}
              badgeVariant={tierVariant}
              subtext={`${showcase.distinct_sgk_months} farklı ay SGK · ${showcase.data_period_days} gün`}
            />
            <KpiCard
              label="Eksen 2 · Kaynak doğrulama"
              value="Kurucu beyanı"
              badgeText="CSV"
              badgeVariant="warning"
              subtext={showcase.verification_level}
            />
            <KpiCard
              label="İsteğe bağlı nakit ömrü bandı"
              value={showcase.optional_runway_band || 'Gizli'}
              badgeText="Kesin süre gizli"
              badgeVariant="neutral"
              subtext="Kesin nakit ömrü ve açık tutarı paylaşılmaz"
            />
          </div>

          <Card padding="md" className="space-y-4">
            {/* Kimlik & Gizlilik Kalkanı */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 pb-3"
              style={{ borderBottom: '1px solid var(--border-default)' }}
            >
              <div>
                <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {showcase.company_title || 'Şirket ünvanı belirtilmedi'}
                </div>
                <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {showcase.tax_id_vkn ? <span className="font-mono">VKN {showcase.tax_id_vkn} · </span> : null}
                  {showcase.identity_verification_note}
                </div>
              </div>
              <Pill variant="neutral">
                <Lock className="h-3 w-3" strokeWidth={1.75} />
                <span>Gizlilik kalkanı aktif</span>
              </Pill>
            </div>

            {/* Ölçütler */}
            <div className="space-y-1.5 text-[13px]">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Operasyonel hijyen ölçütleri
              </div>
              <ul className="list-disc list-inside space-y-1 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                {showcase.tier_criteria.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>

            {/* İmza & Sıfır-DB Paylaşım */}
            <div
              className="p-3.5 space-y-3 text-[12px]"
              style={{
                backgroundColor: 'var(--bg-page)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Sunucu imzası ({showcase.signature_alg}):{' '}
                  <span className="font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                    {showcase.signature.slice(0, 24)}...
                  </span>
                </span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  Son geçerlilik: {formatDateTR(showcase.expires_at)} (14 gün)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleCopyShowcaseLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  {linkCopied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  <span>{linkCopied ? 'Bağlantı kopyalandı' : 'Vitrin bağlantısını kopyala'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPistJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Doğrulama dosyasını indir</span>
                </button>

                <button
                  type="button"
                  onClick={handleVerifyOnServer}
                  disabled={verifying}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <span>{verifying ? 'Doğrulanıyor...' : 'İmzayı kontrol et'}</span>
                </button>
              </div>

              {verifyError && (
                <p className="text-[11px]" style={{ color: 'var(--pill-negative-text)' }}>
                  {verifyError}
                </p>
              )}

              {verifyResult && (
                <div>
                  <Pill
                    variant={verifyResult.is_valid ? 'positive' : 'negative'}
                    className="whitespace-normal py-1 px-2.5 rounded-md"
                  >
                    {verifyResult.status_label}
                  </Pill>
                </div>
              )}
            </div>

            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {showcase.solvency_disclaimer} {SAFE_PRIVACY_NOTE}
            </p>
          </Card>
        </div>
      )}

      {/* Yasal Hatırlatma */}
      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Karar destek çıktısıdır; yatırım veya finansal tavsiye niteliği taşımaz.
      </p>
    </div>
  );
};
