from typing import List, Optional, Literal, Dict, Any

try:
    from pydantic import BaseModel, Field
except ImportError:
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
    vendor_group: Optional[str] = Field(default=None, description="Tedarikçi/Müşteri grup adı (örn: AWS, OpenAI, Trendyol)")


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
    runway_months: float = Field(..., description="Kalan nakit ömrü (ay)")
    cash_gap_date: Optional[str] = Field(default=None, description="Kasanın ilk kez 0'ın altına düştüğü kesin tarih (YYYY-AA-GG)")
    cash_gap_amount: float = Field(default=0.0, description="Nakit açığının oluştuğu ayki tepe açık tutarı (TL)")
    top_customer_name: Optional[str] = Field(default=None, description="En büyük müşteri/gelir kaynağı")
    top_customer_share: float = Field(default=0.0, description="En büyük müşterinin toplam müşteri gelirindeki payı (0.0 - 1.0)")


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
    type: Literal["credit", "grant", "tax_relief"] = Field(..., description="Destek tipi")
    provider: str
    estimated_amount: float
    amount_label: str = Field(..., description="Görsel tutar etiketi (örn: 500.000 TL'ye kadar)")
    timeline: str = Field(..., description="Tahmini sonuçlanma süresi (örn: ~2 hafta, ~2-3 ay)")
    urgency_fit: str = Field(..., description="Açığa yetişme durumu (örn: Açığına yetişir)")
    fit_badge_color: str = Field(default="emerald", description="emerald | amber | blue")
    description: str
    requires_kvkk_consent: bool = Field(default=False, description="Banka köprü kredisi gibi zorunlu KVKK gerektirir mi?")
    disclaimer: str = Field(default="Program kriterlerine göre ön uygunluk eşleşmesidir; banka veya kurum partnerliği taahhüdü değildir.")


class CorporateLead(BaseModel):
    id: str
    company_name: str
    industry: str
    signal_type: str = Field(..., description="İş İlanı Sinyali | Faaliyet Raporu | KAP")
    signal_summary: str = Field(..., description="Açık veriden tespit edilen somut ihtiyaç sinyali")
    sales_cycle_estimate: str = Field(default="~4-6 ay", description="Tahmini satış döngüsü süresi")
    match_reason: str = Field(..., description="Girişimin ürünüyle neden tam örtüştüğünün gerekçesi")
    source: str = Field(default="Açık Veri / Şeffaf Derleme")
    contact_role_target: str = Field(default="Dijital Dönüşüm / Operasyon Direktörü")


class MoneyMap(BaseModel):
    ranking_reason: str = Field(..., description="Runway süresine göre yapılan stratejik sıralama gerekçesi")
    priority_side: Literal["supports", "corporates"] = Field(
        ..., 
        description="Öncelikli odak kolonu: 'supports' (destekler) | 'corporates' (müşteriler)"
    )
    supports: List[SupportItem] = Field(default_factory=list, description="Destekler ve köprü kredileri")
    corporates: List[CorporateLead] = Field(default_factory=list, description="Açık veri radarı kurumsal potansiyel alıcılar")


# -------------------------------------------------------------
# 6. KURUMSAL VİTRİN & YATIRIMCI ÖZETİ
# -------------------------------------------------------------
class CorporateShowcase(BaseModel):
    hygiene_badge: str = Field(..., description="Finansal Hijyen Doğrulandı rozeti")
    regular_sgk_tax: bool = Field(..., description="Düzenli SGK ve Vergi ödemesi doğrulandı mı?")
    revenue_trend_label: str = Field(..., description="Müşteri tahsilat ve büyüme eğilimi özeti")
    operational_continuity_note: str = Field(..., description="Operasyonel süreklilik ve disiplin notu")
    hidden_sensitive_note: str = Field(
        default="Ham nakit ömrü ve bakiye detayı kurumsal gizlilik gereği paylaşılmaz.",
        description="Kurumsal tarafta gizlenen hassas veri güvencesi"
    )
    # KESİNLİKLE runway_months ve cash_gap_amount İÇERMEZ!


class HardQuestion(BaseModel):
    question: str
    draft_answer: str


class InvestorSummary(BaseModel):
    runway_months: float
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
    disclaimer: str = "Pist mesajı siz onaylamadan otomatik göndermez."


class ApplicationPackageRequest(BaseModel):
    support_id: str
    product_description: str = ""


class ApplicationPackageResponse(BaseModel):
    title: str
    program_name: str
    summary_bullets: List[str]
    financial_snapshot: Dict[str, Any]
    checklist: List[str]
    requires_kvkk_consent: bool = False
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


class SimulateRequest(BaseModel):
    transactions: List[Transaction]
    current_balance: float = 482100.0
    expected_receivable_amount: float = 0.0
    expected_receivable_date: Optional[str] = None
    extra_cash: float = 0.0
    fx_scenario: Literal["normal", "inflation", "usd_plus_25"] = "normal"


class AnalyzeResponse(BaseModel):
    transactions: List[Transaction]
    metrics: FinancialMetrics
    audit_trails: AuditTrails
    projection_series: List[ProjectionPoint]
    money_map: MoneyMap
    corporate_showcase: CorporateShowcase
    investor_summary: InvestorSummary
