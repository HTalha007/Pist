import os
import sys
import csv
import io
import logging

# backend dizinini python modül arama yoluna ekle
sys.path.insert(0, os.path.dirname(__file__))

from typing import List, Optional
from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from schemas import (
    Transaction,
    AnalyzeRequest,
    SimulateRequest,
    AnalyzeResponse,
    SalesMessageRequest,
    SalesMessageResponse,
    ApplicationPackageRequest,
    ApplicationPackageResponse,
    ShowcaseVerifyRequest,
    ShowcaseVerifyResponse,
    DirectoryListResponse,
    DirectoryPublishRequest,
    DirectoryPublishResponse,
    DirectoryContactRequest,
    DirectoryContactResponse,
)
from engine import run_financial_engine, verify_showcase_package, get_signing_key
from entitlements import check_entitlement, get_plan_catalog, normalize_plan
from directory import (
    DirectoryCapacityError,
    list_directory_profiles,
    publish_directory_profile,
    get_directory_profile_by_id,
)

logger = logging.getLogger("pist.api")

# Üretim ortamında imza anahtarı yoksa açılışta fail-fast kontrolü
if os.environ.get("PIST_ENV", "development").strip().lower() == "production":
    get_signing_key()

app = FastAPI(
    title="Pist (Para Haritası) API",
    description="Erken aşama startup'lar için deterministik nakit açığı karar destek ve Para Haritası motoru",
    version="2.0.0",
)

# CORS yapılandırması
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# KVKK & Log Sızıntı Koruması: Ham CSV/bordro içeriği asla hata loglarına veya yanıtlara sızmaz
@app.exception_handler(Exception)
async def safe_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error on %s %s (%s)", request.method, request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "İşlem sırasında beklenmeyen bir hata oluştu. Lütfen ekstre formatınızı kontrol edip tekrar deneyin."},
    )


# -------------------------------------------------------------
# KIŞI 2 AI_SERVICE BAĞLANTISI VEYA GÜVENLİ MOCK DÜŞÜŞÜ (FALLBACK)
# -------------------------------------------------------------
AI_SERVICE_AVAILABLE = False
try:
    import ai_service
    AI_SERVICE_AVAILABLE = True
    print("[PIST] ai_service başarıyla yüklendi.")
except ImportError:
    print("[PIST] ai_service henüz mevcut değil. Kural tabanlı mock fallback devrede.")


# -------------------------------------------------------------
# KURAL TABANLI MOCK CSV SINIFLANDIRICI
# -------------------------------------------------------------
def parse_csv_with_stats(csv_text: str):
    """Kişi 2'nin modülü gelene kadar ekstreleri deterministik olarak ayrıştırır ve bozuk satır sayısını döner."""
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    transactions: List[Transaction] = []
    skipped_rows = 0

    idx = 1
    for row in reader:
        clean_row = {k.strip().lower() if k else "": v.strip() if v else "" for k, v in row.items()}

        row_id = clean_row.get("id") or f"txn_{idx}"
        date = clean_row.get("tarih") or clean_row.get("date") or ""
        desc = clean_row.get("aciklama") or clean_row.get("description") or ""

        amount_raw = clean_row.get("tutar") or clean_row.get("amount") or ""
        amount_raw = amount_raw.replace(".", "").replace(",", ".").replace("TL", "").replace("TRY", "").strip()
        if not date or not amount_raw:
            skipped_rows += 1
            idx += 1
            continue
        try:
            amount = float(amount_raw)
        except ValueError:
            skipped_rows += 1
            idx += 1
            continue
        if not desc:
            desc = "İşlem"

        bal_raw = clean_row.get("bakiye") or clean_row.get("balance") or ""
        bal_raw = bal_raw.replace(".", "").replace(",", ".").replace("TL", "").replace("TRY", "").strip()
        balance = None
        if bal_raw:
            try:
                balance = float(bal_raw)
            except ValueError:
                balance = None

        direction = "in" if amount > 0 else "out"
        abs_amount = abs(amount)

        desc_lower = desc.lower()
        category = "diger"
        currency = "TRY"
        is_recurring = False
        vendor = None

        if direction == "in":
            # KRİTİK AYRIM: Yatırım / Sermaye transferleri asla müşteri geliri sayılmaz!
            if any(k in desc_lower for k in ["yatirim", "yatırım", "sermaye", "fonlama", "angel", "vc", "hisse", "kredi"]):
                category = "yatirim_fonlama"
                vendor = "Yatırımcı / Köprü Sermaye"
            else:
                category = "musteri_geliri"
                if "e-ticaret" in desc_lower or "pazaryeri" in desc_lower:
                    vendor = "B2B E-Ticaret Müşterisi"
                elif "perakende" in desc_lower:
                    vendor = "B2B Perakende Müşterisi"
                else:
                    vendor = desc.split()[0] if desc.split() else "Müşteri Tahsilatı"
        else:
            if any(k in desc_lower for k in ["maaş", "net maas", "maas", "ücret", "bordro", "huzur"]):
                category = "maas"
                is_recurring = True
                vendor = "Bordrolu Ekip"
            elif any(k in desc_lower for k in ["sgk", "sosyal güvenlik", "vergi", "muhtasar", "kdv", "gib"]):
                category = "sgk_vergi"
                is_recurring = True
                vendor = "SGK ve Gelir İdaresi"
            elif any(k in desc_lower for k in ["openai", "aws", "amazon web", "google cloud", "gcp", "anthropic", "github", "vercel", "cloudflare", "hugging"]):
                category = "bulut_ai"
                currency = "USD"
                is_recurring = True
                if "openai" in desc_lower: vendor = "OpenAI API"
                elif "aws" in desc_lower or "amazon" in desc_lower: vendor = "Amazon Web Services"
                elif "google" in desc_lower: vendor = "Google Cloud"
                elif "anthropic" in desc_lower: vendor = "Anthropic Claude"
                elif "github" in desc_lower: vendor = "GitHub CoPilot"
                elif "vercel" in desc_lower: vendor = "Vercel Hosting"
                else: vendor = "Bulut Sağlayıcı"
            elif any(k in desc_lower for k in ["figma", "notion", "slack", "zoom", "hubspot", "jira", "atlassian", "linear", "sentry"]):
                category = "abonelik"
                currency = "USD"
                is_recurring = True
                if "notion" in desc_lower: vendor = "Notion Labs"
                elif "figma" in desc_lower: vendor = "Figma Design"
                elif "slack" in desc_lower: vendor = "Slack Tech"
                elif "zoom" in desc_lower: vendor = "Zoom Video"
                else: vendor = "SaaS Yazılım"
            elif any(k in desc_lower for k in ["kira", "ofis", "kolektif", "workinton"]):
                category = "kira_ofis"
                is_recurring = True
                vendor = "Ofis & Ortak Alan"
            else:
                category = "diger"
                vendor = desc.split()[0] if desc.split() else "Diğer Harcama"

        transactions.append(
            Transaction(
                id=row_id,
                date=date,
                description=desc,
                amount=abs_amount,
                balance=balance,
                direction=direction,
                category=category,
                currency_exposure=currency,
                is_recurring=is_recurring,
                vendor_group=vendor,
            )
        )
        idx += 1

    return transactions, skipped_rows


def rule_based_classify_csv(csv_text: str) -> List[Transaction]:
    txns, _ = parse_csv_with_stats(csv_text)
    return txns


# -------------------------------------------------------------
# ÖRNEK DEMO CSV VERİSİ (Genel B2B Müşteri İsimleriyle)
# -------------------------------------------------------------
BUILTIN_DEMO_CSV = """id,tarih,aciklama,tutar,bakiye
txn_1,2025-08-15,Kolektif House Ofis Kira,-25000,550000
txn_2,2025-08-20,B2B E-Ticaret Musteri Tahsilat,85000,635000
txn_3,2025-08-26,SGK ve Muhtasar Vergi Odemesi,-52000,583000
txn_4,2025-09-01,Agustos Maas Odemeleri Bordro,-110000,473000
txn_5,2025-09-10,Amazon Web Services AWS Cloud,-24000,449000
txn_6,2025-09-12,OpenAI API Platform Fatura,-18000,431000
txn_7,2025-09-15,Kolektif House Ofis Kira,-25000,406000
txn_8,2025-09-20,B2B E-Ticaret Musteri Tahsilat,80000,486000
txn_9,2025-09-26,SGK ve Muhtasar Vergi Odemesi,-53000,433000
txn_10,2025-10-01,Eylul Maas Odemeleri Bordro,-110000,323000
txn_11,2025-10-10,Amazon Web Services AWS Cloud,-26000,297000
txn_12,2025-10-12,OpenAI API Platform Fatura,-20000,277000
txn_13,2025-10-15,Kolektif House Ofis Kira,-25000,252000
txn_14,2025-10-18,Figma & Notion Yazilim Abonelikleri,-9500,242500
txn_15,2025-10-20,B2B E-Ticaret Musteri Tahsilat,85000,327500
txn_16,2025-10-26,SGK ve Muhtasar Vergi Odemesi,-54000,273500
txn_17,2025-11-01,Ekim Maas Odemeleri Bordro,-115000,158500
txn_18,2025-11-05,Yatirimci Kopru Sermaye Aktarimi,440000,598500
txn_19,2025-11-10,Amazon Web Services AWS Cloud,-28000,570500
txn_20,2025-11-12,OpenAI API Platform Fatura,-22000,548500
txn_21,2025-11-15,Kolektif House Ofis Kira,-25000,523500
txn_22,2025-11-16,B2B E-Ticaret Musteri Tahsilat,85000,608500
txn_23,2025-11-26,SGK ve Muhtasar Vergi Odemesi,-55000,553500"""


# -------------------------------------------------------------
# API ENDPOINT'LERİ
# -------------------------------------------------------------
@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": "Pist (Para Haritası) API",
        "version": "2.0.0",
        "ai_service_available": AI_SERVICE_AVAILABLE,
        "mode": "deterministic_core",
    }


@app.get("/api/demo-csv")
def get_demo_csv():
    """Örnek ekstre içeriği ve startup tanımını döner."""
    demo_file_path = os.path.join(os.path.dirname(__file__), "data", "demo_ekstre.csv")
    csv_content = BUILTIN_DEMO_CSV

    if os.path.exists(demo_file_path):
        try:
            with open(demo_file_path, "r", encoding="utf-8") as f:
                csv_content = f.read()
        except Exception:
            pass

    return {
        "csv_text": csv_content,
        "product_description": "B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ sesli/yazılı asistanı geliştiriyoruz.",
        "expected_receivable_amount": 0.0,
        "expected_receivable_date": None,
        "extra_cash": 0.0,
    }


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_statement(req: AnalyzeRequest):
    """
    Ekstre CSV'sini bellek içinde (RAM) analiz eder; ham CSV içeriği loglanmaz ve kaydedilmez.
    """
    if not req.csv_text or not req.csv_text.strip():
        raise HTTPException(status_code=400, detail="CSV içeriği boş olamaz.")

    transactions: List[Transaction] = []
    skipped_rows = 0
    if AI_SERVICE_AVAILABLE:
        try:
            raw_txns = await ai_service.classify_transactions(req.csv_text)
            transactions = [Transaction(**t) for t in raw_txns]
        except Exception:
            # KVKK: Hata mesajı ham CSV satırı içerebileceğinden yalnızca tip loglanır
            logger.warning("ai_service sınıflandırması fallback'e düştü.")
            transactions, skipped_rows = parse_csv_with_stats(req.csv_text)
    else:
        transactions, skipped_rows = parse_csv_with_stats(req.csv_text)

    if not transactions:
        raise HTTPException(status_code=400, detail="CSV içinde geçerli işlem satırı ayrıştırılamadı.")

    metrics, audit_trails, projection_series, money_map, corporate_showcase, investor_summary = run_financial_engine(
        transactions=transactions,
        expected_receivable_amount=req.expected_receivable_amount,
        expected_receivable_date=req.expected_receivable_date,
        extra_cash=req.extra_cash,
        scenario=["normal"],
        product_description=req.product_description or "",
        company_title=req.company_title,
        tax_id_vkn=req.tax_id_vkn,
        include_runway_band=req.include_runway_band,
        skipped_rows=skipped_rows,
    )

    return AnalyzeResponse(
        transactions=transactions,
        metrics=metrics,
        audit_trails=audit_trails,
        projection_series=projection_series,
        money_map=money_map,
        corporate_showcase=corporate_showcase,
        investor_summary=investor_summary,
    )


@app.post("/api/simulate", response_model=AnalyzeResponse)
async def simulate_scenario(req: SimulateRequest):
    """
    Senaryo şalteri değiştiğinde sıfır AI ile anlık deterministik simülasyon.
    """
    metrics, audit_trails, projection_series, money_map, corporate_showcase, investor_summary = run_financial_engine(
        transactions=req.transactions,
        expected_receivable_amount=req.expected_receivable_amount,
        expected_receivable_date=req.expected_receivable_date,
        extra_cash=req.extra_cash,
        scenario=req.scenario,
        product_description="",
        company_title=req.company_title,
        tax_id_vkn=req.tax_id_vkn,
        include_runway_band=req.include_runway_band,
    )

    return AnalyzeResponse(
        transactions=req.transactions,
        metrics=metrics,
        audit_trails=audit_trails,
        projection_series=projection_series,
        money_map=money_map,
        corporate_showcase=corporate_showcase,
        investor_summary=investor_summary,
    )


@app.post("/api/showcase/verify", response_model=ShowcaseVerifyResponse)
async def verify_showcase(req: ShowcaseVerifyRequest):
    """
    İmzalı Kurumsal Vitrin paketinin HMAC-SHA256 bütünlüğünü ve 14 günlük süresini doğrular (Sıfır-DB).
    """
    return verify_showcase_package(req.showcase)


# -------------------------------------------------------------
# ADIM 3: AKSİYON ENDPOINT'LERİ (MODAL / DRAWER İÇİN)
# -------------------------------------------------------------
@app.post("/api/action/sales-message", response_model=SalesMessageResponse)
async def get_sales_message(req: SalesMessageRequest):
    """
    Seçilen kurumsal kart için kişi adı içermeyen, unvan düzeyi prototip satış mesajı taslağı üretir.
    """
    if AI_SERVICE_AVAILABLE:
        try:
            res = await ai_service.generate_sales_message(
                product_description=req.product_description,
                corporate={"id": req.corporate_id},
                metrics={},
            )
            return SalesMessageResponse(**res)
        except Exception:
            logger.warning("ai_service satış mesajı fallback'e düştü.")

    corp_titles = {
        "corp_garanti": ("Garanti BBVA", "Dijital Müşteri İletişimi Çözümleri (Örnek Sinyal)", "Müşteri Deneyimi & Dijital Dönüşüm Direktörlüğü"),
        "corp_turkcell": ("Turkcell", "Çok Kanallı Yapay Zekâ Asistanı Odağı (Örnek Sinyal)", "Dijital Kanallar ve Süreç İnovasyonu Bölümü"),
        "corp_hepsiburada": ("D-Market Hepsiburada", "Satıcı Paneli LLM Entegrasyonu (Örnek Sinyal)", "Satıcı Operasyonları & B2B Destek Direktörlüğü"),
        "corp_trendyol": ("Trendyol", "Konuşmaya Dayalı Yapay Zekâ Destek Deneyimi (Örnek Sinyal)", "Müşteri Hizmetleri Teknolojileri Liderliği"),
    }
    company_name, signal, target_role = corp_titles.get(
        req.corporate_id, ("Kurumsal Alıcı", "Sektörel İhtiyaç Sinyali (Örnek)", "Dijital Dönüşüm Direktörlüğü")
    )

    subject = f"Öneri: {company_name} Destek ve Operasyon Süreçlerinde Yapay Zekâ Otomasyonu"
    message = (
        f"Sayın {target_role} Ekibi,\n\n"
        f"{company_name} bünyesindeki dijital müşteri deneyimi ve otomasyon çalışmalarınızı ilgiyle takip ediyoruz.\n\n"
        f"Geliştirdiğimiz B2B yapay zekâ asistanı, yazılı ve sesli destek taleplerinin ilk yanıt ve yönlendirme "
        f"süreçlerini otomatikleştirerek operasyonel verimlilik sağlamayı hedeflemektedir.\n\n"
        f"Ekibiniz için 15 dakikalık kısa bir online demo ve pilot değerlendirme çerçevesini paylaşmaktan memnuniyet duyarız.\n\n"
        f"Saygılarımızla,\n"
        f"[Kurucu / Şirket Adınız]"
    )

    return SalesMessageResponse(
        subject=subject,
        message=message,
        signal_used=signal,
        target_role=target_role,
        cta_note="15 dakikalık pilot tanışma çağrısı",
        disclaimer="Pist mesajı siz onaylamadan otomatik göndermez. Prototip taslağıdır; kişi adı içermez ve gerçek satın alma niyeti ifade etmez.",
    )


@app.post("/api/action/application-package", response_model=ApplicationPackageResponse)
async def get_application_package(req: ApplicationPackageRequest):
    """
    Seçilen destek/seçenek için başvuru hazırlık dosyasını üretir.
    Banka kredisinde zorunlu KVKK açık onayı ve BDDK/SPK çekincesi içerir.
    """
    if AI_SERVICE_AVAILABLE:
        try:
            res = await ai_service.generate_application_package(
                product_description=req.product_description,
                support_item={"id": req.support_id},
                metrics=req.metrics or {},
            )
            return ApplicationPackageResponse(**res)
        except Exception:
            logger.warning("ai_service başvuru paketi fallback'e düştü.")

    kvkk_draft = (
        "KVKK Aydınlatma Özeti (Taslak — Hukuk İncelemesine Tabidir): Yüklenen banka ekstresi ve içindeki "
        "üçüncü kişi verileri (müşteri adları, çalışan bordro satırları) yalnızca analiz anında bellek içinde "
        "(RAM) işlenir, sunucu diskine/veritabanına kaydedilmez ve uygulama loglarına yazılmaz. Pist hiçbir banka "
        "veya kuruma otomatik veri aktarımı yapmaz; kopyalanan veya indirilen özetin paylaşımında veri sorumlusu "
        "kullanıcının kendisidir."
    )

    support_meta = {
        "supp_bank_bridge": {
            "name": "Girişimci Bankacılığı Köprü Kredisi",
            "kvkk": True,
            "disclaimer": (
                "Hazırlık formatıdır; Pist BDDK/SPK kapsamında finansal aracılık, kredi tavsiyesi veya banka "
                "partnerliği sunmaz. Faiz, teminat ve onay şartları ilgili bankanın değerlendirmesine tabidir."
            ),
            "checklist": [
                "Son 3 aylık onaylı mizan ve gelir tablosu (mali müşavir onaylı)",
                "Ticaret Sicil Gazetesi ve Güncel İmza Sirküleri",
                "e-Devlet / GİB SGK ve Vergi Borcu Yoktur Belgesi",
                "Pist Operasyonel Nakit Akışı Hazırlık Özeti",
            ],
            "bullets": [
                "Ekstredeki SGK/vergi ödeme düzeni ve fatura nakit döngüsü özetlendi.",
                "Maliyet (faiz/masraf) ve teminat gereksinimi mali müşavirle değerlendirilmelidir.",
                "KVKK açık rıza onayınız ile kendi kanallarınızdan paylaşabileceğiniz metin hazırlanır.",
            ],
        },
        "supp_internal_levers": {
            "name": "İç Nakit Kaldıraçları (Tahsilat & Gider Dengeleme)",
            "kvkk": False,
            "disclaimer": "Karar destek amaçlı iç operasyonel kontrol listesidir; finansal tavsiye değildir.",
            "checklist": [
                "Vadesi yaklaşan B2B faturaların listesi ve erken tahsilat görüşmesi",
                "Yıllık peşin ödeme indirimi sunulabilecek mevcut müşteri listesi",
                "Son 90 günde kullanılmayan SaaS/bulut aboneliklerinin gözden geçirilmesi",
            ],
            "bullets": [
                "Borçlanma, faiz ve hisse sulandırması olmadan nakit döngüsünü rahatlatma seçeneği.",
                "Dış finansman süreçleri devam ederken 1–2 hafta içinde uygulanabilir.",
            ],
        },
        "supp_kosgeb_adv": {
            "name": "KOSGEB İleri Girişimci Destek Programı",
            "kvkk": False,
            "disclaimer": "KOSGEB güncel resmi çağrı kriterlerine ve kurul değerlendirmesine tabidir; kesin onay garantisi değildir.",
            "checklist": [
                "KOSGEB Girişimcilik Sertifikası",
                "İleri Girişimci İş Planı ve Bütçe Projeksiyonu",
                "Yazılım ve Donanım Proforma Faturaları",
                "Şirket İmza Sirküleri ve Faaliyet Belgesi",
            ],
            "bullets": [
                "Teknoloji odaklı yazılım girişimi kategorisi için ön hazırlık kontrol listesi.",
                "Personel ve makine/teçhizat harcamalarının bütçe kalemlerine ayrıştırılması.",
                "Tahmini 2–3 ay değerlendirme süresi nakit akışı planında dikkate alınmalıdır.",
            ],
        },
        "supp_tubitak_1507": {
            "name": "TÜBİTAK 1507 KOBİ Ar-Ge Başlangıç",
            "kvkk": False,
            "disclaimer": "TÜBİTAK TEYDEB güncel çağrı ve hakem onay süreçlerine tabidir.",
            "checklist": [
                "TEYDEB PRODİS Proje Başvuru Formu",
                "Ar-Ge İnovasyon ve Özgün Katkı Raporu",
                "Bordrolu Araştırmacı / Yazılımcı Özgeçmişleri",
                "Ar-Ge Altyapı ve Sunucu Giderleri Tablosu",
            ],
            "bullets": [
                "Ar-Ge proje giderleri için geri ödemesiz hibe seçeneği hazırlık listesi.",
                "Harcama sonrası dönemsel ödeme yapısı nedeniyle kısa vadeli nakit açığına tek başına yetişmeyebilir.",
            ],
        },
        "supp_teknokent_relief": {
            "name": "Teknokent / Ar-Ge SGK ve Vergi İstisnası",
            "kvkk": False,
            "disclaimer": "4691 Sayılı Kanun, yönetici şirket onayı ve mali müşavir değerlendirmesine tabidir.",
            "checklist": [
                "Teknokent Proje Kabul Belgesi veya Ar-Ge Merkezi Onayı",
                "Bordrolu Ar-Ge Personel Listesi",
                "Aylık Muhtasar ve Prim Hizmet Beyannamesi İncelemesi",
            ],
            "bullets": [
                "Ar-Ge personeli SGK işveren payı ve gelir vergisi stopaj istisnası değerlendirmesi.",
                "Kira ve yönetim giderleri ile net tasarruf mali müşavirle hesaplanmalıdır.",
            ],
        },
    }

    meta = support_meta.get(req.support_id, support_meta["supp_bank_bridge"])

    return ApplicationPackageResponse(
        title=f"{meta['name']} — Başvuru Hazırlık Dosyası",
        program_name=meta["name"],
        summary_bullets=meta["bullets"],
        financial_snapshot={
            "runway_months": "4,1 Ay",
            "cash_gap_date": "2026-04-01",
            "cash_gap_amount": "90.317 TL",
            "hygiene_badge": "Operasyonel Hijyen — Kurucu Beyanı (CSV)",
            "regular_sgk_tax": "Ekstre beyanına dayalı kontrol",
        },
        checklist=meta["checklist"],
        requires_kvkk_consent=meta["kvkk"],
        kvkk_notice=kvkk_draft,
        disclaimer=meta["disclaimer"],
    )


# -------------------------------------------------------------
# FAZ A: PLAN / YETKİ KATALOĞU VE BELLEK İÇİ OPT-IN STARTUP DİZİNİ
# -------------------------------------------------------------
@app.get("/api/plans")
def get_plans():
    """Freemium yetki matrisini ve yer tutucu plan kataloğunu döner."""
    return get_plan_catalog()


@app.get("/api/directory", response_model=DirectoryListResponse)
def get_directory(
    sector: Optional[str] = Query(default=None),
    hygiene_tier: Optional[str] = Query(default=None),
    verification_level: Optional[str] = Query(default=None),
    include_tier_c: bool = Query(default=False),
):
    """
    Üyeliksiz ve ücretsiz gezilebilir bellek içi Startup Dizini.
    Sıfır-Ham-Veri (DEC-12): runway_months, cash_gap_amount, ham CSV ve seviye geçmişi asla dönmez.
    Varsayılan görünümde Seviye C ve süresi dolan profiller gizlidir.
    """
    return list_directory_profiles(
        sector=sector,
        hygiene_tier=hygiene_tier,
        verification_level=verification_level,
        include_tier_c=include_tier_c,
    )


@app.post("/api/directory/publish", response_model=DirectoryPublishResponse)
def publish_to_directory(
    req: DirectoryPublishRequest,
    x_pist_plan: Optional[str] = Header(default=None, alias="X-Pist-Plan"),
):
    """
    Kurucunun HMAC-SHA256 imzalı Kurumsal Vitrin paketini bellek içi dizine opt-in yayınlar.
    Yetki kapısı: founder_free -> 403, founder_pro -> 200.
    Faz A notu: plan istemcinin X-Pist-Plan başlığından okunur (demo üyelik önizlemesi);
    kimlik doğrulama ve gerçek abonelik kontrolü Faz B kapsamındadır.
    """
    plan = normalize_plan(x_pist_plan, default_plan="founder_free")
    allowed, reason, _ = check_entitlement(plan, "directory_publish")
    if not allowed:
        raise HTTPException(status_code=403, detail=reason)

    try:
        profile, error_msg = publish_directory_profile(
            showcase=req.showcase,
            sector=req.sector,
            product_one_liner=req.product_one_liner,
            allow_tier_c_visibility=req.allow_tier_c_visibility,
            share_vkn_in_directory=req.share_vkn_in_directory,
        )
    except DirectoryCapacityError as exc:
        raise HTTPException(status_code=429, detail=str(exc))
    if error_msg or profile is None:
        raise HTTPException(status_code=400, detail=error_msg or "Vitrin profili yayınlanamadı.")

    return DirectoryPublishResponse(profile=profile)


@app.post("/api/directory/{profile_id}/contact-request", response_model=DirectoryContactResponse)
def request_directory_contact(
    profile_id: str,
    req: DirectoryContactRequest,
    x_pist_plan: Optional[str] = Header(default=None, alias="X-Pist-Plan"),
):
    """
    Kurumsal alıcının dizindeki bir startup ile doğrudan iletişim / pilot talebi başlatması.
    Yetki kapısı: corporate_free -> 403 (PIST_PILOT_FREE_CORPORATE_ACCESS açık değilse), corporate_pro -> 200.
    Faz A notu: plan istemcinin X-Pist-Plan başlığından okunur; kimlik doğrulama Faz B kapsamındadır.
    """
    plan = normalize_plan(x_pist_plan, default_plan="corporate_free")
    allowed, reason, pilot_used = check_entitlement(plan, "directory_contact_request")
    if not allowed:
        raise HTTPException(status_code=403, detail=reason)

    profile = get_directory_profile_by_id(profile_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Aktif dizin profili bulunamadı veya süresi dolmuş.")

    return DirectoryContactResponse(
        profile_id=profile.id,
        company_title=profile.company_title,
        pilot_access_used=pilot_used,
    )
