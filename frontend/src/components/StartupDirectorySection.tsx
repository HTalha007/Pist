import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Send,
  Lock,
  ChevronDown,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react';
import {
  CorporateShowcase,
  DirectoryListResponse,
  DirectoryProfile,
  PlanCatalogResponse,
  PlanId,
} from '../types';
import {
  EntitlementError,
  fetchDirectory,
  fetchPlans,
  publishToDirectory,
  requestDirectoryContact,
} from '../api';
import { Card, Pill, PillVariant, Segmented, Table, TableColumn } from './ui';
import { formatShortDateTR } from '../utils/format';

interface StartupDirectorySectionProps {
  currentShowcase: CorporateShowcase | null;
  productDescription: string;
  onVerifyShowcase: (showcase: CorporateShowcase) => void;
}

const SECTOR_OPTIONS = [
  'B2B AI SaaS',
  'FinOps & Otomasyon',
  'Endüstriyel IoT',
  'Veri Analitiği',
  'Siber Güvenlik',
];

const PUBLIC_PLAN_SUMMARY: Array<{
  id: PlanId;
  name: string;
  subtitle: string;
  features: string[];
}> = [
  {
    id: 'founder_free',
    name: 'Kurucu · Ücretsiz',
    subtitle: 'Temel teşhis ve hazırlık araçları',
    features: [
      'Kasa röntgeni, 180 günlük projeksiyon ve 5 senaryolu stres testi',
      'Aciliyet sıralı Para Haritası ve destek eşleşmesi',
      'KVKK onaylı destek başvuru dosyaları ve 14 günlük vitrin paylaşımı',
      'Yatırımcı özeti ve düzenlenebilir soru-cevap taslakları',
    ],
  },
  {
    id: 'founder_pro',
    name: 'Kurucu · Pro',
    subtitle: 'Kurumsal keşif görünürlüğü',
    features: [
      'Ücretsiz plandaki tüm özellikler',
      'Startup Dizininde kendi isteğinizle doğrulanmış profil yayını',
      'Kurumsal alıcılara gizlilik kalkanlı profil sunumu',
    ],
  },
  {
    id: 'corporate_free',
    name: 'Kurumsal · Ücretsiz',
    subtitle: 'Üyeliksiz keşif ve doğrulama',
    features: [
      'Startup Dizinini üyeliksiz gezme ve filtreleme',
      'Sınırsız paylaşım bağlantısı ve doğrulama dosyası kontrolü',
      'Toplu ön eleme karşılaştırma tablosu ve PDF özeti',
    ],
  },
  {
    id: 'corporate_pro',
    name: 'Kurumsal · Pro',
    subtitle: 'Doğrudan pilot ve iletişim akışı',
    features: [
      'Ücretsiz kurumsal plandaki tüm özellikler',
      'Dizindeki girişimlerle doğrudan pilot ve tanışma talebi başlatma',
      'Sektör ve operasyonel hijyen düzeyine göre hızlı kısa liste',
    ],
  },
];

export const StartupDirectorySection: React.FC<StartupDirectorySectionProps> = ({
  currentShowcase,
  productDescription,
  onVerifyShowcase,
}) => {
  const [directoryData, setDirectoryData] = useState<DirectoryListResponse | null>(null);
  const [planCatalog, setPlanCatalog] = useState<PlanCatalogResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filtreler
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<string>('');
  const [includeTierC, setIncludeTierC] = useState<boolean>(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Üyelik önizleme anahtarı
  const [planTier, setPlanTier] = useState<'free' | 'pro'>('free');
  const [showPlansPanel, setShowPlansPanel] = useState<boolean>(false);

  // Kurucu yayın durumu
  const [publishSector, setPublishSector] = useState<string>('B2B AI SaaS');
  const [publishOneLiner, setPublishOneLiner] = useState<string>(productDescription || '');
  const [allowTierC, setAllowTierC] = useState<boolean>(false);
  // VKN kişisel veri olabilir; herkese açık dizinde yalnızca kurucunun açık onayıyla görünür
  const [shareVkn, setShareVkn] = useState<boolean>(false);
  const showcaseHasVkn = Boolean(currentShowcase?.tax_id_vkn?.trim());
  const [publishFeedback, setPublishFeedback] = useState<{
    type: 'success' | 'locked' | 'error';
    text: string;
  } | null>(null);
  const [publishing, setPublishing] = useState<boolean>(false);

  // Kurumsal iletişim talebi durumu
  const [contactTarget, setContactTarget] = useState<DirectoryProfile | null>(null);
  const [corporateName, setCorporateName] = useState<string>('Örnek Kurum İnovasyon');
  const [contactEmail, setContactEmail] = useState<string>('inovasyon@kurum.com.tr');
  const [contactMessage, setContactMessage] = useState<string>(
    'Operasyonel hijyen vitrininizi inceledik; kısa bir pilot tanışma görüşmesi planlamak isteriz.'
  );
  const [contactSending, setContactSending] = useState<boolean>(false);
  const [contactFeedback, setContactFeedback] = useState<{
    type: 'success' | 'locked' | 'error';
    text: string;
  } | null>(null);

  // Yeni bir vitrin üretildiğinde (imza değişince) VKN onayı sıfırlanır
  useEffect(() => {
    setShareVkn(false);
  }, [currentShowcase?.signature]);

  useEffect(() => {
    if (productDescription && !publishOneLiner) {
      setPublishOneLiner(productDescription);
    }
  }, [productDescription]);

  const loadDirectory = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchDirectory({
        sector: selectedSector || undefined,
        hygiene_tier: selectedTier || undefined,
        include_tier_c: includeTierC,
      });
      setDirectoryData(res);
    } catch {
      setError('Startup dizini şu anda yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, [selectedSector, selectedTier, includeTierC]);

  useEffect(() => {
    fetchPlans()
      .then(setPlanCatalog)
      .catch(() => {});
  }, []);

  const founderPlan: PlanId = planTier === 'pro' ? 'founder_pro' : 'founder_free';
  const corporatePlan: PlanId = planTier === 'pro' ? 'corporate_pro' : 'corporate_free';

  const handlePublish = async () => {
    if (!currentShowcase) return;
    setPublishFeedback(null);
    setPublishing(true);
    try {
      const res = await publishToDirectory(
        {
          showcase: currentShowcase,
          sector: publishSector,
          product_one_liner:
            publishOneLiner.trim() ||
            'B2B e-ticaret ve operasyon süreçleri için yapay zekâ destekli yazılım.',
          allow_tier_c_visibility: allowTierC,
          share_vkn_in_directory: showcaseHasVkn && shareVkn,
        },
        founderPlan
      );
      setPublishFeedback({
        type: 'success',
        text: `${res.profile.company_title} dizine eklendi. Kesin nakit ömrü ve nakit açığı profilde yer almaz.`,
      });
      await loadDirectory();
    } catch (err: any) {
      if (err instanceof EntitlementError && err.status === 403) {
        setPublishFeedback({
          type: 'locked',
          text: 'Dizinde profil yayınlamak Kurucu Pro üyeliği gerektirir. Yukarıdan Pro görünümüne geçerek yayın akışını deneyebilirsiniz.',
        });
      } else {
        setPublishFeedback({
          type: 'error',
          text: err?.message || 'Profil yayınlanırken bir sorun oluştu.',
        });
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleSendContact = async () => {
    if (!contactTarget) return;
    setContactFeedback(null);
    setContactSending(true);
    try {
      const res = await requestDirectoryContact(
        contactTarget.id,
        {
          corporate_name: corporateName.trim(),
          contact_email: contactEmail.trim(),
          message: contactMessage.trim(),
        },
        corporatePlan
      );
      setContactFeedback({
        type: 'success',
        text: res.pilot_access_used
          ? `${res.company_title} için iletişim talebiniz pilot kurumsal erişimle iletildi.`
          : `${res.company_title} için tanışma ve pilot talebiniz oluşturuldu.`,
      });
    } catch (err: any) {
      if (err instanceof EntitlementError && err.status === 403) {
        setContactFeedback({
          type: 'locked',
          text: 'Girişimlerle doğrudan iletişim talebi başlatmak Kurumsal Pro üyeliği gerektirir. Dizini gezmek ve vitrin doğrulamak ücretsizdir.',
        });
      } else {
        setContactFeedback({
          type: 'error',
          text: err?.message || 'İletişim talebi gönderilemedi.',
        });
      }
    } finally {
      setContactSending(false);
    }
  };

  const getTierVariant = (tier: DirectoryProfile['hygiene_tier']): PillVariant => {
    if (tier === 'Seviye A') return 'positive';
    if (tier === 'Seviye B') return 'warning';
    return 'negative';
  };

  const columns: TableColumn<DirectoryProfile>[] = [
    {
      key: 'company',
      header: 'Girişim',
      render: (p) => {
        const isOpen = expandedRowId === p.id;
        return (
          <div className="flex items-center gap-2 min-w-[210px]">
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {p.company_title}
                </span>
                {p.is_sample ? (
                  <Pill variant="neutral">Örnek profil</Pill>
                ) : (
                  <Pill variant="positive">Yayında</Pill>
                )}
              </div>
              <div className="text-[11px] truncate max-w-[320px]" style={{ color: 'var(--text-secondary)' }}>
                {p.product_one_liner}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'sector',
      header: 'Sektör',
      render: (p) => <Pill variant="neutral">{p.sector}</Pill>,
    },
    {
      key: 'tier',
      header: 'Hijyen düzeyi',
      render: (p) => <Pill variant={getTierVariant(p.hygiene_tier)}>{p.hygiene_tier}</Pill>,
    },
    {
      key: 'source',
      header: 'Doğrulama kaynağı',
      render: (p) => (
        <span className="text-[12px] whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {p.verification_level}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Tarih',
      render: (p) => (
        <span className="text-[12px] tabular-nums whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
          {formatShortDateTR(p.generated_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'İşlem',
      align: 'right',
      render: (p) => (
        <div
          className="inline-flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onVerifyShowcase(p.showcase)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-hoverbg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Doğrula</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setContactTarget(p);
              setContactFeedback(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {planTier === 'free' && !planCatalog?.pilot_free_corporate_access ? (
              <Lock className="h-3 w-3" strokeWidth={1.75} />
            ) : (
              <Send className="h-3 w-3" strokeWidth={1.75} />
            )}
            <span>İletişim</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Üst Başlık ve Üyelik Görünümü */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Startup dizini
          </h1>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Üyeliksiz gezilebilen doğrulanmış girişim vitrinleri. Kesin nakit ömrü ve nakit açığı hiçbir profilde yer almaz; süresi dolan kayıtlar otomatik gizlenir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Üyelik görünümü:
            </span>
            <Segmented<'free' | 'pro'>
              options={[
                { id: 'free', label: 'Ücretsiz' },
                { id: 'pro', label: 'Pro' },
              ]}
              selected={[planTier]}
              onToggle={(v) => {
                setPlanTier(v);
                setPublishFeedback(null);
                setContactFeedback(null);
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowPlansPanel((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-hoverbg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{showPlansPanel ? 'Planları gizle' : 'Planları karşılaştır'}</span>
          </button>
        </div>
      </div>

      {/* Plan Karşılaştırma Kartı (Sadece aktif çalışan özellikler) */}
      {showPlansPanel && (
        <Card padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Üyelik planları ve kapsam özeti
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Destek ve finansman sıralaması abonelik planından bağımsızdır; temel teşhis ve başvuru hazırlığı kurucular için ücretsizdir.
              </div>
            </div>
            <Pill variant="positive">Tarafsız sıralama</Pill>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PUBLIC_PLAN_SUMMARY.map((plan) => (
              <div
                key={plan.id}
                className="p-3 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <div className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {plan.name}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {plan.subtitle}
                </div>
                <ul className="space-y-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {plan.features.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Kurucu Kendi İsteğiyle Yayın Kartı */}
      {currentShowcase && (
        <Card padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Kendi vitrinimi dizinde yayınla
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Yalnızca imzalı hijyen düzeyiniz ({currentShowcase.hygiene_tier}) ve doğrulama kaynağı yayınlanır; ekstre satırları, nakit ömrü ve nakit açığı asla eklenmez.
              </div>
            </div>
            <Pill variant={planTier === 'pro' ? 'positive' : 'neutral'}>
              {planTier === 'pro' ? 'Pro görünümü aktif' : 'Pro üyelik gerektirir'}
            </Pill>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-3">
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                Sektör
              </label>
              <select
                value={publishSector}
                onChange={(e) => setPublishSector(e.target.value)}
                className="w-full px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                {SECTOR_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-6">
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                Tek satırlık ürün özeti
              </label>
              <input
                type="text"
                value={publishOneLiner}
                onChange={(e) => setPublishOneLiner(e.target.value)}
                maxLength={240}
                className="w-full px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <button
                type="button"
                disabled={publishing || (showcaseHasVkn && !shareVkn)}
                onClick={handlePublish}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                {planTier === 'free' ? (
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{publishing ? 'Yayınlanıyor...' : 'Dizinde yayınla'}</span>
              </button>
            </div>
          </div>

          {currentShowcase.hygiene_tier === 'Seviye C' && (
            <label className="flex items-center gap-2 text-[11px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={allowTierC}
                onChange={(e) => setAllowTierC(e.target.checked)}
              />
              <span>
                Seviye C profilimin açık onayımla dizinde görünür olmasını kabul ediyorum (varsayılan gizlidir).
              </span>
            </label>
          )}

          {showcaseHasVkn && (
            <div className="space-y-1">
              <label className="flex items-start gap-2 text-[11px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={shareVkn}
                  onChange={(e) => setShareVkn(e.target.checked)}
                />
                <span>
                  Vitrinimdeki VKN'nin ({currentShowcase.tax_id_vkn}) herkese açık Startup Dizini'nde görünmesine açıkça onay veriyorum.
                </span>
              </label>
              {!shareVkn && (
                <p className="text-[11px] pl-5" style={{ color: 'var(--text-muted)' }}>
                  VKN'yi paylaşmak istemiyorsanız Kokpit'te VKN alanını boş bırakıp analizi yeniden çalıştırın; yeni vitrin VKN'siz imzalanır.
                </p>
              )}
            </div>
          )}

          {publishFeedback && (
            <div
              className="flex items-start gap-2 px-3 py-2 text-[12px]"
              style={{
                backgroundColor:
                  publishFeedback.type === 'success'
                    ? 'var(--pill-positive-bg)'
                    : publishFeedback.type === 'locked'
                    ? 'var(--pill-warning-bg)'
                    : 'var(--pill-negative-bg)',
                color:
                  publishFeedback.type === 'success'
                    ? 'var(--pill-positive-text)'
                    : publishFeedback.type === 'locked'
                    ? 'var(--pill-warning-text)'
                    : 'var(--pill-negative-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {publishFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              )}
              <span>{publishFeedback.text}</span>
            </div>
          )}
        </Card>
      )}

      {/* Filtre Çubuğu & Gizlilik Durumu */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sektör filtresi"
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="px-2.5 py-1 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
            style={{
              backgroundColor: 'var(--bg-page)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <option value="">Tüm sektörler</option>
            {(directoryData?.available_sectors || []).map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <select
            aria-label="Hijyen düzeyi filtresi"
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="px-2.5 py-1 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
            style={{
              backgroundColor: 'var(--bg-page)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <option value="">Tüm aktif düzeyler</option>
            <option value="Seviye A">Seviye A</option>
            <option value="Seviye B">Seviye B</option>
            {includeTierC && <option value="Seviye C">Seviye C</option>}
          </select>

          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer px-1" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={includeTierC}
              onChange={(e) => {
                setIncludeTierC(e.target.checked);
                if (!e.target.checked && selectedTier === 'Seviye C') {
                  setSelectedTier('');
                }
              }}
            />
            <span>Seviye C profilleri de göster</span>
          </label>
        </div>

        {directoryData && (
          <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>{directoryData.profiles.length} aktif profil</span>
            <span>·</span>
            <span>{directoryData.hidden_tier_c_count} Seviye C gizli</span>
            <span>·</span>
            <span>{directoryData.hidden_expired_count} süresi dolan kaldırıldı</span>
          </div>
        )}
      </Card>

      {/* Kompakt Startup Dizini Tablosu */}
      {error ? (
        <Card padding="md" className="flex items-center justify-between gap-3 text-[12px]">
          <span style={{ color: 'var(--pill-negative-text)' }}>{error}</span>
          <button
            type="button"
            onClick={loadDirectory}
            className="px-2.5 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            Tekrar dene
          </button>
        </Card>
      ) : loading && !directoryData ? (
        <Card padding="md" className="space-y-3" aria-busy="true" aria-label="Startup dizini yükleniyor">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="pist-skeleton h-3.5 w-56" />
                <div className="pist-skeleton h-3 w-80 max-w-full" />
              </div>
              <div className="pist-skeleton h-5 w-16" />
              <div className="pist-skeleton h-7 w-24" />
            </div>
          ))}
        </Card>
      ) : (
        <Table<DirectoryProfile>
          columns={columns}
          rows={directoryData?.profiles || []}
          rowKey={(p) => p.id}
          onRowClick={(p) => setExpandedRowId((prev) => (prev === p.id ? null : p.id))}
          expandedRowId={expandedRowId}
          renderExpanded={(p) => (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
              <div className="space-y-1">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Operasyonel hijyen ölçütleri
                </div>
                <ul className="space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {p.showcase.tier_criteria.map((c, idx) => (
                    <li key={idx}>• {c}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Bütünlük ve geçerlilik
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Geçerlilik bitişi:{' '}
                  <strong className="tabular-nums">{formatShortDateTR(p.expires_at)}</strong>
                </div>
                <div className="font-mono text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  İmza özeti: {p.signature.slice(0, 20)}…
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Kurucu gizlilik kalkanı
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Kesin nakit ömrü, kasa bakiyesi, nakit açığı tutarı ve geçmiş seviye değişimleri dizinde tutulmaz ve gösterilmez.
                </p>
              </div>
            </div>
          )}
          emptyMessage="Seçili filtrelere uyan aktif girişim profili bulunamadı."
        />
      )}

      {/* Kurumsal İletişim / Pilot Talebi Paneli */}
      {contactTarget && (
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Tanışma ve pilot talebi: {contactTarget.company_title}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {planTier === 'pro'
                  ? 'Kurumsal Pro görünümü aktif; talebinizi doğrudan oluşturabilirsiniz.'
                  : 'Doğrudan iletişim talebi Kurumsal Pro üyeliği gerektirir.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setContactTarget(null);
                setContactFeedback(null);
              }}
              className="text-[12px] px-2.5 py-1 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Kapat
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                Kurum adı
              </label>
              <input
                type="text"
                value={corporateName}
                onChange={(e) => setCorporateName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                Kurumsal e-posta
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-control)',
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
              Mesajınız
            </label>
            <textarea
              rows={2}
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              className="w-full px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
              style={{
                backgroundColor: 'var(--bg-page)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-control)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Doğrulama imzası belgenin üretim sonrası bütünlüğünü ve 14 günlük geçerliliğini doğrular.
            </span>
            <button
              type="button"
              disabled={contactSending}
              onClick={handleSendContact}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{contactSending ? 'Gönderiliyor...' : 'Talebi gönder'}</span>
            </button>
          </div>

          {contactFeedback && (
            <div
              className="flex items-start gap-2 px-3 py-2 text-[12px]"
              style={{
                backgroundColor:
                  contactFeedback.type === 'success'
                    ? 'var(--pill-positive-bg)'
                    : contactFeedback.type === 'locked'
                    ? 'var(--pill-warning-bg)'
                    : 'var(--pill-negative-bg)',
                color:
                  contactFeedback.type === 'success'
                    ? 'var(--pill-positive-text)'
                    : contactFeedback.type === 'locked'
                    ? 'var(--pill-warning-text)'
                    : 'var(--pill-negative-text)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {contactFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              )}
              <span>{contactFeedback.text}</span>
            </div>
          )}
        </Card>
      )}

      {/* Alt Şeffaflık Notu */}
      <div className="flex items-center gap-2 text-[11px] px-1" style={{ color: 'var(--text-muted)' }}>
        <Info className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
        <span>
          &ldquo;Örnek profil&rdquo; etiketli kayıtlar kurgusaldır. Doğrulama imzası belgenin üretim sonrası bütünlüğünü ve 14 günlük tazeliğini doğrular; finansal veriler kurucu beyanına (CSV) dayanır.
        </span>
      </div>
    </div>
  );
};
