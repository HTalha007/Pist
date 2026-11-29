import React, { useEffect, useState } from 'react';
import { MoneyMap, SupportItem, CorporateLead, FinancialMetrics } from '../types';
import { ArrowRight, ChevronDown, ChevronRight, Info, Sparkles } from 'lucide-react';
import { Card, Pill, PillVariant, Tabs, Table, TableColumn } from './ui';
import { formatCurrencyTR, formatDateTR } from '../utils/format';

interface MoneyMapSectionProps {
  moneyMap: MoneyMap | null;
  metrics?: FinancialMetrics | null;
  onSelectSupport: (item: SupportItem) => void;
  onSelectCorporate: (lead: CorporateLead) => void;
  onLoadDemo?: () => void;
  onGoToCockpit?: () => void;
}

const SUPPORT_TYPE_LABEL: Record<SupportItem['type'], string> = {
  credit: 'Kredi',
  grant: 'Hibe',
  geri_odemeli_destek: 'Geri ödemeli destek',
  tax_relief: 'Vergi / SGK teşviki',
  internal: 'İç önlem',
};

const SUPPORT_TYPE_HELP: Record<SupportItem['type'], string> = {
  credit: 'Kısa sürede nakit sağlayan geri ödemeli işletme finansmanı',
  grant: 'Geri ödemesiz kamu Ar-Ge veya ihracat desteği',
  geri_odemeli_destek: 'Faizsiz veya düşük maliyetli, uzun vadeli geri ödemeli kamu desteği',
  tax_relief: 'Bordro, SGK veya vergi kalemlerinde doğrudan nakit tasarrufu',
  internal: 'Dış finansmana gitmeden gider ve tahsilat tarafında hemen uygulanabilen adım',
};

export const MoneyMapSection: React.FC<MoneyMapSectionProps> = ({
  moneyMap,
  metrics,
  onSelectSupport,
  onSelectCorporate,
  onLoadDemo,
  onGoToCockpit,
}) => {
  const isSupportsPriority = moneyMap ? moneyMap.priority_side === 'supports' : true;
  const [activeTab, setActiveTab] = useState<'supports' | 'corporates'>(
    isSupportsPriority ? 'supports' : 'corporates'
  );
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [showJargonGuide, setShowJargonGuide] = useState<boolean>(false);

  useEffect(() => {
    if (moneyMap) {
      setActiveTab(moneyMap.priority_side === 'supports' ? 'supports' : 'corporates');
      setExpandedRowId(null);
    }
  }, [moneyMap?.priority_side]);

  // Boş Durum (Henüz analiz yapılmadıysa kullanıcıyı yönlendirir)
  if (!moneyMap) {
    return (
      <Card padding="lg" className="text-center py-12 space-y-4">
        <div className="max-w-md mx-auto space-y-1.5">
          <h1 className="text-[17px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Para Haritası için önce ekstre analizi gerekiyor
          </h1>
          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Banka ekstrenizden kalan nakit ömrünüzü ve nakit açığı tarihinizi hesapladıktan sonra, açığa yetişen destekleri ve kurumsal satış fırsatlarını burada öncelik sırasıyla göreceksiniz.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onLoadDemo && (
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              <span>Örnek ekstreyle hemen dene</span>
            </button>
          )}
          {onGoToCockpit && (
            <button
              type="button"
              onClick={onGoToCockpit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium transition-colors hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <span>Kokpite dön</span>
            </button>
          )}
        </div>
      </Card>
    );
  }

  const toggleExpand = (id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  const getFitVariant = (color: string): PillVariant => {
    if (color === 'emerald') return 'positive';
    if (color === 'amber') return 'warning';
    return 'neutral';
  };

  // Önerilen ilk birincil aksiyon (Hero Primary CTA)
  const recommendedSupport =
    moneyMap.supports.find((s) => s.fit_badge_color === 'emerald') || moneyMap.supports[0] || null;
  const recommendedCorporate = moneyMap.corporates[0] || null;

  const fastFitCount = moneyMap.supports.filter(
    (s) => s.fit_badge_color === 'emerald' || s.fit_badge_color === 'amber'
  ).length;

  const runwayDisplay = metrics
    ? metrics.runway_months !== null
      ? `${metrics.runway_months.toFixed(1)} ay`
      : 'Nakit pozitif'
    : '—';

  const gapDisplay = metrics
    ? metrics.cash_gap_date && metrics.cash_gap_amount > 0
      ? formatCurrencyTR(metrics.cash_gap_amount)
      : 'Açık yok'
    : '—';

  const gapSubtext = metrics
    ? metrics.cash_gap_date && metrics.cash_gap_amount > 0
      ? `${formatDateTR(metrics.cash_gap_date)} tarihinde ilk açık`
      : '180 günlük projeksiyonda pozitif'
    : 'Kalan süreye göre sıralı';

  const heroHeadline = isSupportsPriority
    ? metrics && metrics.runway_months !== null && metrics.cash_gap_amount > 0
      ? `${metrics.runway_months.toFixed(1)} ay nakit ömrünüz var — önce kısa vadeli kaynaklarla ${formatCurrencyTR(metrics.cash_gap_amount)} açığı kapatın.`
      : 'Önce kısa vadeli destek ve iç önlemlerle nakit güvenliği sağlayın.'
    : 'Nakit ömrünüz rahat — kurumsal satış ve büyümeye odaklanabilirsiniz.';

  // Masaüstü için ferah 5 sütunlu Destek tablosu (Tür rozeti ismin altında)
  const supportColumns: TableColumn<SupportItem>[] = [
    {
      key: 'name',
      header: 'Seçenek ve tür',
      render: (item) => {
        const isOpen = expandedRowId === item.id;
        return (
          <div className="flex items-start gap-2 min-w-[220px] py-0.5">
            <span className="mt-0.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </span>
            <div className="space-y-1 min-w-0">
              <div className="font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
                {item.name}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Pill variant="neutral">{SUPPORT_TYPE_LABEL[item.type] || item.type}</Pill>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {SUPPORT_TYPE_HELP[item.type]}
                </span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Tutar / etki',
      render: (item) => (
        <span className="tabular-nums font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
          {item.amount_label}
        </span>
      ),
    },
    {
      key: 'timeline',
      header: 'Tahmini süre',
      render: (item) => (
        <span className="whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {item.timeline}
        </span>
      ),
    },
    {
      key: 'fit',
      header: 'Açığa uyum',
      render: (item) => <Pill variant={getFitVariant(item.fit_badge_color)}>{item.urgency_fit}</Pill>,
    },
    {
      key: 'action',
      header: 'Sonraki adım',
      align: 'right',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectSupport(item);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors hover:bg-hoverbg"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <span>Hazırlık dosyası</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  const corporateColumns: TableColumn<CorporateLead>[] = [
    {
      key: 'company',
      header: 'Hedef kurum ve sektör',
      render: (lead) => {
        const isOpen = expandedRowId === lead.id;
        return (
          <div className="flex items-start gap-2 min-w-[200px] py-0.5">
            <span className="mt-0.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </span>
            <div className="space-y-0.5 min-w-0">
              <div className="font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
                {lead.company_name}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {lead.industry}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'signal',
      header: 'İhtiyaç sinyali',
      render: (lead) => (
        <Pill variant={lead.is_verified_source ? 'positive' : 'neutral'}>
          {lead.is_verified_source
            ? `Kamuya açık${lead.accessed_at ? ` · ${lead.accessed_at}` : ''}`
            : 'Örnek sinyal'}
        </Pill>
      ),
    },
    {
      key: 'cycle',
      header: 'Satış süresi',
      render: (lead) => (
        <span className="tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {lead.sales_cycle_estimate}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Sonraki adım',
      align: 'right',
      render: (lead) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectCorporate(lead);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors hover:bg-hoverbg"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <span>Mesaj ve vitrin</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. HERO KARAR KARTI: Tek Ana Mesaj + 3 Net Metrik + 1 Belirgin Birincil Aksiyon */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Pill variant={isSupportsPriority ? 'warning' : 'positive'}>
                {isSupportsPriority
                  ? 'Önerilen sıra: Önce kısa vadeli destekler'
                  : 'Önerilen sıra: Kurumsal büyüme'}
              </Pill>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Kalan nakit ömrünüze göre otomatik sıralandı
              </span>
            </div>

            <h1
              className="text-[20px] sm:text-[22px] font-semibold tracking-tight leading-snug"
              style={{ color: 'var(--text-primary)' }}
            >
              {heroHeadline}
            </h1>

            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {moneyMap.ranking_reason}
            </p>
          </div>

          {/* Belirgin Birincil Aksiyon (Önerilen İlk Adım) */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 flex-shrink-0">
            {isSupportsPriority && recommendedSupport ? (
              <button
                type="button"
                onClick={() => onSelectSupport(recommendedSupport)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-medium transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <span>İlk adım: {recommendedSupport.name.split('(')[0].trim()}</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
              </button>
            ) : recommendedCorporate ? (
              <button
                type="button"
                onClick={() => onSelectCorporate(recommendedCorporate)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-medium transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <span>İlk adım: {recommendedCorporate.company_name} ile görüşme hazırla</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setShowJargonGuide((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1 text-[11px] font-medium hover:underline py-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{showJargonGuide ? 'Terim açıklamasını gizle' : 'Finans terimleri ne anlama gelir?'}</span>
            </button>
          </div>
        </div>

        {/* 3 Sade Özet Sayı */}
        {metrics && (
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3.5"
            style={{ borderTop: '1px solid var(--border-default)' }}
          >
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Nakit ömrü (Runway)
              </div>
              <div
                className="text-[20px] font-semibold tabular-nums mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                {runwayDisplay}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Mevcut kasa ve aylık yakıma göre
              </div>
            </div>

            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Kapatılacak ilk açık
              </div>
              <div
                className="text-[20px] font-semibold tabular-nums mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                {gapDisplay}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {gapSubtext}
              </div>
            </div>

            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Öncelikli eylem seçeneği
              </div>
              <div
                className="text-[20px] font-semibold tabular-nums mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                {fastFitCount} kaynak · {moneyMap.corporates.length} kurum
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Hemen harekete geçilebilecek seçenekler
              </div>
            </div>
          </div>
        )}

        {/* Açılır Kısa Terim Rehberi */}
        {showJargonGuide && (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-3 text-[12px]"
            style={{
              backgroundColor: 'var(--bg-page)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                İç önlem (kaldıraç):{' '}
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                Kredi veya hibe beklemeden tahsilatı hızlandırma ve gider optimizasyonu.
              </span>
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Geri ödemeli destek:{' '}
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                KOSGEB gibi kurumların uzun vadeli, faizsiz veya düşük maliyetli finansmanı.
              </span>
            </div>
            <div>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Satış süresi:{' '}
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                Kurumsal bir firmayla ilk görüşmeden ilk tahsilata kadar geçen tahmini süre.
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* 2. SIRALI SEKMELER */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Tabs
          activeId={activeTab}
          onChange={(id) => {
            setActiveTab(id as 'supports' | 'corporates');
            setExpandedRowId(null);
          }}
          items={[
            {
              id: 'supports',
              label: isSupportsPriority
                ? '1. Kısa vadeli finansman ve destekler (Öncelikli)'
                : 'Kısa vadeli finansman ve destekler',
              count: moneyMap.supports.length,
            },
            {
              id: 'corporates',
              label: !isSupportsPriority
                ? '1. Kurumsal satış fırsatları (Öncelikli)'
                : '2. Kurumsal satış fırsatları (Paralel başlatın)',
              count: moneyMap.corporates.length,
            },
          ]}
        />
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Maliyet ve şart detayları için satıra tıklayın
        </span>
      </div>

      {/* 3. MASAÜSTÜ TABLO (md ve üstü) */}
      <div className="hidden md:block">
        {activeTab === 'supports' ? (
          <Table
            columns={supportColumns}
            rows={moneyMap.supports}
            rowKey={(item) => item.id}
            expandedRowId={expandedRowId}
            onRowClick={(item) => toggleExpand(item.id)}
            renderExpanded={(item) => (
              <div className="space-y-2.5 pl-5 text-[12px]">
                <p style={{ color: 'var(--text-secondary)' }}>{item.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div
                    className="p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Maliyet ve yükümlülük:{' '}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.tradeoff_cost}</span>
                  </div>
                  <div
                    className="p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Şart ve uygunluk:{' '}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.tradeoff_requirement}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {item.disclaimer}
                  </p>
                  {item.source_url && (
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[11px] font-medium hover:underline whitespace-nowrap"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Resmi program kaynağı ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          />
        ) : (
          <Table
            columns={corporateColumns}
            rows={moneyMap.corporates}
            rowKey={(lead) => lead.id}
            expandedRowId={expandedRowId}
            onRowClick={(lead) => toggleExpand(lead.id)}
            renderExpanded={(lead) => (
              <div className="space-y-2.5 pl-5 text-[12px]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div
                    className="p-2.5 space-y-1"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {lead.is_verified_source
                        ? `Kamuya açık kaynaktan${lead.accessed_at ? ` (${lead.accessed_at})` : ''}`
                        : 'Örnek ihtiyaç sinyali'}
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>{lead.signal_summary}</p>
                  </div>
                  <div
                    className="p-2.5 space-y-1"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Eşleşme gerekçesi ve hedef birim
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>{lead.match_reason}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Hedef birim: {lead.contact_role_target}
                    </p>
                  </div>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {lead.prototype_notice}
                </p>
              </div>
            )}
          />
        )}
      </div>

      {/* 4. MOBİL / DAR EKRAN KART DÜZENİ (<768px — taşma olmadan) */}
      <div className="md:hidden space-y-2.5">
        {activeTab === 'supports'
          ? moneyMap.supports.map((item) => {
              const isOpen = expandedRowId === item.id;
              return (
                <Card key={item.id} padding="md" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-[14px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                        {item.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Pill variant="neutral">{SUPPORT_TYPE_LABEL[item.type] || item.type}</Pill>
                        <Pill variant={getFitVariant(item.fit_badge_color)}>{item.urgency_fit}</Pill>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[12px] pt-1">
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {item.amount_label}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.timeline}</span>
                  </div>

                  {isOpen && (
                    <div
                      className="pt-2.5 space-y-2 text-[12px]"
                      style={{ borderTop: '1px solid var(--border-default)' }}
                    >
                      <p style={{ color: 'var(--text-secondary)' }}>{item.description}</p>
                      <p style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Maliyet:</strong> {item.tradeoff_cost}
                      </p>
                      <p style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Şart:</strong> {item.tradeoff_requirement}
                      </p>
                      {item.source_url && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-[11px] font-medium hover:underline"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          Resmi program kaynağı ↗
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="text-[12px] font-medium hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {isOpen ? 'Detayı gizle' : 'Şartları gör'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSupport(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                        borderRadius: 'var(--radius-control)',
                      }}
                    >
                      <span>Hazırlık dosyası</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </Card>
              );
            })
          : moneyMap.corporates.map((lead) => {
              const isOpen = expandedRowId === lead.id;
              return (
                <Card key={lead.id} padding="md" className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {lead.company_name}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                      <span style={{ color: 'var(--text-secondary)' }}>{lead.industry}</span>
                      <span>·</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {lead.sales_cycle_estimate}
                      </span>
                    </div>
                  </div>

                  {isOpen && (
                    <div
                      className="pt-2.5 space-y-1.5 text-[12px]"
                      style={{ borderTop: '1px solid var(--border-default)' }}
                    >
                      <p style={{ color: 'var(--text-secondary)' }}>{lead.signal_summary}</p>
                      <p style={{ color: 'var(--text-secondary)' }}>{lead.match_reason}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Hedef birim: {lead.contact_role_target}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleExpand(lead.id)}
                      className="text-[12px] font-medium hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {isOpen ? 'Detayı gizle' : 'Eşleşme detayı'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCorporate(lead)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                        borderRadius: 'var(--radius-control)',
                      }}
                    >
                      <span>Mesaj ve vitrin</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </Card>
              );
            })}
      </div>

      {/* Görünür Yasal Çekince */}
      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Kurumsal eşleşmeler karar destek amaçlıdır ve gerçek bir satın alma taahhüdü göstermez. Destek seçenekleri bilgilendirme amaçlıdır; finansal tavsiye veya kredi aracılığı değildir.
      </p>
    </div>
  );
};
