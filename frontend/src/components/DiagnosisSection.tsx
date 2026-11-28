import React, { useState } from 'react';
import {
  UploadCloud,
  PlusCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  FileCode2,
  Sliders,
} from 'lucide-react';
import {
  FinancialMetrics,
  AuditTrails,
  ProjectionPoint,
  AuditTrail,
} from '../types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';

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
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onLoadDemo: () => void;
  // Teşhis ve Stres Testi durumları
  metrics: FinancialMetrics | null;
  auditTrails: AuditTrails | null;
  projectionSeries: ProjectionPoint[];
  fxScenario: 'normal' | 'inflation' | 'usd_plus_25';
  onFxChange: (scenario: 'normal' | 'inflation' | 'usd_plus_25') => void;
  isSimulating: boolean;
  onOpenAuditTrail: (trail: AuditTrail) => void;
}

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
  onAnalyze,
  isAnalyzing,
  onLoadDemo,
  metrics,
  auditTrails,
  projectionSeries,
  fxScenario,
  onFxChange,
  isSimulating,
  onOpenAuditTrail,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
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

  const formatTR = (val: number) => `${Math.round(val).toLocaleString('tr-TR')} TL`;

  const runwayBadgeColor =
    metrics && metrics.runway_months < 3.0
      ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
      : metrics && metrics.runway_months < 5.5
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
      : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';

  const gapPoint = metrics && metrics.cash_gap_date
    ? projectionSeries.find((p) => p.is_gap_point || p.date === metrics.cash_gap_date)
    : null;

  return (
    <section className="space-y-6">
      {/* 1. GİRİŞ KARTI */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="flex items-center justify-center h-6 w-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xs border border-emerald-500/30">
              1
            </span>
            <h2 className="text-base font-bold text-white tracking-wide">
              TEŞHİS — Ekstre Yükle & Kasa Röntgeni
            </h2>
          </div>
          <span className="text-xs text-slate-400">Sıfır form · Kayıt yok · Anonim</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* CSV Drop Alanı */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="lg:col-span-7 border-2 border-dashed border-slate-700 hover:border-emerald-500/50 rounded-xl p-5 bg-slate-950/40 flex flex-col items-center justify-center text-center transition-colors cursor-pointer relative group"
          >
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <UploadCloud className="h-9 w-9 text-slate-400 group-hover:text-emerald-400 transition-colors mb-2" />
            <p className="text-sm font-medium text-slate-200">
              {fileName ? (
                <span className="text-emerald-400 font-semibold">{fileName}</span>
              ) : csvText ? (
                <span className="text-emerald-400 font-semibold">
                  CSV Ekstresi Hazır ({csvText.split('\n').length} satır)
                </span>
              ) : (
                'Banka ekstresi CSV dosyasını sürükleyin veya seçin'
              )}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Tüm standart banka ekstre CSV'leri ve anonimleştirilmiş CSV ile uyumludur
            </p>
          </div>

          {/* Girişim Tanımı & Opsiyoneller */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Ne yapıyorsunuz? <span className="text-slate-500 font-normal">(Destek & Müşteri Eşleşmesi İçin)</span>
              </label>
              <textarea
                rows={3}
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                placeholder="Örn: B2B müşteri hizmetleri için yapay zeka sesli/yazılı asistanı geliştiriyoruz..."
                className="w-full text-xs bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-xs font-medium text-slate-400 hover:text-emerald-400 flex items-center space-x-1 transition-colors"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Beklenen Tahsilat / Ek Nakit</span>
                {showAdvanced ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>

              <button
                type="button"
                onClick={onLoadDemo}
                className="text-xs text-emerald-400/80 hover:text-emerald-400 underline transition-colors"
              >
                Örnek veriyi yükle
              </button>
            </div>
          </div>
        </div>

        {/* Genişletilebilir Opsiyonel Satır */}
        {showAdvanced && (
          <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/60 p-3.5 rounded-xl">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Beklenen Tahsilat Tutarı (TL)</label>
              <input
                type="number"
                value={expectedReceivableAmount || ''}
                onChange={(e) => setExpectedReceivableAmount(Number(e.target.value))}
                placeholder="Örn: 125000"
                className="w-full text-xs tabular-nums bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Beklenen Tahsilat Tarihi</label>
              <input
                type="date"
                value={expectedReceivableDate}
                onChange={(e) => setExpectedReceivableDate(e.target.value)}
                className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">Kasaya Ek Nakit / Sermaye (TL)</label>
              <input
                type="number"
                value={extraCash || ''}
                onChange={(e) => setExtraCash(Number(e.target.value))}
                placeholder="Örn: 50000"
                className="w-full text-xs tabular-nums bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {/* Analiz Et Butonu */}
        <div className="mt-5 flex justify-end">
          <button
            onClick={onAnalyze}
            disabled={isAnalyzing || !csvText.trim()}
            className="flex items-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <span>Para Haritası Hesaplanıyor...</span>
            ) : (
              <>
                <span>Para Haritasını Çıkar</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. TEŞHİS SONUCU & BÜTÜNLEŞİK STRES TESTİ */}
      {metrics && auditTrails && (
        <div className="space-y-4 animate-in fade-in duration-300">
          {/* Büyük Teşhis Cümlesi */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 h-40 w-40 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
              {metrics.cash_gap_date ? (
                <>
                  <span className="text-amber-400 font-mono">{metrics.runway_months.toFixed(1)} ay</span> ömrün var.{' '}
                  <span className="text-rose-400">{metrics.cash_gap_date}</span> tarihinde{' '}
                  <span className="text-rose-400 font-mono underline decoration-rose-500/50">
                    {formatTR(metrics.cash_gap_amount)}
                  </span>{' '}
                  nakit açığın çıkacak.
                </>
              ) : (
                <>
                  Kasa <span className="text-emerald-400 font-mono">180+ gün</span> pozitif seyrediyor.{' '}
                  <span className="text-slate-300">Net nakit ömrün {metrics.runway_months.toFixed(1)} ay.</span>
                </>
              )}
            </h1>
            <p className="text-xs text-slate-400 mt-2">
              Banka ekstresi, SGK/Vergi ve bulut giderlerinin takvim çakışmalarıyla deterministik olarak hesaplanmıştır.
            </p>
          </div>

          {/* 4 KPI Kartı */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Kart 1: Runway */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 relative group hover:border-slate-700 transition-all shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Nakit Ömrü (Runway)</span>
                </span>
                <button
                  onClick={() => onOpenAuditTrail(auditTrails.runway)}
                  title="Hesaplama İzini Gör"
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors flex items-center space-x-1 text-[11px]"
                >
                  <FileCode2 className="h-3 w-3" />
                  <span className="hidden group-hover:inline text-[10px]">İz</span>
                </button>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-white tabular-nums">{metrics.runway_months.toFixed(1)}</span>
                <span className="text-sm font-semibold text-slate-400">Ay</span>
              </div>
              <div className="mt-2.5">
                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${runwayBadgeColor}`}>
                  Kasa: {formatTR(metrics.current_balance)}
                </span>
              </div>
            </div>

            {/* Kart 2: Kesin Nakit Açığı */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 relative group hover:border-slate-700 transition-all shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                  <span>Kesin Nakit Açığı</span>
                </span>
                <button
                  onClick={() => onOpenAuditTrail(auditTrails.cash_gap)}
                  title="Hesaplama İzini Gör"
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors flex items-center space-x-1 text-[11px]"
                >
                  <FileCode2 className="h-3 w-3" />
                  <span className="hidden group-hover:inline text-[10px]">İz</span>
                </button>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-white tabular-nums tracking-tight">
                  {metrics.cash_gap_date || 'Güvenli (180+ gün)'}
                </span>
              </div>
              <div className="mt-2.5">
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30">
                  {metrics.cash_gap_amount > 0 ? `Açık: -${formatTR(metrics.cash_gap_amount)}` : 'Sıfır Açık Riski'}
                </span>
              </div>
            </div>

            {/* Kart 3: Net Aylık Yakım */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 relative group hover:border-slate-700 transition-all shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
                  <TrendingDown className="h-3.5 w-3.5 text-slate-400" />
                  <span>Net Aylık Yakım</span>
                </span>
                <button
                  onClick={() => onOpenAuditTrail(auditTrails.monthly_burn)}
                  title="Hesaplama İzini Gör"
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors flex items-center space-x-1 text-[11px]"
                >
                  <FileCode2 className="h-3 w-3" />
                  <span className="hidden group-hover:inline text-[10px]">İz</span>
                </button>
              </div>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-black text-white tabular-nums">{formatTR(metrics.net_monthly_burn)}</span>
                <span className="text-xs font-semibold text-slate-400">/ay</span>
              </div>
              <div className="mt-2.5 text-[11px] text-slate-400 truncate">
                Müşteri: <span className="text-emerald-400 font-semibold">{formatTR(metrics.monthly_revenue)}</span> | Gider: {formatTR(metrics.monthly_burn)}
              </div>
            </div>

            {/* Kart 4: Döviz Gider Oranı */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 relative group hover:border-slate-700 transition-all shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center space-x-1.5">
                  <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                  <span>Döviz Gider Oranı</span>
                </span>
                <button
                  onClick={() => onOpenAuditTrail(auditTrails.usd_exposure)}
                  title="Hesaplama İzini Gör"
                  className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors flex items-center space-x-1 text-[11px]"
                >
                  <FileCode2 className="h-3 w-3" />
                  <span className="hidden group-hover:inline text-[10px]">İz</span>
                </button>
              </div>
              <div className="flex items-baseline space-x-1">
                <span className="text-3xl font-black text-white tabular-nums">
                  %{(metrics.usd_expense_ratio * 100).toFixed(1)}
                </span>
              </div>
              <div className="mt-2.5 text-[11px] text-slate-400">
                OpenAI, AWS & SaaS harcamaları
              </div>
            </div>
          </div>

          {/* BÜTÜNLEŞİK KUR ŞOKU ŞALTERİ & 180 GÜNLÜK PROJEKSİYON GRAFİĞİ */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg backdrop-blur-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
                  <span>180 Günlük Dinamik Nakit Projeksiyonu</span>
                  {isSimulating && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  )}
                </h3>
                <p className="text-xs text-slate-400">Maaş, SGK/Vergi ve tahsilat takvimine göre canlı nakit eğrisi</p>
              </div>

              {/* Kur Şoku Şalteri (Yalnızca 3 Konum) */}
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-400 font-semibold flex items-center space-x-1">
                  <Sliders className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Kur Şoku:</span>
                </span>
                <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onFxChange('normal')}
                    className={`py-1 px-2.5 rounded-lg transition-all text-center ${
                      fxScenario === 'normal'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => onFxChange('inflation')}
                    className={`py-1 px-2.5 rounded-lg transition-all text-center ${
                      fxScenario === 'inflation'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Enflasyonist
                  </button>
                  <button
                    type="button"
                    onClick={() => onFxChange('usd_plus_25')}
                    className={`py-1 px-2.5 rounded-lg transition-all text-center ${
                      fxScenario === 'usd_plus_25'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    USD +%25
                  </button>
                </div>
              </div>
            </div>

            {/* Recharts Area Grafiği */}
            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={projectionSeries} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(d: string) => {
                      const parts = d.split('-');
                      return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : d;
                    }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as ProjectionPoint;
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg shadow-xl text-xs space-y-1">
                            <p className="font-bold text-slate-300">{data.date}</p>
                            <p
                              className={`font-mono font-black text-sm ${
                                data.balance < 0 ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {formatTR(data.balance)}
                            </p>
                            {data.label && (
                              <p className="text-[11px] text-amber-300 font-medium border-t border-slate-800 pt-1">
                                📌 {data.label}
                              </p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={0} stroke="#f43f5e" strokeDasharray="4 4" strokeWidth={1.5} />
                  {gapPoint && (
                    <ReferenceDot
                      x={gapPoint.date}
                      y={gapPoint.balance}
                      r={6}
                      fill="#f43f5e"
                      stroke="#fff"
                      strokeWidth={2}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#balanceGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {metrics.cash_gap_date && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center justify-between">
                <span>
                  ⚠️ <strong>{metrics.cash_gap_date}</strong> tarihinde kasanız sıfırın altına iniyor. Tepe açık:{' '}
                  <strong className="font-mono">-{formatTR(metrics.cash_gap_amount)}</strong>.
                </span>
                <span className="text-[11px] bg-rose-500 text-white font-bold px-2 py-0.5 rounded">
                  Kritik Açık
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
