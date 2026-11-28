import React, { useState } from 'react';
import { MoneyMap, SupportItem, CorporateLead } from '../types';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { Card, Pill, PillVariant, Tabs, Table, TableColumn } from './ui';

interface MoneyMapSectionProps {
  moneyMap: MoneyMap;
  onSelectSupport: (item: SupportItem) => void;
  onSelectCorporate: (lead: CorporateLead) => void;
}

const SUPPORT_TYPE_LABEL: Record<SupportItem['type'], string> = {
  credit: 'Kredi',
  grant: 'Hibe',
  geri_odemeli_destek: 'Geri ödemeli destek',
  tax_relief: 'Teşvik',
  internal: 'İç kaldıraç',
};

export const MoneyMapSection: React.FC<MoneyMapSectionProps> = ({
  moneyMap,
  onSelectSupport,
  onSelectCorporate,
}) => {
  const isSupportsPriority = moneyMap.priority_side === 'supports';
  const [activeTab, setActiveTab] = useState<'supports' | 'corporates'>(
    isSupportsPriority ? 'supports' : 'corporates'
  );
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  const getFitVariant = (color: string): PillVariant => {
    if (color === 'emerald') return 'positive';
    if (color === 'amber') return 'warning';
    return 'neutral';
  };

  const supportColumns: TableColumn<SupportItem>[] = [
    {
      key: 'name',
      header: 'Program / seçenek',
      render: (item) => {
        const isOpen = expandedRowId === item.id;
        return (
          <div className="flex items-center gap-2 min-w-[200px]">
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            )}
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {item.name}
            </span>
          </div>
        );
      },
    },
    {
      key: 'type',
      header: 'Tür',
      render: (item) => <Pill variant="neutral">{SUPPORT_TYPE_LABEL[item.type] || item.type}</Pill>,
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
      header: 'Süre',
      render: (item) => (
        <span className="whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {item.timeline}
        </span>
      ),
    },
    {
      key: 'fit',
      header: 'Öncelik',
      render: (item) => <Pill variant={getFitVariant(item.fit_badge_color)}>{item.urgency_fit}</Pill>,
    },
    {
      key: 'action',
      header: 'Eylem',
      align: 'right',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectSupport(item);
          }}
          className="inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap hover:underline"
          style={{ color: 'var(--text-primary)' }}
        >
          <span>Hazırlık dosyasını aç</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  const corporateColumns: TableColumn<CorporateLead>[] = [
    {
      key: 'company',
      header: 'Kurum',
      render: (lead) => {
        const isOpen = expandedRowId === lead.id;
        return (
          <div className="flex items-center gap-2 min-w-[170px]">
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            )}
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {lead.company_name}
            </span>
          </div>
        );
      },
    },
    {
      key: 'industry',
      header: 'Sektör',
      render: (lead) => (
        <span style={{ color: 'var(--text-secondary)' }}>{lead.industry}</span>
      ),
    },
    {
      key: 'signal',
      header: 'Sinyal kaynağı',
      render: (lead) => (
        <Pill variant={lead.is_verified_source ? 'positive' : 'neutral'}>
          {lead.is_verified_source
            ? `Kamuya açık${lead.accessed_at ? ` · ${lead.accessed_at}` : ''}`
            : 'Örnek sinyal (prototip)'}
        </Pill>
      ),
    },
    {
      key: 'cycle',
      header: 'Satış döngüsü',
      render: (lead) => (
        <span className="tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {lead.sales_cycle_estimate}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Eylem',
      align: 'right',
      render: (lead) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectCorporate(lead);
          }}
          className="inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap hover:underline"
          style={{ color: 'var(--text-primary)' }}
        >
          <span>Mesaj ve vitrin hazırla</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Üst Özet Kartı */}
      <Card padding="md" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h1
              className="text-[17px] font-semibold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Para haritası
            </h1>
            <Pill variant={isSupportsPriority ? 'warning' : 'positive'}>
              {isSupportsPriority ? 'Öncelik: Destekler ve iç kaldıraçlar' : 'Öncelik: Kurumsal büyüme'}
            </Pill>
          </div>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Detayları görmek için herhangi bir satıra tıklayın
          </span>
        </div>
        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {moneyMap.ranking_reason}
        </p>
      </Card>

      {/* Sekmeler (Metin sekmesi + sayı rozeti) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeId={activeTab}
          onChange={(id) => {
            setActiveTab(id as 'supports' | 'corporates');
            setExpandedRowId(null);
          }}
          items={[
            {
              id: 'supports',
              label: 'Destekler ve iç kaldıraçlar',
              count: moneyMap.supports.length,
            },
            {
              id: 'corporates',
              label: 'Kurumsal müşteriler',
              count: moneyMap.corporates.length,
            },
          ]}
        />
      </div>

      {/* Kompakt Tablo (Destekler veya Kurumsal Müşteriler) */}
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
                    Maliyet takası:{' '}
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
                      : 'Örnek sinyal (prototip)'}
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
                    Eşleşme gerekçesi ve hedef departman
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{lead.match_reason}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Hedef birim (kişi adı içermez): {lead.contact_role_target}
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

      {/* Görünür Yasal Çekince */}
      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Prototip: gerçek bir satın alma niyeti göstermez. Destek seçenekleri karar destek amaçlıdır; finansal tavsiye veya kredi aracılığı değildir.
      </p>
    </div>
  );
};
