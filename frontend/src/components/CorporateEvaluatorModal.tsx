import React, { useState, useEffect } from 'react';
import { CorporateShowcase, ShowcaseVerifyResponse } from '../types';
import { verifyShowcase } from '../api';
import { Upload, Link2, Printer, Trash2, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { Card, KpiCard, Pill, PillVariant, Table, TableColumn } from './ui';
import { formatShortDateTR, SAFE_PRIVACY_NOTE } from '../utils/format';

interface EvaluatedEntry {
  id: string;
  showcase: CorporateShowcase;
  verification: ShowcaseVerifyResponse | null;
  verifying: boolean;
  error?: string;
}

interface CorporateEvaluatorModalProps {
  isOpen: boolean;
  initialShowcase: CorporateShowcase | null;
  currentShowcase?: CorporateShowcase | null;
  onClose: () => void;
}

export function decodeShowcaseFromHash(rawInput: string): CorporateShowcase | null {
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('{')) {
      return JSON.parse(trimmed) as CorporateShowcase;
    }
    const hashIdx = trimmed.indexOf('#showcase=');
    const encoded = hashIdx >= 0 ? trimmed.slice(hashIdx + '#showcase='.length) : trimmed;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    return JSON.parse(jsonStr) as CorporateShowcase;
  } catch {
    return null;
  }
}

export const CorporateEvaluatorModal: React.FC<CorporateEvaluatorModalProps> = ({
  isOpen,
  initialShowcase,
  currentShowcase,
}) => {
  const [entries, setEntries] = useState<EvaluatedEntry[]>([]);
  const [pasteInput, setPasteInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const addAndVerifyShowcase = async (showcase: CorporateShowcase) => {
    const entryId = `${showcase.signature?.slice(0, 12) || 'item'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setEntries((prev) => [
      ...prev,
      { id: entryId, showcase, verification: null, verifying: true },
    ]);

    try {
      const res = await verifyShowcase(showcase);
      setEntries((prev) =>
        prev.map((e) => (e.id === entryId ? { ...e, verification: res, verifying: false } : e))
      );
    } catch (err: any) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? { ...e, verifying: false, error: err?.message || 'Sunucu doğrulaması başarısız' }
            : e
        )
      );
    }
  };

  useEffect(() => {
    if (isOpen && initialShowcase) {
      const alreadyExists = entries.some((e) => e.showcase.signature === initialShowcase.signature);
      if (!alreadyExists) {
        addAndVerifyShowcase(initialShowcase);
      }
    }
  }, [isOpen, initialShowcase]);

  if (!isOpen) return null;

  const handleAddFromPaste = () => {
    setInputError(null);
    const parsed = decodeShowcaseFromHash(pasteInput);
    if (!parsed || !parsed.signature || !parsed.hygiene_tier) {
      setInputError('Geçerli bir #showcase linki veya .pist.json içeriği bulunamadı.');
      return;
    }
    addAndVerifyShowcase(parsed);
    setPasteInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputError(null);
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        const parsed = decodeShowcaseFromHash(text);
        if (parsed && parsed.signature && parsed.hygiene_tier) {
          addAndVerifyShowcase(parsed);
        } else {
          setInputError(`${file.name} dosyası geçerli bir Pist vitrin paketi değil.`);
        }
      };
      reader.readAsText(file);
    });
    e.target.value = '';
  };

  const handleRemove = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (expandedRowId === id) setExpandedRowId(null);
  };

  const verifiedCount = entries.filter((e) => e.verification?.is_valid).length;
  const tierACount = entries.filter((e) => e.showcase.hygiene_tier === 'Seviye A').length;

  const getTierVariant = (tier: CorporateShowcase['hygiene_tier']): PillVariant => {
    if (tier === 'Seviye A') return 'positive';
    if (tier === 'Seviye B') return 'warning';
    return 'negative';
  };

  const columns: TableColumn<EvaluatedEntry>[] = [
    {
      key: 'company',
      header: 'Şirket (kurucu beyanı)',
      render: (entry) => {
        const isOpen = expandedRowId === entry.id;
        return (
          <div className="flex items-center gap-2 min-w-[180px]">
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            )}
            <div>
              <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                {entry.showcase.company_title || 'Ünvan belirtilmedi'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {entry.showcase.tax_id_vkn ? (
                  <span className="font-mono">VKN {entry.showcase.tax_id_vkn} · </span>
                ) : null}
                {entry.showcase.identity_verification_note}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'verify',
      header: 'İmza ve süre',
      render: (entry) => {
        if (entry.verifying) {
          return <Pill variant="neutral">Doğrulanıyor...</Pill>;
        }
        if (entry.error) {
          return <Pill variant="negative">Hata</Pill>;
        }
        return (
          <div className="space-y-0.5">
            <Pill variant={entry.verification?.is_valid ? 'positive' : 'negative'}>
              {entry.verification?.is_valid
                ? 'İmza geçerli'
                : entry.verification?.is_expired
                ? 'Süresi dolmuş'
                : 'İmza geçersiz'}
            </Pill>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Son: {formatShortDateTR(entry.showcase.expires_at)}
            </div>
          </div>
        );
      },
    },
    {
      key: 'tier',
      header: 'Eksen 1 · Veri yeterliliği',
      render: (entry) => (
        <div className="space-y-0.5">
          <Pill variant={getTierVariant(entry.showcase.hygiene_tier)}>
            {entry.showcase.hygiene_tier}
          </Pill>
          {entry.showcase.late_sgk_payment_detected && (
            <div className="text-[11px]" style={{ color: 'var(--pill-negative-text)' }}>
              SGK gecikme notlu
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Eksen 2 · Doğrulama',
      render: (entry) => (
        <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
          {entry.showcase.verification_level}
        </span>
      ),
    },
    {
      key: 'coverage',
      header: 'SGK / müşteri / gün',
      render: (entry) => (
        <span className="text-[12px] tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {entry.showcase.distinct_sgk_months} ay · {entry.showcase.distinct_customer_count} müşteri · {entry.showcase.data_period_days}g
        </span>
      ),
    },
    {
      key: 'runway_band',
      header: 'İsteğe bağlı nakit ömrü bandı',
      render: (entry) => (
        <span className="text-[12px]" style={{ color: entry.showcase.optional_runway_band ? 'var(--text-primary)' : 'var(--text-muted)' }}>
          {entry.showcase.optional_runway_band || 'Gizli'}
        </span>
      ),
    },
    {
      key: 'remove',
      header: '',
      align: 'right',
      render: (entry) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleRemove(entry.id);
          }}
          className="p-1.5 rounded-md transition-colors hover:bg-hoverbg"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Listeden çıkar"
          title="Listeden çıkar"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Üst Başlık ve PDF Çıktısı */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Kurumsal değerlendirme
          </h1>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Girişimcilerin paylaştığı imzalı vitrin bağlantılarını veya doğrulama dosyalarını kontrol edin ve kıyaslayın.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          {currentShowcase && (
            <button
              type="button"
              onClick={() => addAndVerifyShowcase(currentShowcase)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Mevcut analizin vitrinini ekle</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>İç onay özeti (PDF)</span>
          </button>
        </div>
      </div>

      {/* 3 Kompakt Özet KPI Kartı (Trueform Accounts stili) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard
          label="Değerlendirilen tedarikçi"
          value={String(entries.length)}
          subtext="Bellek içi oturum listesi"
        />
        <KpiCard
          label="İmzası doğrulanan"
          value={String(verifiedCount)}
          badgeText={entries.length > 0 && verifiedCount === entries.length ? 'Tamamı geçerli' : undefined}
          badgeVariant="positive"
          subtext="Sunucu HMAC-SHA256 + 14 gün süre"
        />
        <KpiCard
          label="Seviye A veri yeterliliği"
          value={String(tierACount)}
          subtext="≥60 gün · ≥2 SGK ayı · ≥2 müşteri"
        />
      </div>

      {/* İmza Bütünlüğü ve Doğrulama Sınırı Açıklaması */}
      <Card padding="sm" className="text-[12px] leading-relaxed" style={{ backgroundColor: 'var(--bg-subtle)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Bu imza neyi doğrular:{' '}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              Belgenin üretildikten sonra değiştirilmediğini (kriptografik bütünlük) ve 14 günlük tazelik süresinde olduğunu doğrular.
            </span>
          </div>
          <div>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Neyi doğrulamaz:{' '}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              Yüklenen banka ekstresinin kaynağının doğruluğunu kanıtlamaz. <strong>Seviye 1: Kurucu Beyanı (CSV)</strong> bir ön eleme özetidir; resmi evrak teyidi sözleşme aşamasında ayrıca yapılmalıdır.
            </span>
          </div>
        </div>
      </Card>

      {/* Link Yapıştırma & Doğrulama Dosyası Yükleme Kartı */}
      <Card padding="md" className="space-y-2.5 no-print">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-8 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2
                className="h-3.5 w-3.5 absolute left-3 top-2.5"
                style={{ color: 'var(--text-muted)' }}
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder="Girişimin paylaştığı vitrin bağlantısını yapıştırın..."
                className="w-full pl-8 pr-3 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              />
            </div>
            <button
              type="button"
              onClick={handleAddFromPaste}
              className="px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              Ekle ve doğrula
            </button>
          </div>

          <div className="lg:col-span-4 flex items-center">
            <label
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors hover:bg-hoverbg"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Doğrulama dosyası yükle</span>
              <input
                type="file"
                accept=".json,.pist.json"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
        {inputError && (
          <p className="text-[12px]" style={{ color: 'var(--pill-negative-text)' }}>
            {inputError}
          </p>
        )}
      </Card>

      {/* Kıyaslama Tablosu (Genişletilebilir Satırlar) */}
      <Table
        columns={columns}
        rows={entries}
        rowKey={(e) => e.id}
        expandedRowId={expandedRowId}
        onRowClick={(e) => setExpandedRowId((prev) => (prev === e.id ? null : e.id))}
        emptyMessage="Henüz doğrulanmış girişim raporu eklenmedi. Yukarıdan vitrin bağlantısı yapıştırabilir, doğrulama dosyası yükleyebilir veya mevcut analizin vitrinini ekleyebilirsiniz."
        renderExpanded={(entry) => (
          <div className="space-y-2.5 pl-5 text-[12px]">
            {entry.verification && (
              <div className="font-medium" style={{ color: entry.verification.is_valid ? 'var(--pill-positive-text)' : 'var(--pill-negative-text)' }}>
                {entry.verification.status_label}
              </div>
            )}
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
                  Seviye ölçütleri
                </div>
                <ul className="list-disc list-inside space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {entry.showcase.tier_criteria.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
              <div
                className="p-2.5 space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Kriptografik özet ve gizlilik sınırı
                </div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {entry.showcase.signature_alg}: {entry.showcase.signature.slice(0, 28)}...
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>{SAFE_PRIVACY_NOTE}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {entry.showcase.solvency_disclaimer}
                </p>
              </div>
            </div>
          </div>
        )}
      />

      {/* Satın Alma & Hukuk Komitesi Yasal Notu */}
      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Satın alma ve hukuk komitesi notu: Bu tablo kurucu beyanına dayalı CSV özetlerinin bütünlük doğrulamasını gösterir. Likidite veya iflas etmeme garantisi değildir; sözleşme öncesinde resmi SGK hizmet dökümü, vergi levhası ve mali müşavir onaylı mizan ile teyit edilmelidir.
      </p>
    </div>
  );
};
