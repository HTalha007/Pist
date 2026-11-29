import React, { useState, useEffect } from 'react';
import { CorporateShowcase, ShowcaseVerifyResponse } from '../types';
import { fetchDirectory, verifyShowcase } from '../api';
import { Upload, Link2, Printer, Trash2, ChevronDown, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { Card, LegalNote, PageHeader, Pill, PillVariant, Table, TableColumn } from './ui';
import { formatDateTR, SAFE_PRIVACY_NOTE, TIER_HELP, tierLabel, verificationLabel } from '../utils/format';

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
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [showTrustDetail, setShowTrustDetail] = useState(false);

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

  const hasSignature = (sig: string) => entries.some((e) => e.showcase.signature === sig);

  // Startup dizinindeki imzalı örnek raporları tek tıkla ekler (mevcut dizin API'si)
  const handleAddSamples = async () => {
    setInputError(null);
    setLoadingSamples(true);
    try {
      const dir = await fetchDirectory();
      const fresh = dir.profiles.filter((p) => !hasSignature(p.showcase.signature));
      fresh.forEach((p) => addAndVerifyShowcase(p.showcase));
      if (fresh.length === 0 && dir.profiles.length > 0) {
        setInputError('Örnek raporlar zaten listede.');
      }
    } catch {
      setInputError('Örnek raporlar şu anda yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setLoadingSamples(false);
    }
  };

  const handleAddFromPaste = () => {
    setInputError(null);
    const parsed = decodeShowcaseFromHash(pasteInput);
    if (!parsed || !parsed.signature || !parsed.hygiene_tier) {
      setInputError('Bu bağlantı veya metin geçerli bir Pist raporu içermiyor.');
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
          setInputError(`${file.name} geçerli bir Pist raporu değil.`);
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
  const strongCount = entries.filter((e) => e.showcase.hygiene_tier === 'Seviye A').length;
  const isEmpty = entries.length === 0;

  const getTierVariant = (tier: CorporateShowcase['hygiene_tier']): PillVariant => {
    if (tier === 'Seviye A') return 'positive';
    if (tier === 'Seviye B') return 'warning';
    return 'negative';
  };

  const renderStatus = (entry: EvaluatedEntry) => {
    if (entry.verifying) return <Pill variant="neutral">Kontrol ediliyor…</Pill>;
    if (entry.error) return <Pill variant="negative">Kontrol edilemedi</Pill>;
    return (
      <Pill variant={entry.verification?.is_valid ? 'positive' : 'negative'}>
        {entry.verification?.is_valid
          ? 'Değiştirilmemiş'
          : entry.verification?.is_expired
          ? 'Süresi dolmuş'
          : 'Değiştirilmiş'}
      </Pill>
    );
  };

  const coverageText = (s: CorporateShowcase) =>
    `${s.data_period_days} gün · ${s.distinct_sgk_months} ay SGK/vergi · ${s.distinct_customer_count} müşteri`;

  const columns: TableColumn<EvaluatedEntry>[] = [
    {
      key: 'company',
      header: 'Girişim',
      render: (entry) => {
        const isOpen = expandedRowId === entry.id;
        return (
          <div className="flex items-center gap-2 min-w-[180px]">
            <ChevronDown
              className="h-3.5 w-3.5 flex-shrink-0 transition-transform duration-150"
              style={{ color: 'var(--text-muted)', transform: isOpen ? 'none' : 'rotate(-90deg)' }}
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <div className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                {entry.showcase.company_title || 'Ünvan belirtilmemiş'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {entry.showcase.tax_id_vkn ? `VKN ${entry.showcase.tax_id_vkn}` : 'Kurucu beyanı'}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'verify',
      header: 'Rapor bütünlüğü',
      render: (entry) => (
        <div className="space-y-0.5">
          {renderStatus(entry)}
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Geçerlilik: {formatDateTR(entry.showcase.expires_at)}
          </div>
        </div>
      ),
    },
    {
      key: 'tier',
      header: 'Veri yeterliliği',
      render: (entry) => (
        <div className="space-y-0.5" title={TIER_HELP[entry.showcase.hygiene_tier]}>
          <Pill variant={getTierVariant(entry.showcase.hygiene_tier)}>{tierLabel(entry.showcase.hygiene_tier)}</Pill>
          {entry.showcase.late_sgk_payment_detected && (
            <div className="text-[11px]" style={{ color: 'var(--pill-negative-text)' }}>SGK gecikmesi görüldü</div>
          )}
        </div>
      ),
    },
    {
      key: 'coverage',
      header: 'Ekstre kapsamı',
      render: (entry) => (
        <span className="text-[12px] whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {coverageText(entry.showcase)}
        </span>
      ),
    },
    {
      key: 'runway_band',
      header: 'Nakit ömrü aralığı',
      render: (entry) => (
        <span
          className="text-[12px]"
          style={{ color: entry.showcase.optional_runway_band ? 'var(--text-primary)' : 'var(--text-muted)' }}
        >
          {entry.showcase.optional_runway_band || 'Paylaşılmadı'}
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
          className="p-1.5 rounded-md transition-colors hover:bg-hoverbg no-print"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Listeden çıkar"
          title="Listeden çıkar"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ),
    },
  ];

  const renderExpanded = (entry: EvaluatedEntry) => (
    <div className="space-y-2.5 text-[12px] pist-fade-in">
      {entry.verification && (
        <div
          className="font-medium"
          style={{ color: entry.verification.is_valid ? 'var(--pill-positive-text)' : 'var(--pill-negative-text)' }}
        >
          {entry.verification.status_label}
        </div>
      )}
      {entry.error && <div style={{ color: 'var(--pill-negative-text)' }}>{entry.error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div
          className="p-2.5 space-y-1"
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}
        >
          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            Neden "{tierLabel(entry.showcase.hygiene_tier)}"?
          </div>
          <ul className="list-disc pl-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
            {entry.showcase.tier_criteria.map((c, idx) => (
              <li key={idx}>{c.replace(/\s*\(Seviye [ABC] eşiği:[^)]*\)/, '')}</li>
            ))}
          </ul>
        </div>
        <div
          className="p-2.5 space-y-1.5"
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}
        >
          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>Gizlilik ve kaynak</div>
          <p style={{ color: 'var(--text-secondary)' }}>{SAFE_PRIVACY_NOTE}</p>
          <p style={{ color: 'var(--text-secondary)' }}>Kaynak: {verificationLabel(entry.showcase.verification_level)}</p>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Doğrulama kodu: <span className="font-mono">{entry.showcase.signature.slice(0, 16)}…</span>
          </p>
        </div>
      </div>
    </div>
  );

  const inputArea = (
    <div className="space-y-2 no-print">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Link2 className="h-3.5 w-3.5 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
          <input
            type="text"
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && pasteInput.trim()) handleAddFromPaste();
            }}
            aria-label="Paylaşılan rapor bağlantısı"
            placeholder="Girişimin paylaştığı rapor bağlantısını yapıştırın"
            className="w-full pl-8 pr-3 py-1.5 text-[12px]"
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
          disabled={!pasteInput.trim()}
          className="pist-press px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap hover:bg-hoverbg disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          Ekle ve doğrula
        </button>
        <label
          className="pist-press inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[12px] font-medium cursor-pointer hover:bg-hoverbg whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Dosya yükle</span>
          <input type="file" accept=".json,.pist.json" multiple onChange={handleFileUpload} className="sr-only" />
        </label>
      </div>
      {inputError && (
        <p className="text-[12px]" role="alert" style={{ color: 'var(--pill-negative-text)' }}>
          {inputError}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kurumsal değerlendirme"
        subtitle="Girişimlerin paylaştığı raporların değiştirilmediğini doğrulayın ve tek tabloda kıyaslayın."
        actions={
          !isEmpty ? (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleAddSamples}
                disabled={loadingSamples}
                className="pist-press inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Örnek raporlar</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Tarayıcının yazdırma penceresi açılır; PDF olarak kaydedebilirsiniz."
                className="pist-press inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Karşılaştırmayı PDF'e aktar</span>
              </button>
            </div>
          ) : undefined
        }
      />

      {isEmpty ? (
        <Card padding="lg" className="pist-fade-in">
          <div className="max-w-xl mx-auto text-center space-y-4 py-4">
            <div
              className="mx-auto h-10 w-10 flex items-center justify-center"
              style={{ backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-control)', color: 'var(--text-primary)' }}
            >
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Henüz rapor eklemediniz
              </h2>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Girişimler Pist'ten paylaşılabilir bir rapor bağlantısı üretir. Bağlantıyı yapıştırdığınızda raporun değiştirilip değiştirilmediğini ve veri yeterliliğini anında görürsünüz.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleAddSamples}
                disabled={loadingSamples}
                className="pist-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium hover:opacity-90 disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                <span>{loadingSamples ? 'Örnekler ekleniyor…' : 'Örnek raporlarla dene'}</span>
              </button>
              {currentShowcase && (
                <button
                  type="button"
                  onClick={() => addAndVerifyShowcase(currentShowcase)}
                  className="pist-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium hover:bg-hoverbg"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  <span>Kendi raporumu ekle</span>
                </button>
              )}
            </div>
          </div>
          <div className="pt-4 mt-2" style={{ borderTop: '1px solid var(--border-default)' }}>
            <div className="text-[11px] mb-2" style={{ color: 'var(--text-muted)' }}>
              Elinizde bir bağlantı veya rapor dosyası var mı?
            </div>
            {inputArea}
          </div>
        </Card>
      ) : (
        <>
          {/* Özet satırı */}
          <div className="grid grid-cols-3 gap-3 pist-fade-in">
            {[
              { label: 'Eklenen rapor', value: entries.length },
              { label: 'Değiştirilmemiş', value: verifiedCount, sub: verifiedCount === entries.length ? 'Tamamı' : undefined },
              { label: 'Güçlü veri', value: strongCount },
            ].map((m) => (
              <Card key={m.label} padding="sm">
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-[20px] font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{m.value}</span>
                  {m.sub && <span className="text-[11px]" style={{ color: 'var(--pill-positive-text)' }}>{m.sub}</span>}
                </div>
              </Card>
            ))}
          </div>

          <Card padding="md">{inputArea}</Card>

          {/* Masaüstü kıyas tablosu */}
          <div className="hidden md:block">
            <Table
              columns={columns}
              rows={entries}
              rowKey={(e) => e.id}
              expandedRowId={expandedRowId}
              onRowClick={(e) => setExpandedRowId((prev) => (prev === e.id ? null : e.id))}
              renderExpanded={renderExpanded}
            />
          </div>

          {/* Mobil kartlar */}
          <div className="md:hidden space-y-2">
            {entries.map((entry) => {
              const isOpen = expandedRowId === entry.id;
              return (
                <Card key={entry.id} padding="md" className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {entry.showcase.company_title || 'Ünvan belirtilmemiş'}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{coverageText(entry.showcase)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(entry.id)}
                      className="p-1.5 rounded-md hover:bg-hoverbg"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label="Listeden çıkar"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderStatus(entry)}
                    <Pill variant={getTierVariant(entry.showcase.hygiene_tier)}>
                      Veri: {tierLabel(entry.showcase.hygiene_tier)}
                    </Pill>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedRowId((prev) => (prev === entry.id ? null : entry.id))}
                    aria-expanded={isOpen}
                    className="text-[12px] font-medium hover:underline underline-offset-2"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {isOpen ? 'Detayı gizle' : 'Detayı gör'}
                  </button>
                  {isOpen && renderExpanded(entry)}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* İmzanın sınırı: iki kısa madde + açılır ayrıntı */}
      <Card padding="sm" className="text-[12px]" style={{ backgroundColor: 'var(--bg-subtle)' }}>
        <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
          <li>
            <strong style={{ color: 'var(--text-primary)' }}>Doğrular:</strong> Rapor Pist'te üretildikten sonra değiştirilmedi ve 14 günlük geçerlilik süresinde.
          </li>
          <li>
            <strong style={{ color: 'var(--text-primary)' }}>Doğrulamaz:</strong> Yüklenen banka ekstresinin gerçekliği; bu bir kurucu beyanıdır.
          </li>
        </ul>
        <button
          type="button"
          onClick={() => setShowTrustDetail((v) => !v)}
          aria-expanded={showTrustDetail}
          className="mt-1.5 text-[11px] font-medium hover:underline underline-offset-2"
          style={{ color: 'var(--text-primary)' }}
        >
          {showTrustDetail ? 'Gizle' : 'Nasıl doğrulanır?'}
        </button>
        {showTrustDetail && (
          <p className="mt-1.5 text-[11px] leading-relaxed pist-fade-in" style={{ color: 'var(--text-muted)' }}>
            Pist her raporu sunucuda gizli bir anahtarla imzalar (HMAC-SHA256). Rapordaki tek bir değer bile değişirse imza tutmaz ve rapor "Değiştirilmiş" görünür. Kesin nakit ömrü ve nakit açığı tutarı raporlarda hiç yer almaz. Sözleşme öncesinde resmi SGK hizmet dökümü, vergi levhası ve mali müşavir onaylı mizan ile teyit önerilir.
          </p>
        )}
      </Card>

      <LegalNote summary="Ön eleme özetidir; likidite, kredi veya iflas etmeme garantisi değildir." />
    </div>
  );
};
