import React, { useMemo, useState } from 'react';
import { Upload, ChevronDown, Info, ArrowRight, FileSpreadsheet, Sparkles, RefreshCw } from 'lucide-react';
import {
  FinancialMetrics,
  AuditTrails,
  ProjectionPoint,
  AuditTrail,
  ScenarioType,
  Transaction,
} from '../types';
import { AnimatedNumber, Card, KpiCard, PageHeader, Pill } from './ui';
import { CashProjectionChart } from './CashProjectionChart';
import {
  formatCurrencyTR,
  formatDateTR,
  formatMonthsDeltaTR,
  formatPercentTR,
  formatShortDateTR,
} from '../utils/format';
import { NORMAL_COLOR, NORMAL_KEY, STRESS_SCENARIOS, StressScenario } from '../utils/scenarios';
import { useExitTransition } from '../hooks/useExitTransition';

interface DiagnosisSectionProps {
  csvText: string;
  setCsvText: (text: string) => void;
  productDescription: string;
  setProductDescription: (desc: string) => void;
  expectedReceivableAmount: number;
  setExpectedReceivableAmount: (amt: number) => void;
  expectedReceivableDate: string;
  setExpectedReceivableDate: (d: string) => void;
  extraCash: number;
  setExtraCash: (amt: number) => void;
  companyTitle: string;
  setCompanyTitle: (t: string) => void;
  taxIdVkn: string;
  setTaxIdVkn: (v: string) => void;
  includeRunwayBand: boolean;
  setIncludeRunwayBand: (v: boolean) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onLoadDemo: () => void;
  isLoadingDemo?: boolean;
  transactions: Transaction[];
  onUpdateTransaction: (id: string, patch: Partial<Transaction>) => void;
  metrics: FinancialMetrics | null;
  baselineMetrics: FinancialMetrics | null;
  auditTrails: AuditTrails | null;
  seriesByKey: Record<string, ProjectionPoint[]>;
  /** Çiplerin anlık (acil) seçim durumu */
  activeScenarios: ScenarioType[];
  /** Grafik ve sayılar için ertelenmiş seçim (activeKey ile tutarlı) */
  deferredScenarios: ScenarioType[];
  activeKey: string;
  onToggleScenario: (scenario: ScenarioType) => void;
  isScenarioPending: boolean;
  onOpenAuditTrail: (trail: AuditTrail) => void;
  onGoToMoneyMap?: () => void;
}

const fmtMonths = (v: number) =>
  `${v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ay`;
const fmtMonthsBare = (v: number) =>
  v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const daysBetween = (a: string, b: string) =>
  Math.round((new Date(a).getTime() - new Date(b).getTime()) / 86_400_000);

const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-page)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-sm)',
};

/** Çizgi stili örneği (renk körlüğü için çip ve açıklamalarda) */
const LineSwatch: React.FC<{ color: string; dash?: string; width?: number; dot?: boolean }> = ({ color, dash, width = 2, dot }) => (
  <svg width={dot ? 20 : 16} height="8" aria-hidden="true" className="flex-shrink-0">
    {dot && <circle cx="3" cy="4" r="3" fill={color} />}
    <line x1={dot ? 8 : 1} y1="4" x2={dot ? 19 : 15} y2="4" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="butt" />
  </svg>
);

export const DiagnosisSection: React.FC<DiagnosisSectionProps> = ({
  csvText,
  setCsvText,
  productDescription,
  setProductDescription,
  expectedReceivableAmount,
  setExpectedReceivableAmount,
  expectedReceivableDate,
  setExpectedReceivableDate,
  extraCash,
  setExtraCash,
  companyTitle,
  setCompanyTitle,
  taxIdVkn,
  setTaxIdVkn,
  includeRunwayBand,
  setIncludeRunwayBand,
  onAnalyze,
  isAnalyzing,
  onLoadDemo,
  isLoadingDemo = false,
  transactions,
  onUpdateTransaction,
  metrics,
  baselineMetrics,
  auditTrails,
  seriesByKey,
  activeScenarios,
  deferredScenarios,
  activeKey,
  onToggleScenario,
  isScenarioPending,
  onOpenAuditTrail,
  onGoToMoneyMap,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [showTxnEditor, setShowTxnEditor] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // Ağır satır tablosu yalnızca açıkken (ve kapanış animasyonu süresince) DOM'da tutulur;
  // böylece senaryo değişimleri 51 satırlık tabloyu boşuna yeniden çizmez.
  const txnTable = useExitTransition(showTxnEditor ? true : null, 220);
  const assumptionsPanel = useExitTransition(showAssumptions ? true : null, 220);

  const readFile = (file?: File | null) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => setCsvText(event.target?.result as string);
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    readFile(e.dataTransfer.files?.[0]);
  };

  const csvLineCount = csvText.trim() ? csvText.trim().split('\n').length - 1 : 0;
  // Çipler için anlık seçim; grafik için ertelenmiş seçim (memo'lu, kararlı referans)
  const stressActive = activeScenarios.filter((s) => s !== 'normal') as StressScenario[];
  const chipNormal = stressActive.length === 0;
  const chartScenarios = useMemo(
    () => deferredScenarios.filter((s) => s !== 'normal') as StressScenario[],
    [deferredScenarios]
  );
  const isNormal = activeKey === NORMAL_KEY;

  // ---------------------------------------------------------------
  // 0) Yükleniyor: iskelet (layout shift yok)
  // ---------------------------------------------------------------
  if (!metrics && (isAnalyzing || isLoadingDemo)) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <PageHeader title="Kokpit" subtitle="Ekstreniz analiz ediliyor…" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <Card padding="lg" className="lg:col-span-8 space-y-4">
            <div className="pist-skeleton h-4 w-40" />
            <div className="pist-skeleton h-9 w-32" />
            <div className="pist-skeleton h-[260px] w-full" />
          </Card>
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Card key={i} padding="sm" className="space-y-2 min-h-[92px]">
                <div className="pist-skeleton h-3 w-24" />
                <div className="pist-skeleton h-6 w-28" />
                <div className="pist-skeleton h-3 w-36" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------
  // 1) İlk açılış: tek, büyük, davetkâr başlangıç
  // ---------------------------------------------------------------
  if (!metrics || !auditTrails) {
    return (
      <div className="space-y-4">
        <Card
          padding="lg"
          className="pist-enter"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            borderStyle: isDragging ? 'dashed' : 'solid',
            borderColor: isDragging ? 'var(--text-primary)' : 'var(--border-default)',
          }}
        >
          <div className="max-w-2xl mx-auto text-center py-6 sm:py-10 space-y-6">
            <div className="space-y-2">
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-tight leading-tight" style={{ color: 'var(--text-primary)' }}>
                Nakdiniz ne zaman biter, açığı ne kapatır?
              </h1>
              <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Banka ekstrenizi yükleyin; Pist nakit açığı tarihinizi hesaplar ve o tarihe yetişen destek, finansman ve kurumsal müşteri seçeneklerini sıralar.
              </p>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
              {[
                ['Ekstreyi yükleyin', 'CSV, yalnızca bellekte işlenir.'],
                ['Açık tarihini görün', '180 gün ve stres senaryoları.'],
                ['Kaynakları sıralayın', 'Açığa yetişenler önce.'],
              ].map(([title, sub], i) => (
                <li
                  key={title}
                  className="pist-stagger p-3 flex items-start gap-2.5"
                  style={{
                    ['--i' as string]: i,
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  } as React.CSSProperties}
                >
                  <span
                    className="h-5 w-5 flex-shrink-0 flex items-center justify-center text-[11px] font-semibold tabular-nums"
                    style={{ backgroundColor: 'var(--text-primary)', color: 'var(--text-inverse)', borderRadius: '9999px' }}
                  >
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>{title}</span>
                    <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>{sub}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              {csvText.trim() ? (
                <button
                  type="button"
                  onClick={onAnalyze}
                  disabled={isAnalyzing}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[14px] font-medium hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-control)', boxShadow: 'var(--shadow-sm)' }}
                >
                  <span>{fileName ? `${fileName} — analiz et` : 'Analiz et'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLoadDemo}
                  disabled={isLoadingDemo}
                  autoFocus
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-[15px] font-semibold hover:opacity-90 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                    borderRadius: 'var(--radius-card)',
                    boxShadow: '0 6px 18px rgba(17, 17, 17, 0.18)',
                  }}
                >
                  <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  <span>{isLoadingDemo ? 'Örnek yükleniyor…' : 'Örnek ekstreyle dene'}</span>
                  {!isLoadingDemo && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
                </button>
              )}
              <label
                role="button"
                tabIndex={0}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[14px] font-medium cursor-pointer hover:bg-hoverbg"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
              >
                <Upload className="h-4 w-4" strokeWidth={1.75} />
                <span>{fileName ? 'Başka dosya seç' : 'Kendi ekstremi yükle'}</span>
                <input type="file" accept=".csv,.txt" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
              </label>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              CSV dosyasını bu karta sürükleyip bırakabilirsiniz. Veriler diske veya veritabanına kaydedilmez.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // ---------------------------------------------------------------
  // 2) Analiz sonrası kokpit
  // ---------------------------------------------------------------
  const hasGap = !!metrics.cash_gap_date && metrics.cash_gap_amount > 0;
  const runwayVariant =
    metrics.runway_months === null ? 'positive' : metrics.runway_months < 3 ? 'negative' : metrics.runway_months < 5.5 ? 'warning' : 'positive';

  const runwayDelta =
    !isNormal && baselineMetrics && metrics.runway_months !== null && baselineMetrics.runway_months !== null
      ? metrics.runway_months - baselineMetrics.runway_months
      : null;
  const gapDayDelta =
    !isNormal && baselineMetrics?.cash_gap_date && metrics.cash_gap_date
      ? daysBetween(metrics.cash_gap_date, baselineMetrics.cash_gap_date)
      : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kokpit"
        subtitle="Banka ekstrenize göre nakit ömrünüz, açık tarihiniz ve stres senaryoları."
        actions={
          <>
            <button
              type="button"
              onClick={onLoadDemo}
              disabled={isLoadingDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg disabled:opacity-50"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingDemo ? 'animate-spin' : ''}`} strokeWidth={1.75} />
              <span>Örnek veriyi yeniden yükle</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Sol: ana mesaj + senaryo + grafik */}
        <Card padding="lg" className="lg:col-span-8 flex flex-col gap-4 pist-enter">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Nakit ömrü
              </span>
              <button
                type="button"
                onClick={() => onOpenAuditTrail(auditTrails.runway)}
                title="Bu rakam nasıl hesaplandı?"
                aria-label="Nakit ömrü nasıl hesaplandı?"
                className="inline-flex items-center justify-center p-1 rounded-full hover:bg-hoverbg"
                style={{ color: 'var(--text-muted)' }}
              >
                <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <AnimatedNumber
                value={metrics.runway_months}
                format={fmtMonths}
                fallback="Nakit pozitif"
                className="text-[30px] font-semibold tracking-tight leading-none"
                style={{ color: 'var(--text-primary)' }}
              />
              {runwayDelta !== null && (
                <span key={activeKey} className="pist-crossfade">
                  <Pill variant={runwayDelta < -0.05 ? 'negative' : runwayDelta > 0.05 ? 'positive' : 'neutral'}>
                    Normal'e göre {formatMonthsDeltaTR(runwayDelta)}
                  </Pill>
                </span>
              )}
              {metrics.runway_months !== null && metrics.runway_pessimistic != null && metrics.runway_optimistic != null && (
                <Pill variant={runwayVariant}>
                  Aralık{' '}
                  <AnimatedNumber value={metrics.runway_pessimistic} format={fmtMonthsBare} />–
                  <AnimatedNumber value={metrics.runway_optimistic} format={fmtMonthsBare} /> ay
                </Pill>
              )}
            </div>

            <p className="text-[13px] pt-1" style={{ color: 'var(--text-secondary)' }}>
              {hasGap ? (
                <>
                  <strong key={metrics.cash_gap_date} className="pist-crossfade font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatDateTR(metrics.cash_gap_date)}
                  </strong>{' '}
                  tarihinde{' '}
                  <AnimatedNumber
                    value={metrics.cash_gap_amount}
                    format={formatCurrencyTR}
                    className="font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  />{' '}
                  nakit açığı öngörülüyor
                  {gapDayDelta !== null && gapDayDelta !== 0 && (
                    <span key={`gd-${activeKey}`} className="pist-crossfade" style={{ color: gapDayDelta < 0 ? 'var(--pill-negative-text)' : 'var(--pill-positive-text)' }}>
                      {' '}({Math.abs(gapDayDelta)} gün {gapDayDelta < 0 ? 'erken' : 'geç'})
                    </span>
                  )}
                  .
                </>
              ) : (
                'Seçili senaryoda 180 gün boyunca kasa pozitif kalıyor.'
              )}
            </p>
          </div>

          {/* Tek senaryo kontrolü: çoklu seçim, renk + çizgi stili */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Stres senaryoları">
            <span className="text-[11px] font-medium mr-0.5" style={{ color: 'var(--text-muted)' }}>
              Senaryo
            </span>
            <button
              type="button"
              aria-pressed={chipNormal}
              onClick={() => onToggleScenario('normal')}
              className="inline-flex items-center gap-1 px-2 py-1 text-[12px] whitespace-nowrap"
              style={{
                backgroundColor: chipNormal ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                color: chipNormal ? 'var(--text-primary)' : 'var(--text-secondary)',
                border: `1px solid ${chipNormal ? 'var(--border-strong)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-pill)',
                fontWeight: chipNormal ? 600 : 500,
              }}
              title="Referans çizgi her zaman görünür; bu düğme seçili senaryoları temizler."
            >
              <LineSwatch color={NORMAL_COLOR} />
              <span>Normal</span>
            </button>
            {STRESS_SCENARIOS.map((s) => {
              const on = stressActive.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggleScenario(s.id)}
                  title={`${s.label} — ${s.dashLabel} çizgi`}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[12px] whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: on ? 'var(--text-primary)' : 'var(--text-secondary)',
                    border: `1px solid ${on ? s.color : 'var(--border-default)'}`,
                    boxShadow: on ? `inset 0 0 0 1px ${s.color}` : 'none',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  <span style={{ opacity: on ? 1 : 0.6, transition: 'opacity var(--dur-fast) var(--ease-out)', display: 'inline-flex' }}>
                    <LineSwatch color={s.color} dash={s.dash} dot />
                  </span>
                  <span>{s.label}</span>
                </button>
              );
            })}
            <span
              className="text-[11px] ml-1"
              style={{ color: 'var(--text-muted)', opacity: isScenarioPending ? 1 : 0, transition: 'opacity var(--dur-base) var(--ease-out)' }}
              aria-live="polite"
            >
              {isScenarioPending ? 'Hesaplanıyor…' : ''}
            </span>
          </div>

          <CashProjectionChart
            seriesByKey={seriesByKey}
            activeScenarios={chartScenarios}
            activeKey={activeKey}
            height={260}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1.5">
              <LineSwatch color={NORMAL_COLOR} /> Normal (referans)
              {chartScenarios.length >= 2 && (
                <span className="inline-flex items-center gap-1.5 pist-crossfade ml-2">
                  <LineSwatch color="var(--scenario-combined)" width={2.5} /> Birlikte: seçili etkenler aynı anda
                </span>
              )}
            </span>
            <span>Kırmızı kesikli çizgi: kasa sıfır</span>
          </div>

          <div
            className="pt-3 flex flex-wrap items-center justify-between gap-3"
            style={{ borderTop: '1px solid var(--border-default)' }}
          >
            <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              {hasGap ? 'Açığa yetişen destek ve finansman seçenekleri hazır.' : 'Büyüme ve kurumsal satış seçeneklerine göz atın.'}
            </p>
            {onGoToMoneyMap && (
              <button
                type="button"
                onClick={onGoToMoneyMap}
                className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium hover:opacity-90"
                style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-control)', boxShadow: 'var(--shadow-sm)' }}
              >
                <span>Para haritasına geç</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </Card>

        {/* Sağ: 4 KPI kartı */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          {[
            <KpiCard
              key="gap"
              label="Nakit açığı tarihi"
              value={
                <span key={metrics.cash_gap_date ?? 'none'} className="pist-crossfade">
                  {metrics.cash_gap_date ? formatDateTR(metrics.cash_gap_date) : '180+ gün'}
                </span>
              }
              subtext={
                hasGap ? (
                  <>
                    İlk açık: <AnimatedNumber value={metrics.cash_gap_amount} format={formatCurrencyTR} />
                  </>
                ) : (
                  '180 günde açık yok'
                )
              }
              badgeText={hasGap ? 'Riskli' : 'Pozitif'}
              badgeVariant={hasGap ? 'negative' : 'positive'}
              onInfoClick={() => onOpenAuditTrail(auditTrails.cash_gap)}
              infoTitle="Nakit açığı nasıl hesaplandı?"
            />,
            <KpiCard
              key="burn"
              label="Net aylık yakım"
              value={<AnimatedNumber value={metrics.net_monthly_burn} format={formatCurrencyTR} />}
              subtext={
                <>
                  Gelir <AnimatedNumber value={metrics.monthly_revenue} format={formatCurrencyTR} /> · Gider{' '}
                  <AnimatedNumber value={metrics.monthly_burn} format={formatCurrencyTR} />
                </>
              }
              onInfoClick={() => onOpenAuditTrail(auditTrails.monthly_burn)}
              infoTitle="Net aylık yakım nasıl hesaplandı?"
            />,
            <KpiCard
              key="usd"
              label="Döviz gider oranı"
              value={<AnimatedNumber value={metrics.usd_expense_ratio} format={(v) => formatPercentTR(v)} />}
              subtext="Bulut, yapay zekâ ve SaaS gider payı"
              badgeText={metrics.usd_expense_ratio > 0.25 ? 'Yüksek' : 'Orta'}
              badgeVariant={metrics.usd_expense_ratio > 0.25 ? 'warning' : 'neutral'}
              onInfoClick={() => onOpenAuditTrail(auditTrails.usd_exposure)}
              infoTitle="Döviz gider oranı nasıl hesaplandı?"
            />,
            <KpiCard
              key="cash"
              label="Mevcut kasa"
              value={<AnimatedNumber value={metrics.current_balance} format={formatCurrencyTR} />}
              subtext={`Ekstre dönemi: ${metrics.data_period_days} gün`}
              onInfoClick={() => onOpenAuditTrail(auditTrails.runway)}
              infoTitle="Kasa nasıl hesaplandı?"
            />,
          ].map((card, i) => (
            <div key={i} className="pist-stagger flex [&>*]:flex-1" style={{ ['--i' as string]: i } as React.CSSProperties}>
              {card}
            </div>
          ))}
        </div>
      </div>

      {/* Kompakt ekstre + ürün kartı (veri varken küçülür) */}
      <Card padding="md" className="space-y-3">
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-8 w-8 flex items-center justify-center flex-shrink-0"
              style={{
                backgroundColor: 'var(--bg-page)',
                border: `1px ${isDragging ? 'dashed' : 'solid'} ${isDragging ? 'var(--text-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-control)',
                color: 'var(--text-primary)',
              }}
            >
              <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                {fileName ? fileName : 'Örnek banka ekstresi'}{' '}
                <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                  · {csvLineCount} satır
                </span>
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                Yalnızca bellekte işlendi; kaydedilmedi. Yeni dosyayı buraya sürükleyebilirsiniz.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label
              role="button"
              tabIndex={0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium cursor-pointer hover:bg-hoverbg"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Ekstreyi değiştir</span>
              <input type="file" accept=".csv,.txt" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
            </label>
            <button
              type="button"
              onClick={onAnalyze}
              disabled={isAnalyzing || !csvText.trim()}
              className="px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg disabled:opacity-40"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-control)' }}
            >
              {isAnalyzing ? 'Hesaplanıyor…' : 'Yeniden analiz et'}
            </button>
          </div>
        </div>

        <div className="pt-3 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-2 items-start" style={{ borderTop: '1px solid var(--border-default)' }}>
          <div className="space-y-1">
            <label htmlFor="pist-product-desc" className="block text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Ürününüz (tek cümle)
              <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                {' '}— destek ve kurumsal müşteri eşleştirmesi bu tanıma göre yapılır
              </span>
            </label>
            <input
              id="pist-product-desc"
              type="text"
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="Örn: B2B müşteri hizmetleri için yapay zekâ asistanı geliştiriyoruz"
              className="w-full px-3 py-1.5 text-[12px]"
              style={inputStyle}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            aria-expanded={showAdvanced}
            className="md:mt-5 inline-flex items-center gap-1 text-[12px] font-medium hover:underline underline-offset-2 whitespace-nowrap"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>Tahsilat ve şirket bilgileri</span>
            <ChevronDown className="h-3.5 w-3.5 pist-chevron" data-open={showAdvanced} strokeWidth={1.75} />
          </button>
        </div>

        <div className="pist-collapse" data-open={showAdvanced}>
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              <div className="space-y-1">
                <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Beklenen tahsilat tutarı (TL)</label>
                <input type="number" value={expectedReceivableAmount || ''} onChange={(e) => setExpectedReceivableAmount(Number(e.target.value))} placeholder="Örn: 125000" className="w-full px-3 py-1.5 text-[13px] tabular-nums" style={inputStyle} />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Beklenen tahsilat tarihi</label>
                <input type="date" value={expectedReceivableDate} onChange={(e) => setExpectedReceivableDate(e.target.value)} className="w-full px-3 py-1.5 text-[13px] tabular-nums" style={inputStyle} />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Kasaya ek nakit / sermaye (TL)</label>
                <input type="number" value={extraCash || ''} onChange={(e) => setExtraCash(Number(e.target.value))} placeholder="Örn: 50000" className="w-full px-3 py-1.5 text-[13px] tabular-nums" style={inputStyle} />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Şirket ünvanı (kurucu beyanı)</label>
                <input type="text" value={companyTitle} onChange={(e) => setCompanyTitle(e.target.value)} placeholder="Örn: Örnek Yapay Zekâ A.Ş." className="w-full px-3 py-1.5 text-[13px]" style={inputStyle} />
              </div>
              <div className="space-y-1">
                <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>VKN (kurucu beyanı)</label>
                <input type="text" value={taxIdVkn} onChange={(e) => setTaxIdVkn(e.target.value)} placeholder="Örn: 1234567890" className="w-full px-3 py-1.5 text-[13px] tabular-nums" style={inputStyle} />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex items-start gap-2 cursor-pointer text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={includeRunwayBand} onChange={(e) => setIncludeRunwayBand(e.target.checked)} className="mt-0.5 h-4 w-4" />
                  <span>Kurumlarla paylaşılan raporda nakit ömrü aralığını göster (varsayılan: gizli)</span>
                </label>
              </div>
            </div>
            <p className="text-[11px] pt-2" style={{ color: 'var(--text-muted)' }}>
              Bu alanlar değişince “Yeniden analiz et” ile güncelleyin.
            </p>
          </div>
        </div>
      </Card>

      {/* Varsayımlar ve ekstre satırları */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowAssumptions(!showAssumptions)}
            aria-expanded={showAssumptions}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline underline-offset-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>Hesap varsayımları ve veri uyarıları ({metrics.data_warnings.length + metrics.assumptions.length})</span>
            <ChevronDown className="h-3.5 w-3.5 pist-chevron" data-open={showAssumptions} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setShowTxnEditor(!showTxnEditor)}
            aria-expanded={showTxnEditor}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline underline-offset-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <span>Ekstre satırlarını incele ve düzelt ({transactions.length})</span>
            <ChevronDown className="h-3.5 w-3.5 pist-chevron" data-open={showTxnEditor} strokeWidth={1.75} />
          </button>
        </div>

        <div className="pist-collapse" data-open={showAssumptions}>
          <div>
            {assumptionsPanel.rendered && (
            <div className="px-4 py-3.5 space-y-2.5 text-[12px]" style={{ borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-page)' }}>
              {metrics.data_warnings.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold" style={{ color: 'var(--pill-negative-text)' }}>Veri uyarıları</div>
                  <ul className="list-disc pl-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {metrics.data_warnings.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                </div>
              )}
              <div className="space-y-1">
                <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>Hesap varsayımları</div>
                <ul className="list-disc pl-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {metrics.assumptions.map((a, idx) => <li key={idx}>{a}</li>)}
                </ul>
              </div>
            </div>
            )}
          </div>
        </div>

        <div className="pist-collapse" data-open={showTxnEditor && transactions.length > 0}>
          <div>
            {txnTable.rendered && (
            <div className="overflow-x-auto max-h-72 overflow-y-auto" style={{ borderTop: '1px solid var(--border-default)' }}>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-page)', borderBottom: '1px solid var(--border-default)' }}>
                    {['Tarih', 'Açıklama', 'Tutar', 'Kategori (düzeltilebilir)', 'Para birimi'].map((h, i) => (
                      <th key={h} className={`h-9 px-4 text-[12px] font-medium whitespace-nowrap ${i === 2 ? 'text-right' : ''}`} style={{ color: 'var(--text-muted)' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn) => (
                    <tr key={txn.id} className="h-10 hover:bg-hoverbg transition-colors" style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-surface)' }}>
                      <td className="px-4 text-[12px] tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {formatShortDateTR(txn.date)}
                      </td>
                      <td className="px-4 text-[13px] max-w-xs truncate" style={{ color: 'var(--text-primary)' }}>{txn.description}</td>
                      <td
                        className="px-4 text-[13px] font-medium tabular-nums text-right whitespace-nowrap"
                        style={{ color: txn.direction === 'in' ? 'var(--pill-positive-text)' : 'var(--text-primary)' }}
                      >
                        {txn.direction === 'in' ? '+' : '−'}
                        {formatCurrencyTR(txn.amount)}
                      </td>
                      <td className="px-4">
                        <select
                          value={txn.category}
                          onChange={(e) => onUpdateTransaction(txn.id, { category: e.target.value as Transaction['category'] })}
                          aria-label={`${txn.description} kategorisi`}
                          className="px-2 py-1 text-[12px]"
                          style={inputStyle}
                        >
                          <option value="musteri_geliri">Müşteri geliri</option>
                          <option value="yatirim_fonlama">Yatırım / fonlama</option>
                          <option value="maas">Maaş</option>
                          <option value="sgk_vergi">SGK ve vergi</option>
                          <option value="bulut_ai">Bulut ve yapay zekâ</option>
                          <option value="abonelik">Abonelik</option>
                          <option value="kira_ofis">Kira ve ofis</option>
                          <option value="diger">Diğer</option>
                        </select>
                      </td>
                      <td className="px-4">
                        <select
                          value={txn.currency_exposure}
                          onChange={(e) => onUpdateTransaction(txn.id, { currency_exposure: e.target.value as 'TRY' | 'USD' })}
                          aria-label={`${txn.description} para birimi`}
                          className="px-2 py-1 text-[12px]"
                          style={inputStyle}
                        >
                          <option value="TRY">TL</option>
                          <option value="USD">USD</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
