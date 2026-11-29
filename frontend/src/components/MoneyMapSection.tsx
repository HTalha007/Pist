import React, { useEffect, useMemo, useState } from 'react';
import { MoneyMap, SupportItem, CorporateLead, FinancialMetrics } from '../types';
import { ArrowRight, ChevronDown, Lock, Sparkles } from 'lucide-react';
import { Card, LegalNote, PageHeader, Pill, PillVariant, Tabs } from './ui';
import { formatCurrencyTR, formatDateTR, formatMonthsTR } from '../utils/format';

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
  credit: 'Kısa sürede nakit sağlayan, geri ödemeli işletme finansmanı.',
  grant: 'Geri ödemesiz kamu Ar-Ge veya ihracat desteği.',
  geri_odemeli_destek: 'Faizsiz veya düşük maliyetli, uzun vadeli geri ödemeli kamu desteği.',
  tax_relief: 'Bordro, SGK veya vergi kalemlerinde doğrudan nakit tasarrufu.',
  internal: 'Dış finansmana gitmeden tahsilat ve gider tarafında hemen uygulanabilen adım.',
};

type SupportFilter = 'all' | 'quick' | 'grants' | 'credit';

const FILTERS: { id: SupportFilter; label: string; match: (s: SupportItem) => boolean }[] = [
  { id: 'all', label: 'Tümü', match: () => true },
  { id: 'quick', label: 'Hızlı çözümler', match: (s) => s.type === 'internal' },
  {
    id: 'grants',
    label: 'Hibe ve destekler',
    match: (s) => s.type === 'grant' || s.type === 'geri_odemeli_destek' || s.type === 'tax_relief',
  },
  { id: 'credit', label: 'Kredi', match: (s) => s.type === 'credit' },
];

const fitVariant = (color: string): PillVariant => {
  if (color === 'emerald') return 'positive';
  if (color === 'amber') return 'warning';
  return 'neutral';
};

/** "Yaklaşık 3–4 ay (sonraki çağrı Ocak 2027 öngörülüyor, tahmini)" -> ana metin + parantez içi not */
const splitNote = (text: string): [string, string | null] => {
  const idx = text.indexOf('(');
  if (idx <= 0) return [text, null];
  return [text.slice(0, idx).trim(), text.slice(idx + 1).replace(/\)\s*$/, '').trim()];
};

const shortName = (name: string) => name.split('(')[0].trim();

/** Liste girişinde hafif sıralı (35ms) animasyon */
const staggered = (i: number, node: React.ReactElement) => (
  <div key={node.key ?? i} className="pist-stagger" style={{ ['--i' as string]: i } as React.CSSProperties}>
    {node}
  </div>
);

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
  const [filter, setFilter] = useState<SupportFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showReason, setShowReason] = useState(false);

  useEffect(() => {
    if (moneyMap) {
      setActiveTab(moneyMap.priority_side === 'supports' ? 'supports' : 'corporates');
      setExpandedId(null);
    }
  }, [moneyMap?.priority_side]);

  const supports = moneyMap?.supports ?? [];
  // Motorun "açığa yetişir" (emerald) işaretlediği seçenekler, motor sırası korunarak
  const fitting = useMemo(() => supports.filter((s) => s.fit_badge_color === 'emerald'), [supports]);
  const recommendedIds = useMemo(() => new Set(fitting.slice(0, 3).map((s) => s.id)), [fitting]);

  if (!moneyMap) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Para haritası"
          subtitle="Nakit açığınıza yetişen destek, finansman ve kurumsal satış seçenekleri."
        />
        <Card padding="lg" className="text-center py-12 space-y-4 pist-fade-in">
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Önce banka ekstrenizi analiz edelim
            </h2>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Nakit açığı tarihiniz hesaplandığında, o tarihe yetişen seçenekler burada aciliyet sırasıyla listelenir.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onLoadDemo && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="pist-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                <span>Örnek ekstreyle dene</span>
              </button>
            )}
            {onGoToCockpit && (
              <button
                type="button"
                onClick={onGoToCockpit}
                className="pist-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium hover:bg-hoverbg"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                Kendi ekstremi yükle
              </button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  const hasGap = !!(metrics && metrics.cash_gap_date && metrics.cash_gap_amount > 0);
  const recommendedFirst = fitting[0] || supports[0] || null;
  const recommendedCorporate = moneyMap.corporates[0] || null;

  const headline = hasGap
    ? `${formatDateTR(metrics!.cash_gap_date)} tarihinde ${formatCurrencyTR(metrics!.cash_gap_amount)} nakit açığı öngörülüyor.`
    : 'Önümüzdeki 180 günde nakit açığı görünmüyor.';

  const subline = isSupportsPriority
    ? `${fitting.length} seçenek bu tarihe yetişebilir. Kurumsal satış ortalama 4–6 ay sürdüğü için önce hızlı sonuç veren kaynakları başlatın, satış görüşmelerini paralel yürütün.`
    : 'Nakit ömrünüz rahat; kurumsal satışa ve büyümeye odaklanabilirsiniz. Destek seçenekleri ikinci sekmede.';

  const reasonText = moneyMap.ranking_reason.replace(/\s*\(Karar destek bilgisidir;[^)]*\)\s*$/, '').trim();

  const activeFilter = FILTERS.find((f) => f.id === filter)!;
  const filtered = supports.filter(activeFilter.match);
  const showRecommendedGroup = filter === 'all' && recommendedIds.size > 0;
  const recommendedList = showRecommendedGroup ? filtered.filter((s) => recommendedIds.has(s.id)) : [];
  const otherList = showRecommendedGroup ? filtered.filter((s) => !recommendedIds.has(s.id)) : filtered;

  const toggle = (id: string) => setExpandedId((prev) => (prev === id ? null : id));

  const supportsTab = { id: 'supports', label: 'Destek ve finansman', count: supports.length };
  const corporatesTab = { id: 'corporates', label: 'Kurumsal müşteriler', count: moneyMap.corporates.length };

  const renderSupportCard = (item: SupportItem, recommended: boolean) => {
    const isOpen = expandedId === item.id;
    const [timeMain, timeNote] = splitNote(item.timeline);
    const [amountMain, amountNote] = splitNote(item.amount_label);
    return (
      <Card key={item.id} padding="none" className="pist-hover-card overflow-hidden">
        <div className="p-4 grid gap-x-5 gap-y-3 grid-cols-1 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] items-start">
          {/* Ad + tür */}
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-start gap-2">
              <h3 className="text-[14px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                {item.name}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span title={SUPPORT_TYPE_HELP[item.type]}>
                <Pill variant="neutral">{SUPPORT_TYPE_LABEL[item.type] || item.type}</Pill>
              </span>
              {recommended && <Pill variant="positive">Önerilen</Pill>}
              {item.requires_kvkk_consent && (
                <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Lock className="h-3 w-3" strokeWidth={1.75} />
                  Açık rıza ile paylaşılır
                </span>
              )}
            </div>
          </div>

          {/* Ne sağlar */}
          <div className="min-w-0">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Ne sağlar</div>
            <div className="text-[13px] font-medium leading-snug mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {amountMain}
            </div>
            {amountNote && (
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{amountNote}</div>
            )}
          </div>

          {/* Ne kadar sürer + açığa yetişme */}
          <div className="min-w-0 space-y-1.5">
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Ne kadar sürer</div>
              <div className="text-[13px] leading-snug mt-0.5" style={{ color: 'var(--text-primary)' }}>{timeMain}</div>
              {timeNote && (
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{timeNote}</div>
              )}
            </div>
            <Pill variant={fitVariant(item.fit_badge_color)}>{item.urgency_fit}</Pill>
          </div>

          {/* Tek birincil aksiyon */}
          <div className="flex md:col-span-3 lg:col-span-1 items-center lg:flex-col lg:items-end justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectSupport(item)}
              className="pist-press inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium whitespace-nowrap hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: `1px solid ${recommended ? 'var(--border-strong)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-control)',
              }}
            >
              <span>Başvuru adımları</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline underline-offset-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>{isOpen ? 'Şartları gizle' : 'Maliyet ve şartlar'}</span>
              <ChevronDown
                className="h-3.5 w-3.5 pist-chevron"
                style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
                strokeWidth={1.75}
              />
            </button>
          </div>
        </div>

        <div className="pist-collapse" data-open={isOpen} aria-hidden={!isOpen}>
          <div>
          <div
            className="px-4 py-3.5 space-y-2.5 text-[12px]"
            style={{ backgroundColor: 'var(--bg-page)', borderTop: '1px solid var(--border-default)' }}
          >
            <p style={{ color: 'var(--text-secondary)' }}>{item.description}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="p-2.5" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                <div className="font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Maliyet</div>
                <div style={{ color: 'var(--text-secondary)' }}>{item.tradeoff_cost || '—'}</div>
              </div>
              <div className="p-2.5" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                <div className="font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Şartlar</div>
                <div style={{ color: 'var(--text-secondary)' }}>{item.tradeoff_requirement || '—'}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Sağlayan: {item.provider}
              </span>
              {item.source_url && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-medium hover:underline underline-offset-2 whitespace-nowrap"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Resmi program kaynağı ↗
                </a>
              )}
            </div>
          </div>
          </div>
        </div>
      </Card>
    );
  };

  const renderCorporateCard = (lead: CorporateLead, index: number) => {
    const isOpen = expandedId === lead.id;
    const primary = !isSupportsPriority && index === 0;
    return (
      <Card key={lead.id} padding="none" className="pist-hover-card overflow-hidden">
        <div className="p-4 grid gap-x-5 gap-y-3 grid-cols-1 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-start">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
              {lead.company_name}
            </h3>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{lead.industry}</div>
          </div>
          <div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>İhtiyaç sinyali</div>
            <div className="mt-1">
              <Pill variant={lead.is_verified_source ? 'positive' : 'neutral'}>
                {lead.is_verified_source ? 'Kamuya açık kaynak' : 'Örnek sinyal'}
              </Pill>
            </div>
          </div>
          <div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Satış süresi</div>
            <div className="text-[13px] mt-0.5" style={{ color: 'var(--text-primary)' }}>{lead.sales_cycle_estimate}</div>
          </div>
          <div className="flex md:flex-col items-center md:items-end justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectCorporate(lead)}
              className="pist-press inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium whitespace-nowrap hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: `1px solid ${primary ? 'var(--border-strong)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-control)',
              }}
            >
              <span>Tanışma mesajı hazırla</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => toggle(lead.id)}
              aria-expanded={isOpen}
              className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline underline-offset-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>{isOpen ? 'Gizle' : 'Neden eşleşti?'}</span>
              <ChevronDown
                className="h-3.5 w-3.5 pist-chevron"
                style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
                strokeWidth={1.75}
              />
            </button>
          </div>
        </div>
        <div className="pist-collapse" data-open={isOpen} aria-hidden={!isOpen}>
          <div>
          <div
            className="px-4 py-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[12px]"
            style={{ backgroundColor: 'var(--bg-page)', borderTop: '1px solid var(--border-default)' }}
          >
            <div>
              <div className="font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Gözlenen ihtiyaç</div>
              <p style={{ color: 'var(--text-secondary)' }}>{lead.signal_summary}</p>
            </div>
            <div>
              <div className="font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Neden sizinle eşleşti</div>
              <p style={{ color: 'var(--text-secondary)' }}>{lead.match_reason}</p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Hedef birim: {lead.contact_role_target}</p>
            </div>
          </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Para haritası"
        subtitle="Nakit açığınıza yetişen destek, finansman ve kurumsal satış seçenekleri — aciliyete göre sıralı."
      />

      {/* Ana mesaj + tek birincil aksiyon */}
      <Card padding="lg" className="space-y-4 pist-fade-in">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <Pill variant={isSupportsPriority ? (hasGap ? 'negative' : 'warning') : 'positive'}>
              {isSupportsPriority ? 'Önce kısa vadeli kaynaklar' : 'Büyümeye odaklanın'}
            </Pill>
            <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-tight leading-snug tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {headline}
            </h2>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {subline}{' '}
              <button
                type="button"
                onClick={() => setShowReason((v) => !v)}
                aria-expanded={showReason}
                className="font-medium hover:underline underline-offset-2"
                style={{ color: 'var(--text-primary)' }}
              >
                {showReason ? 'Gerekçeyi gizle' : 'Sıralama nasıl yapıldı?'}
              </button>
            </p>
            {showReason && (
              <p className="text-[12px] leading-relaxed pist-fade-in" style={{ color: 'var(--text-muted)' }}>
                {reasonText}
              </p>
            )}
          </div>

          {(isSupportsPriority ? recommendedFirst : recommendedCorporate) && (
            <button
              type="button"
              onClick={() =>
                isSupportsPriority && recommendedFirst
                  ? onSelectSupport(recommendedFirst)
                  : recommendedCorporate && onSelectCorporate(recommendedCorporate)
              }
              className="pist-press self-start inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-medium hover:opacity-90 flex-shrink-0"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderRadius: 'var(--radius-control)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span>
                İlk adım:{' '}
                {isSupportsPriority && recommendedFirst
                  ? shortName(recommendedFirst.name)
                  : `${recommendedCorporate?.company_name} ile tanışma`}
              </span>
              <ArrowRight className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {metrics && (
          <dl className="grid grid-cols-3 gap-3 pt-3.5" style={{ borderTop: '1px solid var(--border-default)' }}>
            <div className="min-w-0">
              <dt className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Nakit ömrü</dt>
              <dd className="text-[18px] sm:text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {formatMonthsTR(metrics.runway_months)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px]" style={{ color: 'var(--text-muted)' }}>İlk açık</dt>
              <dd className="text-[18px] sm:text-[20px] font-semibold tabular-nums mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
                {hasGap ? formatCurrencyTR(metrics.cash_gap_amount) : 'Yok'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Açığa yetişen</dt>
              <dd className="text-[18px] sm:text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {fitting.length} / {supports.length}
              </dd>
            </div>
          </dl>
        )}
      </Card>

      {/* Sekmeler */}
      <Tabs
        activeId={activeTab}
        onChange={(id) => {
          setActiveTab(id as 'supports' | 'corporates');
          setExpandedId(null);
        }}
        items={isSupportsPriority ? [supportsTab, corporatesTab] : [corporatesTab, supportsTab]}
      />

      {activeTab === 'supports' ? (
        <div key={`supports-${filter}`} className="space-y-3 pist-crossfade">
          {/* Filtre çipleri */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Seçenek türü filtresi">
            {FILTERS.map((f) => {
              const count = supports.filter(f.match).length;
              if (f.id !== 'all' && count === 0) return null;
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(f.id);
                    setExpandedId(null);
                  }}
                  className="pist-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
                  style={{
                    backgroundColor: active ? 'var(--text-primary)' : 'var(--bg-surface)',
                    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'var(--text-primary)' : 'var(--border-default)'}`,
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <span>{f.label}</span>
                  <span className="tabular-nums" style={{ opacity: 0.7 }}>{count}</span>
                </button>
              );
            })}
          </div>

          {recommendedList.length > 0 && (
            <section className="space-y-2" aria-label="Önerilen seçenekler">
              <h3 className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Önerilen — açığa yetişenlerden ilk {recommendedList.length} adım
              </h3>
              <div className="space-y-2">{recommendedList.map((s, i) => staggered(i, renderSupportCard(s, true)))}</div>
            </section>
          )}

          {otherList.length > 0 && (
            <section className="space-y-2" aria-label="Diğer seçenekler">
              {recommendedList.length > 0 && (
                <h3 className="text-[12px] font-semibold pt-1" style={{ color: 'var(--text-secondary)' }}>
                  Diğer seçenekler
                </h3>
              )}
              <div className="space-y-2">
                {otherList.map((s, i) => staggered(recommendedList.length + i, renderSupportCard(s, false)))}
              </div>
            </section>
          )}

          {filtered.length === 0 && (
            <Card padding="md" className="text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Bu türde seçenek bulunmuyor.
            </Card>
          )}
        </div>
      ) : (
        <div key="corporates" className="space-y-2 pist-crossfade">
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Kamuya açık ihtiyaç sinyallerine göre ürününüzle örtüşen kurumlar. Satış ortalama 4–6 ay sürdüğü için ilk temasları şimdiden başlatın.
          </p>
          {moneyMap.corporates.map((lead, i) => staggered(i, renderCorporateCard(lead, i)))}
        </div>
      )}

      <LegalNote
        summary="Karar destek bilgisidir; finansal tavsiye, kredi aracılığı veya satın alma taahhüdü değildir."
        detail="Destek ve finansman seçenekleri resmi program bilgilerinden derlenmiştir; güncel şartlar ilgili kurumda teyit edilmelidir. Kurumsal eşleşmeler örnek ihtiyaç sinyallerine dayanır ve gerçek bir satın alma niyeti göstermez."
      />
    </div>
  );
};
