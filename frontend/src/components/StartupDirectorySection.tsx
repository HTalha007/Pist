import React, { useEffect, useState } from 'react';
import { ShieldCheck, Send, Lock, ChevronDown, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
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
import { Card, LegalNote, PageHeader, Pill, PillVariant, Segmented, SideSheet } from './ui';
import { formatDateTR, formatShortDateTR, TIER_HELP, tierLabel } from '../utils/format';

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
  const [showPublish, setShowPublish] = useState<boolean>(false);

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
    'Paylaştığınız raporu inceledik; kısa bir pilot tanışma görüşmesi planlamak isteriz.'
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
        text: `${res.profile.company_title} dizine eklendi. Nakit ömrünüz ve açığınız profilde yer almaz.`,
      });
      await loadDirectory();
    } catch (err: any) {
      if (err instanceof EntitlementError && err.status === 403) {
        setPublishFeedback({
          type: 'locked',
          text: 'Dizinde profil yayınlamak Kurucu Pro gerektirir. Planlar menüsünden Pro önizlemesine geçerek yayın akışını deneyebilirsiniz.',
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
          text: 'Doğrudan tanışma talebi Kurumsal Pro gerektirir. Planlar menüsünden Pro önizlemesine geçebilirsiniz; dizini gezmek ve rapor doğrulamak ücretsizdir.',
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

  const contactLocked = planTier === 'free' && !planCatalog?.pilot_free_corporate_access;
  const profiles = directoryData?.profiles || [];
  const hiddenCount = (directoryData?.hidden_tier_c_count || 0) + (directoryData?.hidden_expired_count || 0);
  const displayTitle = (title: string) => title.replace(/\s*\((Örnek[^)]*)\)\s*$/, '');

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-page)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-control)',
  };

  const renderFeedback = (fb: { type: 'success' | 'locked' | 'error'; text: string }) => (
    <div
      className="flex items-start gap-2 px-3 py-2 text-[12px] pist-enter"
      role="status"
      style={{
        backgroundColor:
          fb.type === 'success' ? 'var(--pill-positive-bg)' : fb.type === 'locked' ? 'var(--pill-warning-bg)' : 'var(--pill-negative-bg)',
        color:
          fb.type === 'success' ? 'var(--pill-positive-text)' : fb.type === 'locked' ? 'var(--pill-warning-text)' : 'var(--pill-negative-text)',
        borderRadius: 'var(--radius-control)',
      }}
    >
      {fb.type === 'success' ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />}
      <span>{fb.text}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Startup dizini"
        subtitle="Kurumların gezebildiği, gizlilik korumalı girişim profilleri. Nakit ömrü ve nakit açığı hiçbir profilde yer almaz."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowPlansPanel((prev) => !prev)}
              aria-expanded={showPlansPanel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg"
              style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
            >
              <span>Planlar</span>
              <span className="px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)' }}>
                {planTier === 'pro' ? 'Pro önizleme' : 'Ücretsiz'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 pist-chevron" data-open={showPlansPanel} strokeWidth={1.75} />
            </button>
            {currentShowcase && (
              <button
                type="button"
                onClick={() => {
                  setShowPublish(true);
                  setPublishFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium hover:opacity-90"
                style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-control)' }}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Kendi profilimi yayınla</span>
              </button>
            )}
          </>
        }
      />

      {/* Planlar: sakin, açılır panel (önizleme anahtarı + kısa kapsam) */}
      <div className="pist-collapse" data-open={showPlansPanel}>
        <div>
          <Card padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>Planlar</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Teşhis, para haritası ve başvuru hazırlığı ücretsizdir. Destek sıralaması plandan etkilenmez.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Önizleme</span>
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
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {[
                { role: 'Girişim', free: 'Teşhis, stres testi, para haritası, başvuru dosyaları, paylaşılabilir rapor', pro: 'Dizinde profil yayını' },
                { role: 'Kurum', free: 'Dizini gezme, rapor doğrulama, karşılaştırma tablosu', pro: 'Girişimlere doğrudan tanışma ve pilot talebi' },
              ].map((r) => (
                <div key={r.role} className="p-3 text-[12px] space-y-1.5" style={{ backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}>
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{r.role}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Ücretsiz:</span> {r.free}
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Pro:</span> {r.pro}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Bu bir demo önizlemesidir; ödeme ve hesap girişi henüz yoktur.
            </p>
          </Card>
        </div>
      </div>

      {/* Sade filtre çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Sektör filtresi" value={selectedSector} onChange={(e) => setSelectedSector(e.target.value)} className="px-2.5 py-1.5 text-[12px]" style={inputStyle}>
            <option value="">Tüm sektörler</option>
            {(directoryData?.available_sectors || []).map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
          <select aria-label="Veri yeterliliği filtresi" value={selectedTier} onChange={(e) => setSelectedTier(e.target.value)} className="px-2.5 py-1.5 text-[12px]" style={inputStyle}>
            <option value="">Tüm veri düzeyleri</option>
            <option value="Seviye A">Veri: Güçlü</option>
            <option value="Seviye B">Veri: Orta</option>
            {includeTierC && <option value="Seviye C">Veri: Sınırlı</option>}
          </select>
          <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer px-1" style={{ color: 'var(--text-secondary)' }} title={TIER_HELP['Seviye C']}>
            <input
              type="checkbox"
              checked={includeTierC}
              onChange={(e) => {
                setIncludeTierC(e.target.checked);
                if (!e.target.checked && selectedTier === 'Seviye C') setSelectedTier('');
              }}
            />
            <span>Sınırlı veriyle yayınlananları da göster</span>
          </label>
        </div>
        {directoryData && (
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }} title="Sınırlı veriye sahip ve süresi dolmuş profiller varsayılan olarak gizlenir.">
            {profiles.length} profil{hiddenCount > 0 ? ` · ${hiddenCount} gizli` : ''}
          </span>
        )}
      </div>

      {/* Ana içerik: profil kartları */}
      {error ? (
        <Card padding="md" className="flex items-center justify-between gap-3 text-[12px]">
          <span style={{ color: 'var(--pill-negative-text)' }}>{error}</span>
          <button type="button" onClick={loadDirectory} className="px-2.5 py-1 text-[12px] font-medium hover:bg-hoverbg" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}>
            Tekrar dene
          </button>
        </Card>
      ) : loading && !directoryData ? (
        <div className="space-y-2" aria-busy="true" aria-label="Startup dizini yükleniyor">
          {[0, 1, 2].map((i) => (
            <Card key={i} padding="md" className="flex items-center gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="pist-skeleton h-3.5 w-56" />
                <div className="pist-skeleton h-3 w-80 max-w-full" />
              </div>
              <div className="pist-skeleton h-5 w-20" />
              <div className="pist-skeleton h-7 w-28" />
            </Card>
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2 pist-enter">
          <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>Bu filtrelere uyan profil yok</div>
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Sektör veya veri düzeyi filtresini genişletmeyi deneyin.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedSector('');
              setSelectedTier('');
            }}
            className="mt-1 px-3 py-1.5 text-[12px] font-medium hover:bg-hoverbg"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
          >
            Filtreleri temizle
          </button>
        </Card>
      ) : (
        <div className="space-y-2" key={`${selectedSector}|${selectedTier}|${includeTierC}`}>
          {profiles.map((p, i) => {
            const isOpen = expandedRowId === p.id;
            return (
              <div key={p.id} className="pist-stagger" style={{ ['--i' as string]: i } as React.CSSProperties}>
                <Card padding="none" className="pist-hover-card overflow-hidden">
                  <div className="p-4 grid gap-x-5 gap-y-3 grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] items-center">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {displayTitle(p.company_title)}
                        </h3>
                        {p.is_sample ? <Pill variant="neutral">Örnek</Pill> : <Pill variant="positive">Yayında</Pill>}
                      </div>
                      <p className="text-[12px] line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {p.product_one_liner}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        <Pill variant="neutral">{p.sector}</Pill>
                        <span title={TIER_HELP[p.hygiene_tier]}>
                          <Pill variant={getTierVariant(p.hygiene_tier)}>Veri: {tierLabel(p.hygiene_tier)}</Pill>
                        </span>
                        <span>· Rapor tarihi {formatShortDateTR(p.generated_at)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap md:flex-col items-center md:items-end gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onVerifyShowcase(p.showcase)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium hover:bg-hoverbg"
                          style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Raporu doğrula</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setContactTarget(p);
                            setContactFeedback(null);
                          }}
                          title={contactLocked ? 'Kurumsal Pro ile açılır' : undefined}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium hover:bg-hoverbg"
                          style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-control)' }}
                        >
                          {contactLocked ? <Lock className="h-3 w-3" strokeWidth={1.75} /> : <Send className="h-3 w-3" strokeWidth={1.75} />}
                          <span>Tanışma talebi</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedRowId((prev) => (prev === p.id ? null : p.id))}
                        aria-expanded={isOpen}
                        className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline underline-offset-2"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>{isOpen ? 'Gizle' : 'Neye dayanıyor?'}</span>
                        <ChevronDown className="h-3.5 w-3.5 pist-chevron" data-open={isOpen} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                  <div className="pist-collapse" data-open={isOpen} aria-hidden={!isOpen}>
                    <div>
                      <div className="px-4 py-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]" style={{ backgroundColor: 'var(--bg-page)', borderTop: '1px solid var(--border-default)' }}>
                        <div className="space-y-1">
                          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>Veri yeterliliği: {tierLabel(p.hygiene_tier)}</div>
                          <ul className="list-disc pl-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {p.showcase.tier_criteria.map((c, idx) => (
                              <li key={idx}>{c.replace(/\s*\(Seviye [ABC] eşiği:[^)]*\)/, '').replace(/\s*\(([^)]*)\)\s*$/, ' ($1)')}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-1">
                          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>Geçerlilik ve gizlilik</div>
                          <p style={{ color: 'var(--text-secondary)' }}>
                            Rapor {formatDateTR(p.expires_at)} tarihine kadar geçerli. Nakit ömrü, kasa ve nakit açığı tutarı dizinde tutulmaz.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <LegalNote
        summary="Profiller kurucu beyanına (banka ekstresi) dayanır; Pist raporun sonradan değiştirilmediğini doğrular. “Örnek” etiketli kayıtlar kurgusaldır."
        detail="Her rapor 14 gün geçerlidir; süresi dolan ve sınırlı veriye sahip profiller varsayılan olarak gizlenir. Sözleşme öncesinde resmi belgelerle teyit önerilir."
      />

      {/* Kendi profilini yayınla: yan panel */}
      <SideSheet
        open={showPublish && !!currentShowcase}
        onClose={() => setShowPublish(false)}
        title="Kendi profilimi yayınla"
        subtitle="Kurumlar sizi dizinde görür; nakit ömrünüz ve açığınız paylaşılmaz."
        footer={
          <>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {planTier === 'pro' ? 'Pro önizlemesi açık' : 'Kurucu Pro gerektirir'}
            </span>
            <button
              type="button"
              disabled={publishing || (showcaseHasVkn && !shareVkn)}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-control)' }}
            >
              {planTier === 'free' ? <Lock className="h-3.5 w-3.5" strokeWidth={1.75} /> : <Send className="h-3.5 w-3.5" strokeWidth={1.75} />}
              <span>{publishing ? 'Yayınlanıyor…' : 'Dizinde yayınla'}</span>
            </button>
          </>
        }
      >
        {currentShowcase && (
          <>
            <div className="p-3 text-[12px] space-y-1" style={{ backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-control)' }}>
              <div style={{ color: 'var(--text-secondary)' }}>Profilinizde görünecekler:</div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Pill variant={getTierVariant(currentShowcase.hygiene_tier)}>Veri: {tierLabel(currentShowcase.hygiene_tier)}</Pill>
                <Pill variant="neutral">Sektör ve ürün özeti</Pill>
                <Pill variant="neutral">Rapor tarihi</Pill>
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="pist-pub-sector" className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Sektör</label>
              <select id="pist-pub-sector" value={publishSector} onChange={(e) => setPublishSector(e.target.value)} className="w-full px-2.5 py-1.5 text-[12px]" style={inputStyle}>
                {SECTOR_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="pist-pub-oneliner" className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Tek cümlelik ürün özeti</label>
              <textarea id="pist-pub-oneliner" rows={3} value={publishOneLiner} onChange={(e) => setPublishOneLiner(e.target.value)} maxLength={240} className="w-full px-2.5 py-1.5 text-[12px] resize-none" style={inputStyle} />
              <div className="text-[11px] text-right tabular-nums" style={{ color: 'var(--text-muted)' }}>{publishOneLiner.length}/240</div>
            </div>
            {currentShowcase.hygiene_tier === 'Seviye C' && (
              <label className="flex items-start gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" className="mt-0.5" checked={allowTierC} onChange={(e) => setAllowTierC(e.target.checked)} />
                <span>Veri yeterliliğim “Sınırlı” olsa da profilimin dizinde görünmesini istiyorum (varsayılan: gizli).</span>
              </label>
            )}
            {showcaseHasVkn && (
              <div className="space-y-1">
                <label className="flex items-start gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                  <input type="checkbox" className="mt-0.5" checked={shareVkn} onChange={(e) => setShareVkn(e.target.checked)} />
                  <span>Raporumdaki VKN'nin ({currentShowcase.tax_id_vkn}) herkese açık dizinde görünmesine açıkça onay veriyorum.</span>
                </label>
                {!shareVkn && (
                  <p className="text-[11px] pl-5" style={{ color: 'var(--text-muted)' }}>
                    VKN'yi paylaşmak istemiyorsanız Kokpit'te VKN alanını boşaltıp yeniden analiz edin; yeni rapor VKN'siz imzalanır.
                  </p>
                )}
              </div>
            )}
            {publishFeedback && renderFeedback(publishFeedback)}
          </>
        )}
      </SideSheet>

      {/* Tanışma / pilot talebi: yan panel */}
      <SideSheet
        open={!!contactTarget}
        onClose={() => {
          setContactTarget(null);
          setContactFeedback(null);
        }}
        title={contactTarget ? `Tanışma talebi: ${displayTitle(contactTarget.company_title)}` : 'Tanışma talebi'}
        subtitle={contactLocked ? 'Doğrudan talep Kurumsal Pro ile açılır; Planlar menüsünden önizleyebilirsiniz.' : 'Talebiniz girişime iletilir.'}
        footer={
          <>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Demo: gerçek e-posta gönderilmez.</span>
            <button
              type="button"
              disabled={contactSending}
              onClick={handleSendContact}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderRadius: 'var(--radius-control)' }}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{contactSending ? 'Gönderiliyor…' : 'Talebi gönder'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-1">
          <label htmlFor="pist-c-name" className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Kurum adı</label>
          <input id="pist-c-name" type="text" value={corporateName} onChange={(e) => setCorporateName(e.target.value)} className="w-full px-2.5 py-1.5 text-[12px]" style={inputStyle} />
        </div>
        <div className="space-y-1">
          <label htmlFor="pist-c-mail" className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Kurumsal e-posta</label>
          <input id="pist-c-mail" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-2.5 py-1.5 text-[12px]" style={inputStyle} />
        </div>
        <div className="space-y-1">
          <label htmlFor="pist-c-msg" className="block text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Mesajınız</label>
          <textarea id="pist-c-msg" rows={4} value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} className="w-full px-2.5 py-1.5 text-[12px] resize-none" style={inputStyle} />
        </div>
        {contactFeedback && renderFeedback(contactFeedback)}
      </SideSheet>
    </div>
  );
};
