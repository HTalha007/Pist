import React, { useState } from 'react';
import {
  Upload,
  ChevronDown,
  ChevronUp,
  Info,
  ArrowRight,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  FinancialMetrics,
  AuditTrails,
  ProjectionPoint,
  AuditTrail,
  ScenarioType,
  Transaction,
} from '../types';
import { Card, KpiCard, Pill, Segmented, SegmentedOption } from './ui';
import { formatCurrencyTR, formatDateTR, formatShortDateTR } from '../utils/format';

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
  auditTrails: AuditTrails | null;
  projectionSeries: ProjectionPoint[];
  activeScenarios: ScenarioType[];
  onToggleScenario: (scenario: ScenarioType) => void;
  isSimulating: boolean;
  onOpenAuditTrail: (trail: AuditTrail) => void;
  onGoToMoneyMap?: () => void;
}

const PRIMARY_SCENARIOS: SegmentedOption<ScenarioType>[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'inflation', label: 'Enflasyonist' },
  { id: 'usd_plus_25', label: 'USD +%25' },
];

const EXTRA_SCENARIOS: SegmentedOption<ScenarioType>[] = [
  { id: 'lose_top_customer', label: 'Ana müşteri kaybı' },
  { id: 'collection_delay_30d', label: 'Tahsilat +30 gün' },
];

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
  auditTrails,
  projectionSeries,
  activeScenarios,
  onToggleScenario,
  isSimulating,
  onOpenAuditTrail,
  onGoToMoneyMap,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [showTxnEditor, setShowTxnEditor] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvText(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvText(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const formatTR = formatCurrencyTR;

  const runwayPillVariant =
    !metrics || metrics.runway_months === null
      ? 'positive'
      : metrics.runway_months < 3.0
      ? 'negative'
      : metrics.runway_months < 5.5
      ? 'warning'
      : 'positive';

  const runwayRangeText =
    metrics &&
    metrics.runway_months !== null &&
    metrics.runway_pessimistic !== undefined &&
    metrics.runway_optimistic !== undefined
      ? `${metrics.runway_pessimistic !== null ? metrics.runway_pessimistic.toFixed(1) : '∞'} – ${
          metrics.runway_optimistic !== null ? `${metrics.runway_optimistic.toFixed(1)} ay` : '∞'
        }`
      : null;

  const csvLineCount = csvText.trim() ? csvText.trim().split('\n').length : 0;

  return (
    <div className="space-y-4">
      {/* İlk Açılış Yükleniyor İskeleti (Layout shift önler) */}
      {!metrics && isAnalyzing && (
        <Card padding="lg" className="py-10 text-center space-y-2">
          <div className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
            Ekstre analiz ediliyor...
          </div>
          <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            180 günlük nakit projeksiyonu ve aciliyet sıralaması hazırlanıyor.
          </div>
        </Card>
      )}

      {/* 1. ANA KOKPİT GRID: SOLDA GENİŞ GRAFİK KARTI + SAĞDA 4 YIĞILMIŞ EŞİT KPI KARTI */}
      {metrics && auditTrails && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* Sol Geniş Ana Kart (8 kolon) */}
          <Card padding="lg" className="lg:col-span-8 flex flex-col justify-between gap-4">
            {/* Kart Üst Başlık & Senaryo Seçicileri */}
            <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="text-[12px] font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    180 günlük nakit projeksiyonu · Nakit ömrü (Runway)
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuditTrail(auditTrails.runway)}
                    title="Nakit ömrü hesaplama izini görüntüle"
                    aria-label="Nakit ömrü hesaplama izini görüntüle"
                    className="inline-flex items-center justify-center p-1.5 rounded-full hover:bg-hoverbg transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  {isSimulating && (
                    <Pill variant="neutral">Hesaplanıyor...</Pill>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <h1
                    className="text-[30px] font-semibold tracking-tight tabular-nums leading-none"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {metrics.runway_months !== null
                      ? `${metrics.runway_months.toFixed(1)} ay`
                      : 'Nakit pozitif'}
                  </h1>
                  {runwayRangeText && (
                    <Pill variant={runwayPillVariant}>
                      Aralık: {runwayRangeText}
                    </Pill>
                  )}
                  {metrics.runway_months === null && (
                    <Pill variant="positive">Gelir ≥ Gider</Pill>
                  )}
                </div>

                <p className="text-[12px] pt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {metrics.cash_gap_date
                    ? `Ödeme takvimi çakışmalarıyla ${formatDateTR(metrics.cash_gap_date)} tarihinde ${formatTR(metrics.cash_gap_amount)} nakit açığı öngörülüyor.`
                    : '180 günlük simülasyonda kasa bakiyesi pozitif bölgede kalıyor.'}
                </p>
              </div>

              {/* Senaryo Kontrolleri (Sağ Üst) */}
              <div className="flex flex-col sm:items-end gap-1.5">
                <Segmented
                  options={PRIMARY_SCENARIOS}
                  selected={activeScenarios}
                  onToggle={onToggleScenario}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {EXTRA_SCENARIOS.map((opt) => {
                    const isActive = activeScenarios.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onToggleScenario(opt.id)}
                        className="px-2.5 py-1 text-[11px] font-medium transition-colors"
                        style={{
                          backgroundColor: isActive
                            ? 'var(--btn-primary-bg)'
                            : 'var(--bg-surface)',
                          color: isActive
                            ? 'var(--btn-primary-text)'
                            : 'var(--text-secondary)',
                          border: isActive
                            ? '1px solid var(--btn-primary-bg)'
                            : '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Trueform Siyah Çizgili Grafik (Dolu Siyah Noktalar, Kesikli Gri Yatay Kılavuzlar) */}
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={projectionSeries}
                  margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="trueformAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#111111" stopOpacity={0.07} />
                      <stop offset="100%" stopColor="#111111" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--chart-grid)"
                  />
                  <XAxis
                    dataKey="date"
                    stroke="var(--chart-axis)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(d: string) => {
                      const parts = d.split('-');
                      return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : d;
                    }}
                  />
                  <YAxis
                    stroke="var(--chart-axis)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)} B`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const pt = payload[0].payload as ProjectionPoint;
                        return (
                          <div
                            className="px-3 py-2 text-[12px] space-y-0.5"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-default)',
                              borderRadius: 'var(--radius-control)',
                              boxShadow: 'var(--shadow-sm)',
                            }}
                          >
                            <div
                              className="text-[11px] tabular-nums"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {formatDateTR(pt.date)}
                            </div>
                            <div className="font-semibold tabular-nums">
                              {formatTR(pt.balance)}
                            </div>
                            {pt.label && (
                              <div
                                className="text-[11px]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {pt.label}
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine
                    y={0}
                    stroke="var(--chart-zero-line)"
                    strokeDasharray="4 4"
                    strokeWidth={1}
                  />
                  <Area
                    type="linear"
                    dataKey="balance"
                    stroke="var(--chart-line)"
                    strokeWidth={1.6}
                    fillOpacity={1}
                    fill="url(#trueformAreaFill)"
                    dot={{ r: 2.5, fill: '#111111', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#111111', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Grafik Altı Tek Satır Uyarı & Para Haritası Geçişi */}
            <div
              className="pt-3 flex flex-wrap items-center justify-between gap-2"
              style={{ borderTop: '1px solid var(--border-default)' }}
            >
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                {metrics.cash_gap_date ? (
                  <>
                    <Pill variant="negative">Nakit açığı</Pill>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }} className="tabular-nums">
                        {formatDateTR(metrics.cash_gap_date)}
                      </strong>{' '}
                      tarihinde{' '}
                      <strong style={{ color: 'var(--text-primary)' }} className="tabular-nums">
                        {formatTR(metrics.cash_gap_amount)}
                      </strong>{' '}
                      ilk açık öngörülüyor.
                    </span>
                  </>
                ) : (
                  <>
                    <Pill variant="positive">180+ gün pozitif</Pill>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Seçili senaryoda nakit açığı tespit edilmedi.
                    </span>
                  </>
                )}
              </div>

              {onGoToMoneyMap && (
                <button
                  type="button"
                  onClick={onGoToMoneyMap}
                  className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Para haritasına geç</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </Card>

          {/* Sağ Yığılmış 4 Eşit Yükseklikli KPI Kartı (4 kolon) */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <KpiCard
              label="Nakit açığı tarihi"
              value={metrics.cash_gap_date ? formatDateTR(metrics.cash_gap_date) : '180+ gün'}
              subtext={
                metrics.cash_gap_amount > 0
                  ? `İlk açık: ${formatTR(metrics.cash_gap_amount)}`
                  : '180 günde açık yok'
              }
              badgeText={metrics.cash_gap_amount > 0 ? 'Riskli' : 'Pozitif'}
              badgeVariant={metrics.cash_gap_amount > 0 ? 'negative' : 'positive'}
              onInfoClick={() => onOpenAuditTrail(auditTrails.cash_gap)}
              infoTitle="Nakit açığı hesaplama izi"
            />

            <KpiCard
              label="Net aylık yakım"
              value={formatTR(metrics.net_monthly_burn)}
              subtext={`Gelir ${formatTR(metrics.monthly_revenue)} · Gider ${formatTR(metrics.monthly_burn)}`}
              onInfoClick={() => onOpenAuditTrail(auditTrails.monthly_burn)}
              infoTitle="Net aylık yakım hesaplama izi"
            />

            <KpiCard
              label="Döviz gider oranı"
              value={`%${(metrics.usd_expense_ratio * 100).toFixed(1)}`}
              subtext="Bulut, AI ve SaaS gider payı"
              badgeText={metrics.usd_expense_ratio > 0.25 ? 'Yüksek' : 'Orta'}
              badgeVariant={metrics.usd_expense_ratio > 0.25 ? 'warning' : 'neutral'}
              onInfoClick={() => onOpenAuditTrail(auditTrails.usd_exposure)}
              infoTitle="Döviz gider oranı hesaplama izi"
            />

            <KpiCard
              label="Mevcut kasa"
              value={formatTR(metrics.current_balance)}
              subtext={`Kapsanan veri dönemi: ${metrics.data_period_days} gün`}
              onInfoClick={() => onOpenAuditTrail(auditTrails.runway)}
              infoTitle="Kasa ve runway hesaplama izi"
            />
          </div>
        </div>
      )}

      {/* 2. EKSTRE YÜKLEME & ÜRÜN TANIMI (2 KOMPAKT KART) */}
      <div id="pist-upload-card" className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Ekstre Yükleme Kartı */}
        <Card padding="md" className="lg:col-span-7 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              className="text-[14px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Banka ekstresi (CSV)
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLoadDemo}
                disabled={isLoadingDemo}
                className="px-2.5 py-1 text-[12px] font-medium transition-colors hover:bg-hoverbg disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {isLoadingDemo ? 'Yükleniyor…' : 'Örnek veriyi yükle'}
              </button>
              <button
                type="button"
                onClick={onAnalyze}
                disabled={isAnalyzing || !csvText.trim()}
                className="px-3 py-1 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {isAnalyzing ? 'Hesaplanıyor...' : 'Analiz et'}
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="relative flex items-center justify-between gap-3 px-4 py-4 cursor-pointer transition-colors hover:bg-hoverbg"
            style={{
              backgroundColor: 'var(--bg-page)',
              border: '1px dashed var(--border-strong)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              title="Banka ekstresi CSV dosyası seç"
            />
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-9 w-9 flex items-center justify-center flex-shrink-0"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p
                  className="text-[13px] font-medium truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {fileName
                    ? `Yüklendi: ${fileName}`
                    : csvLineCount > 0
                    ? `Ekstre hazır (${csvLineCount} satır)`
                    : 'Banka ekstresi CSV dosyasını sürükleyin veya seçin'}
                </p>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  Bellek içinde işlenir; diske veya veritabanına kaydedilmez.
                </p>
              </div>
            </div>
            <Upload
              className="h-4 w-4 flex-shrink-0"
              style={{ color: 'var(--text-muted)' }}
              strokeWidth={1.75}
            />
          </div>
        </Card>

        {/* Ne Yapıyorsunuz? & Opsiyonel Alanlar Kartı */}
        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="pist-product-desc"
              className="text-[14px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Ne yapıyorsunuz?
            </label>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Tahsilat ve şirket bilgileri</span>
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>

          <textarea
            id="pist-product-desc"
            rows={2}
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            placeholder="Örn: B2B müşteri hizmetleri için yapay zekâ asistanı geliştiriyoruz..."
            className="w-full px-3 py-2 text-[12px] resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
            style={{
              backgroundColor: 'var(--bg-page)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          />
        </Card>
      </div>

      {/* Genişletilebilir Tahsilat, Ek Nakit & Kurucu Beyanı Kimlik Alanları */}
      {showAdvanced && (
        <Card padding="md">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="space-y-1">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Beklenen tahsilat tutarı (TL)
              </label>
              <input
                type="number"
                value={expectedReceivableAmount || ''}
                onChange={(e) => setExpectedReceivableAmount(Number(e.target.value))}
                placeholder="Örn: 125000"
                className="w-full px-3 py-1.5 text-[13px] tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Beklenen tahsilat tarihi
              </label>
              <input
                type="date"
                value={expectedReceivableDate}
                onChange={(e) => setExpectedReceivableDate(e.target.value)}
                className="w-full px-3 py-1.5 text-[13px] tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Kasaya ek nakit / sermaye (TL)
              </label>
              <input
                type="number"
                value={extraCash || ''}
                onChange={(e) => setExtraCash(Number(e.target.value))}
                placeholder="Örn: 50000"
                className="w-full px-3 py-1.5 text-[13px] tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Şirket ünvanı (kurucu beyanı)
              </label>
              <input
                type="text"
                value={companyTitle}
                onChange={(e) => setCompanyTitle(e.target.value)}
                placeholder="Örn: Örnek Yapay Zekâ A.Ş."
                className="w-full px-3 py-1.5 text-[13px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                VKN (kurucu beyanı)
              </label>
              <input
                type="text"
                value={taxIdVkn}
                onChange={(e) => setTaxIdVkn(e.target.value)}
                placeholder="Örn: 1234567890"
                className="w-full px-3 py-1.5 text-[13px] font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
            </div>
            <div className="flex items-end pb-1.5">
              <label
                className="flex items-start gap-2 cursor-pointer text-[12px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <input
                  type="checkbox"
                  checked={includeRunwayBand}
                  onChange={(e) => setIncludeRunwayBand(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span>Kurumsal vitrinde baz runway bandını paylaş (varsayılan gizli)</span>
              </label>
            </div>
          </div>
        </Card>
      )}

      {/* 3. MODEL VARSAYIMLARI & EKSTRE SATIRI İNCELEME/DÜZELTME */}
      {metrics && (
        <Card padding="none" className="overflow-hidden">
          <div
            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={() => setShowAssumptions(!showAssumptions)}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>
                Model varsayımları ve veri uyarıları ({metrics.data_warnings.length + metrics.assumptions.length})
              </span>
              {showAssumptions ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowTxnEditor(!showTxnEditor)}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              <span>Ekstre satırlarını incele ve düzelt ({transactions.length} satır)</span>
              {showTxnEditor ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {showAssumptions && (
            <div
              className="px-4 py-3.5 space-y-2.5 text-[12px]"
              style={{
                borderTop: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-page)',
              }}
            >
              {metrics.data_warnings.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold" style={{ color: 'var(--pill-negative-text)' }}>
                    Veri uyarıları
                  </div>
                  <ul className="list-disc list-inside space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {metrics.data_warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="space-y-1">
                <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Açık model varsayımları
                </div>
                <ul className="list-disc list-inside space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {metrics.assumptions.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {showTxnEditor && transactions.length > 0 && (
            <div
              className="overflow-x-auto max-h-72 overflow-y-auto"
              style={{ borderTop: '1px solid var(--border-default)' }}
            >
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr
                    style={{
                      backgroundColor: 'var(--bg-page)',
                      borderBottom: '1px solid var(--border-default)',
                    }}
                  >
                    <th className="h-9 px-4 text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Tarih
                    </th>
                    <th className="h-9 px-4 text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Açıklama
                    </th>
                    <th className="h-9 px-4 text-[12px] font-medium text-right" style={{ color: 'var(--text-muted)' }}>
                      Tutar
                    </th>
                    <th className="h-9 px-4 text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Kategori (düzeltilebilir)
                    </th>
                    <th className="h-9 px-4 text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Kur
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn) => (
                    <tr
                      key={txn.id}
                      className="h-10 hover:bg-hoverbg transition-colors"
                      style={{
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <td
                        className="px-4 text-[12px] tabular-nums whitespace-nowrap"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {formatShortDateTR(txn.date)}
                      </td>
                      <td
                        className="px-4 text-[13px] max-w-xs truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {txn.description}
                      </td>
                      <td
                        className="px-4 text-[13px] font-medium tabular-nums text-right whitespace-nowrap"
                        style={{
                          color:
                            txn.direction === 'in'
                              ? 'var(--pill-positive-text)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {txn.direction === 'in' ? '+' : '-'}
                        {formatTR(txn.amount)}
                      </td>
                      <td className="px-4">
                        <select
                          value={txn.category}
                          onChange={(e) =>
                            onUpdateTransaction(txn.id, {
                              category: e.target.value as Transaction['category'],
                            })
                          }
                          className="px-2 py-1 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                          style={{
                            backgroundColor: 'var(--bg-page)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          <option value="musteri_geliri">Müşteri geliri</option>
                          <option value="yatirim_fonlama">Yatırım / fonlama</option>
                          <option value="maas">Maaş</option>
                          <option value="sgk_vergi">SGK ve vergi</option>
                          <option value="bulut_ai">Bulut ve AI</option>
                          <option value="abonelik">Abonelik</option>
                          <option value="kira_ofis">Kira ve ofis</option>
                          <option value="diger">Diğer</option>
                        </select>
                      </td>
                      <td className="px-4">
                        <select
                          value={txn.currency_exposure}
                          onChange={(e) =>
                            onUpdateTransaction(txn.id, {
                              currency_exposure: e.target.value as 'TRY' | 'USD',
                            })
                          }
                          className="px-2 py-1 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                          style={{
                            backgroundColor: 'var(--bg-page)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          <option value="TRY">TRY</option>
                          <option value="USD">USD</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
