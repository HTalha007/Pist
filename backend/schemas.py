from typing import List, Optional, Literal, Dict, Any

try:
    from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
    PYDANTIC_V2 = True
except ImportError:
    PYDANTIC_V2 = False
    def ConfigDict(**kwargs):
        return kwargs
    class BaseModel:
        def __init__(self, **kwargs):
            for k, v in kwargs.items():
                setattr(self, k, v)
        def model_dump(self):
            res = {}
            for k, v in self.__dict__.items():
                if isinstance(v, list):
                    res[k] = [item.model_dump() if hasattr(item, "model_dump") else item for item in v]
                elif hasattr(v, "model_dump"):
                    res[k] = v.model_dump()
                else:
                    res[k] = v
            return res
        def dict(self):
            return self.model_dump()

    def Field(*args, default=None, default_factory=None, description="", **kwargs):
        if default_factory is not None:
            return default_factory()
        return default

    def field_validator(*args, **kwargs):
        def decorator(fn):
            return fn
        return decorator

    def model_validator(*args, **kwargs):
        def decorator(fn):
            return fn
        return decorator


ScenarioType = Literal[
    "normal",
    "inflation",
    "usd_plus_25",
    "lose_top_customer",
    "collection_delay_30d",
]


# -------------------------------------------------------------
# 1. TEMEL İŞLEM MODELİ (TRANSACTION)
# -------------------------------------------------------------
class Transaction(BaseModel):
    id: str = Field(..., description="Benzersiz satır kimliği (örn: txn_1)")
    date: str = Field(..., description="İşlem tarihi (YYYY-AA-GG formatında)")
    description: str = Field(..., description="Banka işlem açıklaması")
    amount: float = Field(..., description="İşlem tutarı (pozitif sayı)")
    balance: Optional[float] = Field(default=None, description="İşlem sonrası bakiye")
    direction: Literal["in", "out"] = Field(..., description="Nakit yönü: 'in' (gelir) | 'out' (gider)")
    category: Literal[
        "maas",
        "sgk_vergi",
        "bulut_ai",
        "abonelik",
        "kira_ofis",
        "musteri_geliri",
        "yatirim_fonlama",
        "diger"
    ] = Field(..., description="Sınıflandırılmış harcama/gelir kategorisi")
    currency_exposure: Literal["TRY", "USD"] = Field(
        default="TRY",
        description="Kur kırılganlığı: 'TRY' | 'USD'"
    )
    is_recurring: bool = Field(default=False, description="Düzenli tekrarlayan ödeme mi?")
    vendor_group: Optional[str] = Field(default=None, description="Tedarikçi/Müşteri grup adı")


# -------------------------------------------------------------
# 2. HESAPLAMA İZİ (AUDIT TRAIL)
# -------------------------------------------------------------
class AuditTrail(BaseModel):
    title: str = Field(..., description="Hesaplanan metrik başlığı")
    formula_text: str = Field(..., description="Açık deterministik matematik formülü")
    explanation: str = Field(..., description="Türkçe sade gerekçe açıklaması")
    source_transaction_ids: List[str] = Field(default_factory=list, description="Hesaplamada kullanılan CSV satır ID'leri")
    source_rows_preview: List[Dict[str, Any]] = Field(default_factory=list, description="Kaynak satırların okunabilir önizlemesi")


class AuditTrails(BaseModel):
    runway: AuditTrail
    cash_gap: AuditTrail
    monthly_burn: AuditTrail
    usd_exposure: AuditTrail


# -------------------------------------------------------------
# 3. FİNANSAL METRİKLER (FINANCIAL METRICS)
# -------------------------------------------------------------
class FinancialMetrics(BaseModel):
    current_balance: float = Field(..., description="Son bilinen kasa bakiyesi + ek nakit (TL)")
    monthly_revenue: float = Field(..., description="Aylık ortalama müşteri geliri (TL, yatırımlar hariç)")
    monthly_burn: float = Field(..., description="Aylık ortalama operasyonel gider (TL)")
    net_monthly_burn: float = Field(..., description="Net aylık nakit yakımı (Gider - Müşteri Geliri) (TL)")
    usd_expense_ratio: float = Field(..., description="Toplam gider içindeki USD payı (0.0 - 1.0)")
    runway_months: Optional[float] = Field(default=None, description="Baz nakit ömrü (ay); nakit-pozitif şirkette None (sonsuz), kasa <= 0 ise 0.0")
    is_cash_positive: bool = Field(default=False, description="Aylık müşteri geliri gideri karşılıyor mu?")
    runway_pessimistic: Optional[float] = Field(default=None, description="Kötümser senaryo runway tahmini (ay)")
    runway_optimistic: Optional[float] = Field(default=None, description="İyimser senaryo runway tahmini (ay)")
    cash_gap_date: Optional[str] = Field(default=None, description="Kasanın ilk kez 0'ın altına düştüğü tarih (YYYY-AA-GG)")
    cash_gap_amount: float = Field(default=0.0, description="Nakit açığının oluştuğu ayki tepe açık tutarı (TL)")
    top_customer_name: Optional[str] = Field(default=None, description="En büyük müşteri/gelir kaynağı")
    top_customer_share: float = Field(default=0.0, description="En büyük müşterinin toplam müşteri gelirindeki payı (0.0 - 1.0)")
    data_period_days: int = Field(default=0, description="Ekstredeki kapsanan toplam gün sayısı")
    data_warnings: List[str] = Field(default_factory=list, description="Veri yeterliliği ve uç durum uyarıları")
    assumptions: List[str] = Field(default_factory=list, description="Hesaplamada kullanılan açık model varsayımları")


# -------------------------------------------------------------
# 4. NAKİT PROJEKSİYON NOKTASI (PROJECTION POINT)
# -------------------------------------------------------------
class ProjectionPoint(BaseModel):
    date: str = Field(..., description="Tarih (YYYY-AA-GG)")
    balance: float = Field(..., description="O tarihteki kümülatif bakiye (TL)")
    label: Optional[str] = Field(default=None, description="Önemli nakit hareketi etiketi")
    is_gap_point: bool = Field(default=False, description="Kasanın ilk kez 0'ın altına düştüğü kırılma noktası mı?")


# -------------------------------------------------------------
# 5. PARA HARİTASI (MONEY MAP: DESTEKLER & MÜŞTERİLER)
# -------------------------------------------------------------
class SupportItem(BaseModel):
    id: str
    name: str
    type: Literal["credit", "grant", "geri_odemeli_destek", "tax_relief", "internal"] = Field(..., description="Destek / seçenek tipi")
    category_group: Literal["external_finance", "public_grant", "tax_incentive", "internal_lever"] = Field(
        default="external_finance",
        description="Tarafsız karşılaştırma kategorisi"
    )
    provider: str
    estimated_amount: float
    amount_label: str = Field(..., description="Görsel tutar etiketi (örn: 500.000 TL'ye kadar)")
    timeline: str = Field(..., description="Tahmini sonuçlanma süresi (örn: ~2 hafta, ~2-3 ay)")
    urgency_fit: str = Field(..., description="Açığa yetişme durumu etiketi")
    fit_badge_color: str = Field(default="emerald", description="emerald | amber | blue")
    description: str
    tradeoff_cost: str = Field(default="", description="Maliyet / faiz / efor takası")
    tradeoff_requirement: str = Field(default="", description="Teminat, evrak veya uygunluk şartı")
    source_url: Optional[str] = Field(default=None, description="Resmi program kaynak bağlantısı")
    requires_kvkk_consent: bool = Field(default=False, description="Banka köprü kredisi gibi zorunlu KVKK gerektirir mi?")
    disclaimer: str = Field(
        default="Karar destek amaçlı ön uygunluk bilgisidir; finansal tavsiye, kredi aracılığı veya kurum partnerliği taahhüdü değildir."
    )


class CorporateLead(BaseModel):
    id: str
    company_name: str
    industry: str
    signal_type: str = Field(..., description="İş İlanı Sinyali | Faaliyet Raporu | KAP")
    signal_summary: str = Field(..., description="Açık veriden tespit edilen ihtiyaç sinyali")
    sales_cycle_estimate: str = Field(default="~4-6 ay", description="Tahmini satış döngüsü süresi")
    match_reason: str = Field(..., description="Girişimin ürünüyle örtüşme gerekçesi")
    source: str = Field(default="Örnek Sinyal (Prototip)")
    source_document: Optional[str] = Field(default=None, description="Rapor/ilan kaynak adı")
    source_year: Optional[str] = Field(default=None, description="Kaynak yılı")
    source_section: Optional[str] = Field(default=None, description="Sayfa / bölüm bilgisi")
    accessed_at: Optional[str] = Field(default=None, description="Erişim tarihi (YYYY-AA-GG)")
    is_verified_source: bool = Field(default=False, description="Doğrulanmış somut kamuya açık kaynak mı?")
    prototype_notice: str = Field(
        default="Prototip: gerçek bir satın alma niyeti göstermez.",
        description="Yarışma prototipi şeffaflık uyarısı"
    )
    contact_role_target: str = Field(default="Dijital Dönüşüm / Operasyon Direktörlüğü")


class MoneyMap(BaseModel):
    ranking_reason: str = Field(..., description="Runway süresine göre yapılan tarafsız karar destek açıklaması")
    priority_side: Literal["supports", "corporates"] = Field(
        ...,
        description="Öncelikli odak kolonu: 'supports' (destekler/iç kaldıraçlar) | 'corporates' (müşteriler)"
    )
    supports: List[SupportItem] = Field(default_factory=list, description="Karşılaştırmalı finansman, hibe ve iç seçenekler")
    corporates: List[CorporateLead] = Field(default_factory=list, description="Kamuya açık veri radarı potansiyel kurumsallar")


# -------------------------------------------------------------
# 6. KURUMSAL VİTRİN (İMZALI & İKİ EKSENLİ) & YATIRIMCI ÖZETİ
# -------------------------------------------------------------
class CorporateShowcase(BaseModel):
    # Şirket Kimliği (Doğrulanmamış kurucu beyanı)
    company_title: Optional[str] = Field(default=None, description="Şirket ünvanı (kurucu beyanı)")
    tax_id_vkn: Optional[str] = Field(default=None, description="Vergi Kimlik Numarası (kurucu beyanı)")
    identity_verification_note: str = Field(
        default="Doğrulanmamış kurucu beyanı",
        description="Şirket kimliğinin resmi sicilden teyit edilmediği uyarısı"
    )
    # Eksen 1: Veri Yeterliliği & Operasyonel Hijyen
    hygiene_tier: Literal["Seviye A", "Seviye B", "Seviye C"] = Field(
        ..., description="Veri yeterliliği ve operasyonel ödeme düzeni seviyesi"
    )
    hygiene_badge: str = Field(..., description="Operasyonel Hijyen rozet etiketi")
    tier_criteria: List[str] = Field(default_factory=list, description="Seviyenin dayandığı somut ölçütler")
    late_sgk_payment_detected: bool = Field(default=False, description="SGK/vergi ödemesinde gecikme veya düzensizlik tespit edildi mi?")
    distinct_sgk_months: int = Field(default=0, description="SGK/vergi ödemesi görülen farklı ay sayısı")
    distinct_customer_count: int = Field(default=0, description="Farklı müşteri gelir kaynağı sayısı")
    data_period_days: int = Field(default=0, description="Analiz edilen ekstre gün aralığı")
    regular_sgk_tax: bool = Field(..., description="En az 2 farklı ayda düzenli SGK/Vergi ödemesi var mı?")
    revenue_trend_label: str = Field(..., description="Müşteri tahsilat düzeni özeti")
    operational_continuity_note: str = Field(..., description="Operasyonel ödeme disiplini özeti")
    # Eksen 2: Kaynak Doğrulama Seviyesi
    verification_level: Literal[
        "Seviye 1: Kurucu Beyanı (CSV)",
        "Seviye 2: Resmi Belge",
        "Seviye 3: Açık Bankacılık",
    ] = Field(default="Seviye 1: Kurucu Beyanı (CSV)", description="Veri kaynağının doğrulama düzeyi")
    # Opsiyonel Baz Runway Bandı (Varsayılan: Gizli / None)
    optional_runway_band: Optional[str] = Field(default=None, description="Kurucu isterse paylaşabileceği baz runway aralığı")
    optional_runway_band_basis: str = Field(
        default="Paylaşım açıksa yalnızca baz senaryo runway tahmininden türetilir; kötümser/iyimser aralık ve nakit açığı tutarı hariçtir."
    )
    # Kriptografik Bütünlük & Geçerlilik (Sunucu HMAC-SHA256)
    schema_version: str = Field(default="2.0")
    generated_at: str = Field(..., description="Rapor üretim zamanı (UTC ISO-8601)")
    expires_at: str = Field(..., description="14 günlük geçerlilik bitiş zamanı (UTC ISO-8601)")
    signature_alg: Literal["HMAC-SHA256"] = Field(default="HMAC-SHA256")
    signature: str = Field(..., description="Sunucu tarafında üretilen HMAC-SHA256 imzası")
    # Yasal & Gizlilik Uyarıları
    solvency_disclaimer: str = Field(
        default="Bu rapor yalnızca yüklenen ekstredeki operasyonel ödeme düzenini özetler; likidite, kredi veya iflas etmeme garantisi değildir."
    )
    hidden_sensitive_note: str = Field(
        default="Kesin nakit ömrü (runway_months) ve nakit açığı tutarı (cash_gap_amount) kurumsal gizlilik gereği rapora dahil edilmez."
    )
    # KIRMIZI ÇİZGİ: runway_months ve cash_gap_amount KESİNLİKLE EKLENMEZ!


class ShowcaseVerifyRequest(BaseModel):
    showcase: CorporateShowcase


class ShowcaseVerifyResponse(BaseModel):
    is_valid: bool
    is_expired: bool
    schema_valid: bool = True
    status_label: str
    verified_at: str


class HardQuestion(BaseModel):
    question: str
    draft_answer: str
    source_metric_note: str = Field(default="", description="Cevabın dayandığı finansal metrik kaynağı")


class InvestorSummary(BaseModel):
    runway_months: Optional[float] = None
    cash_gap_date: Optional[str] = None
    cash_gap_amount: float = 0.0
    net_monthly_burn: float
    usd_expense_ratio: float
    top_customer_name: Optional[str] = None
    top_customer_share: float = 0.0
    top_customer_risk: str
    hard_questions: List[HardQuestion] = Field(default_factory=list)


# -------------------------------------------------------------
# 7. AKSİYON MODAL İSTEK & YANITLARI
# -------------------------------------------------------------
class SalesMessageRequest(BaseModel):
    corporate_id: str
    product_description: str = ""


class SalesMessageResponse(BaseModel):
    subject: str
    message: str
    signal_used: str
    target_role: str
    cta_note: str
    disclaimer: str = "Pist mesajı siz onaylamadan otomatik göndermez. Prototip taslağıdır; kişi adı içermez."


class ApplicationPackageRequest(BaseModel):
    support_id: str
    product_description: str = ""
    metrics: Optional[Dict[str, Any]] = None


class ApplicationPackageResponse(BaseModel):
    title: str
    program_name: str
    summary_bullets: List[str]
    financial_snapshot: Dict[str, Any]
    checklist: List[str]
    requires_kvkk_consent: bool = False
    kvkk_notice: str = Field(
        default=(
            "KVKK Aydınlatma Özeti (Taslak — Hukuk İncelemesine Tabidir): Yüklenen banka ekstresi ve içindeki "
            "üçüncü kişi verileri (müşteri adları, çalışan bordro satırları) yalnızca analiz anında bellek içinde "
            "(RAM) işlenir, sunucu diskine/veritabanına kaydedilmez ve uygulama loglarına yazılmaz. Pist hiçbir banka "
            "veya kuruma otomatik veri aktarımı yapmaz; kopyalanan veya indirilen özetin paylaşımında veri sorumlusu "
            "kullanıcının kendisidir."
        )
    )
    disclaimer: str


# -------------------------------------------------------------
# 8. ANA API İSTEK & YANITLARI
# -------------------------------------------------------------
class AnalyzeRequest(BaseModel):
    csv_text: str
    product_description: Optional[str] = "B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ sesli/yazılı asistanı geliştiriyoruz."
    expected_receivable_amount: float = 0.0
    expected_receivable_date: Optional[str] = None
    extra_cash: float = 0.0
    company_title: Optional[str] = None
    tax_id_vkn: Optional[str] = None
    include_runway_band: bool = False


class SimulateRequest(BaseModel):
    transactions: List[Transaction]
    current_balance: float = 482100.0
    expected_receivable_amount: float = 0.0
    expected_receivable_date: Optional[str] = None
    extra_cash: float = 0.0
    scenario: List[ScenarioType] = Field(default_factory=lambda: ["normal"])
    company_title: Optional[str] = None
    tax_id_vkn: Optional[str] = None
    include_runway_band: bool = False

    if PYDANTIC_V2:
        @model_validator(mode="before")
        @classmethod
        def accept_legacy_fx_scenario(cls, data: Any) -> Any:
            if isinstance(data, dict) and "scenario" not in data and "fx_scenario" in data:
                data = dict(data)
                data["scenario"] = data["fx_scenario"]
            return data

        @field_validator("scenario", mode="before")
        @classmethod
        def coerce_scenario_to_list(cls, v: Any) -> Any:
            if v is None:
                return ["normal"]
            if isinstance(v, str):
                return [v]
            return v


class AnalyzeResponse(BaseModel):
    transactions: List[Transaction]
    metrics: FinancialMetrics
    audit_trails: AuditTrails
    projection_series: List[ProjectionPoint]
    money_map: MoneyMap
    corporate_showcase: CorporateShowcase
    investor_summary: InvestorSummary


# -------------------------------------------------------------
# 9. OPT-IN STARTUP DİZİNİ & YETKİ (ENTITLEMENTS) MODELLERİ (FAZ A)
# -------------------------------------------------------------
PlanId = Literal["founder_free", "founder_pro", "corporate_free", "corporate_pro"]


class DirectoryProfile(BaseModel):
    """
    Sıfır-Ham-Veri (DEC-12) ilkesine uygun, yalnızca türetilmiş ve hassas olmayan
    dizin profili. Yasaklı finansal alanlar (runway_months, cash_gap_amount, net_burn,
    current_balance, csv_text) ve seviye geçmişi extra='forbid' ile kesin yasaklanır.
    """
    if PYDANTIC_V2:
        model_config = ConfigDict(extra="forbid")

    id: str = Field(..., description="Dizin profil kimliği")
    company_title: str = Field(..., description="Şirket ünvanı (kurucu beyanı veya örnek veri)")
    sector: str = Field(..., description="Sektör etiketi (örn: B2B AI SaaS)")
    product_one_liner: str = Field(..., description="Tek satırlık ürün özeti")
    hygiene_tier: Literal["Seviye A", "Seviye B", "Seviye C"] = Field(
        ..., description="Anlık veri yeterliliği ve operasyonel hijyen seviyesi (geçmiş tutulmaz)"
    )
    verification_level: Literal[
        "Seviye 1: Kurucu Beyanı (CSV)",
        "Seviye 2: Resmi Belge",
        "Seviye 3: Açık Bankacılık",
    ] = Field(default="Seviye 1: Kurucu Beyanı (CSV)", description="Kaynak doğrulama seviyesi")
    generated_at: str = Field(..., description="Doğrulama / üretim zamanı (UTC ISO-8601)")
    expires_at: str = Field(..., description="14 günlük geçerlilik bitişi (UTC ISO-8601)")
    signature: str = Field(..., description="Sunucu HMAC-SHA256 imzası")
    is_sample: bool = Field(default=False, description="Kurgusal ÖRNEK VERİ kaydı mı?")
    visibility_opt_in: bool = Field(default=True, description="Kurucunun açık görünürlük izni")
    showcase: CorporateShowcase = Field(
        ..., description="Kurumsal değerlendirme ekranında doğrudan doğrulanabilir imzalı vitrin paketi"
    )


class DirectoryListResponse(BaseModel):
    profiles: List[DirectoryProfile] = Field(default_factory=list)
    available_sectors: List[str] = Field(default_factory=list)
    hidden_tier_c_count: int = Field(default=0, description="Varsayılan olarak gizlenen Seviye C profil sayısı")
    hidden_expired_count: int = Field(default=0, description="Süresi dolduğu için otomatik gizlenen profil sayısı")
    trust_boundary_note: str = Field(
        default="HMAC-SHA256 imzası belgenin üretim sonrası bütünlüğünü ve 14 günlük tazeliğini doğrular; kaynak CSV doğruluğunu kanıtlamaz."
    )


class DirectoryPublishRequest(BaseModel):
    showcase: CorporateShowcase
    sector: str = Field(default="B2B AI SaaS")
    product_one_liner: str = Field(..., min_length=5, max_length=240)
    allow_tier_c_visibility: bool = Field(
        default=False,
        description="Seviye C profilinin kurucunun açık tercihiyle dizinde listelenmesine izin ver",
    )
    share_vkn_in_directory: bool = Field(
        default=False,
        description="Vitrin VKN içeriyorsa VKN'nin herkese açık dizinde görünmesine kurucunun açık onayı",
    )


class DirectoryPublishResponse(BaseModel):
    status: str = "published"
    profile: DirectoryProfile
    storage_note: str = "Faz A bellek içi (RAM) oturum dizinine eklendi; ham finansal veri saklanmaz."


class DirectoryContactRequest(BaseModel):
    corporate_name: str = Field(..., min_length=2, max_length=120)
    contact_email: str = Field(
        ...,
        min_length=6,
        max_length=120,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$",
        description="Kurumsal iletişim e-postası (biçim denetimli)",
    )
    message: str = Field(..., min_length=5, max_length=600)


class DirectoryContactResponse(BaseModel):
    status: str = "sent_demo"
    profile_id: str
    company_title: str
    pilot_access_used: bool = False
    note: str = "Faz A demosu: İletişim/pilot talebi sunucu yetki kapısından geçti (gerçek e-posta gönderimi Faz B kapsamındadır)."
