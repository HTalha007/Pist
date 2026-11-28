import os
import json
import hmac
import hashlib
import datetime
import unicodedata
from typing import List, Optional, Tuple, Dict, Any, Union
from schemas import (
    Transaction,
    FinancialMetrics,
    AuditTrail,
    AuditTrails,
    ProjectionPoint,
    SupportItem,
    CorporateLead,
    MoneyMap,
    CorporateShowcase,
    ShowcaseVerifyResponse,
    HardQuestion,
    InvestorSummary,
)

# -------------------------------------------------------------
# KRİPTOGRAFİK İMZALAMA (SUNUCU TARAFI HMAC-SHA256)
# -------------------------------------------------------------
_DEV_FALLBACK_KEY = "pist-local-dev-only-signing-key-do-not-use-in-prod"
_DEV_KEY_WARNED = False


def get_signing_key() -> bytes:
    """
    Ortam değişkeninden HMAC-SHA256 gizli anahtarını okur.
    PIST_ENV=production iken anahtar tanımlı değilse fail-fast hata fırlatır.
    Yerel geliştirmede tek seferlik uyarı basıp sabit yerel dev anahtarını döner.
    """
    global _DEV_KEY_WARNED
    env_key = os.environ.get("PIST_SHOWCASE_SIGNING_KEY", "").strip()
    if env_key:
        return env_key.encode("utf-8")

    pist_env = os.environ.get("PIST_ENV", "development").strip().lower()
    if pist_env == "production":
        raise RuntimeError(
            "PIST_SHOWCASE_SIGNING_KEY ortam değişkeni PIST_ENV=production ortamında zorunludur!"
        )

    if not _DEV_KEY_WARNED:
        print(
            "[PIST WARNING] PIST_SHOWCASE_SIGNING_KEY tanımlı değil. "
            "Yerel geliştirme anahtarı kullanılıyor (üretimde PIST_SHOWCASE_SIGNING_KEY zorunludur)."
        )
        _DEV_KEY_WARNED = True
    return _DEV_FALLBACK_KEY.encode("utf-8")


def _normalize_for_canonical(val: Any) -> Any:
    """Unicode NFC normalizasyonu, sıralı anahtarlar ve deterministik float biçimi."""
    if isinstance(val, dict):
        return {
            unicodedata.normalize("NFC", str(k)): _normalize_for_canonical(v)
            for k, v in sorted(val.items(), key=lambda kv: unicodedata.normalize("NFC", str(kv[0])))
        }
    if isinstance(val, list):
        return [_normalize_for_canonical(item) for item in val]
    if isinstance(val, str):
        return unicodedata.normalize("NFC", val)
    if isinstance(val, bool) or val is None:
        return val
    if isinstance(val, float):
        rounded = round(val, 2)
        return int(rounded) if rounded.is_integer() else rounded
    return val


def canonicalize_showcase_payload(payload: Dict[str, Any]) -> bytes:
    """
    Vitrin payload'unu kanonik UTF-8 JSON baytlarına dönüştürür:
    - Sıralı anahtarlar (sort_keys=True)
    - Boşluksuz ayraçlar (separators=(",", ":"))
    - Unicode NFC normalizasyonu
    - Sabit float biçimi
    """
    clean = {k: v for k, v in payload.items() if k != "signature"}
    normalized = _normalize_for_canonical(clean)
    return json.dumps(
        normalized,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")


def sign_showcase_payload(payload: Dict[str, Any]) -> str:
    """Sunucu tarafında kanonik JSON üzerinden HMAC-SHA256 imzası üretir."""
    canonical_bytes = canonicalize_showcase_payload(payload)
    key = get_signing_key()
    return hmac.new(key, canonical_bytes, hashlib.sha256).hexdigest()


def verify_showcase_package(showcase: CorporateShowcase) -> ShowcaseVerifyResponse:
    """
    İmzalı Kurumsal Vitrin paketini sunucuda doğrular (Sıfır-DB):
    1. HMAC-SHA256 imzası kanonik payload ile eşleşiyor mu?
    2. 14 günlük expires_at süresi dolmuş mu?
    """
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    verified_at = now_utc.isoformat()

    payload_dict = showcase.model_dump() if hasattr(showcase, "model_dump") else dict(showcase.__dict__)
    received_sig = str(payload_dict.get("signature") or "")
    expected_sig = sign_showcase_payload(payload_dict)
    sig_ok = bool(received_sig) and hmac.compare_digest(expected_sig, received_sig)

    is_expired = False
    try:
        exp_str = showcase.expires_at.replace("Z", "+00:00")
        exp_dt = datetime.datetime.fromisoformat(exp_str)
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=datetime.timezone.utc)
        if now_utc > exp_dt:
            is_expired = True
    except Exception:
        is_expired = True

    if not sig_ok:
        return ShowcaseVerifyResponse(
            is_valid=False,
            is_expired=is_expired,
            schema_valid=True,
            status_label="İmza geçersiz: rapor sonradan değiştirilmiş veya başka bir anahtarla üretilmiş olabilir.",
            verified_at=verified_at,
        )

    if is_expired:
        return ShowcaseVerifyResponse(
            is_valid=False,
            is_expired=True,
            schema_valid=True,
            status_label="Raporun 14 günlük geçerlilik süresi dolmuştur; kurucudan güncel rapor talep edin.",
            verified_at=verified_at,
        )

    return ShowcaseVerifyResponse(
        is_valid=True,
        is_expired=False,
        schema_valid=True,
        status_label="Pist tarafından üretildiği ve sonradan değiştirilmediği doğrulandı; içerik kurucu beyanıdır.",
        verified_at=verified_at,
    )


# -------------------------------------------------------------
# YARDIMCI FONKSİYONLAR
# -------------------------------------------------------------
def parse_date(date_str: str) -> datetime.date:
    """Tarih dizgisini datetime.date nesnesine çevirir."""
    try:
        return datetime.datetime.strptime(date_str[:10], "%Y-%m-%d").date()
    except Exception:
        return datetime.date.today()


def format_currency_tr(val: float) -> str:
    """Türkçe para formatı (örn: 125.400 TL)."""
    return f"{val:,.0f} TL".replace(",", ".")


def derive_runway_band(runway_months: Optional[float], include_runway_band: bool) -> Optional[str]:
    """
    Opsiyonel runway bandı yalnızca baz senaryo runway_months değerinden türetilir.
    Varsayılan: Gizli (None).
    """
    if not include_runway_band:
        return None
    if runway_months is None:
        return "Nakit Pozitif"
    if runway_months <= 0:
        return "0 Ay"
    if runway_months < 3.0:
        return "< 3 Ay"
    if runway_months < 6.0:
        return "3–6 Ay"
    if runway_months < 12.0:
        return "6–12 Ay"
    return "12+ Ay"


def evaluate_hygiene_tier(
    transactions: List[Transaction],
    total_days: int,
) -> Tuple[str, str, List[str], bool, int, int, bool]:
    """
    Ay bazlı Operasyonel Hijyen Seviyesi (Seviye A / B / C) ve geç ödeme kontrolü.
    Dönüş: (tier, badge, criteria, late_sgk_detected, distinct_sgk_months, distinct_customers, regular_sgk_tax)
    """
    sgk_txns = sorted(
        [t for t in transactions if t.category == "sgk_vergi" and t.direction == "out"],
        key=lambda t: parse_date(t.date),
    )
    customer_inflows = [
        t for t in transactions if t.direction == "in" and t.category == "musteri_geliri"
    ]

    distinct_sgk_months = len({t.date[:7] for t in sgk_txns if len(t.date) >= 7})
    distinct_customers = len({
        (t.vendor_group or t.description).strip().lower()
        for t in customer_inflows
        if (t.vendor_group or t.description).strip()
    })

    # Geç ödeme tespiti: Ayın 28'inden sonra ödeme veya ardışık SGK ödemeleri arasında > 38 gün boşluk
    late_sgk_detected = False
    sgk_dates = [parse_date(t.date) for t in sgk_txns]
    for d in sgk_dates:
        if d.day > 28:
            late_sgk_detected = True
            break
    if not late_sgk_detected and len(sgk_dates) >= 2:
        for i in range(1, len(sgk_dates)):
            gap_days = (sgk_dates[i] - sgk_dates[i - 1]).days
            if gap_days > 38:
                late_sgk_detected = True
                break

    regular_sgk_tax = distinct_sgk_months >= 2 and not late_sgk_detected

    meets_a_base = total_days >= 60 and distinct_sgk_months >= 2 and distinct_customers >= 2
    if meets_a_base and not late_sgk_detected:
        tier = "Seviye A"
        badge = "Operasyonel Hijyen — Seviye A"
    elif (meets_a_base and late_sgk_detected) or (total_days >= 30 and (distinct_sgk_months >= 1 or distinct_customers >= 1)):
        tier = "Seviye B"
        badge = "Operasyonel Hijyen — Seviye B (Kısmi / Gecikme Notlu)" if late_sgk_detected else "Operasyonel Hijyen — Seviye B (Gelişen Veri)"
    else:
        tier = "Seviye C"
        badge = "Operasyonel Hijyen — Seviye C (Yetersiz Veri)"

    criteria = [
        f"Veri aralığı: {total_days} gün (Seviye A eşiği: ≥60 gün)",
        f"SGK/vergi ödemesi görülen farklı ay sayısı: {distinct_sgk_months} ay (Seviye A eşiği: ≥2 farklı ay)",
        f"Farklı müşteri tahsilat kaynağı: {distinct_customers} kaynak (Seviye A eşiği: ≥2 kaynak)",
        (
            "SGK/vergi ödeme zamanlaması: Gecikme veya düzensiz aralık tespit edildi (Seviye düşürüldü)."
            if late_sgk_detected
            else "SGK/vergi ödeme zamanlaması: Ekstrede gecikme sinyali tespit edilmedi."
        ),
    ]

    return tier, badge, criteria, late_sgk_detected, distinct_sgk_months, distinct_customers, regular_sgk_tax


# -------------------------------------------------------------
# ANA DETERMİNİSTİK FİNANS MOTORU
# -------------------------------------------------------------
def run_financial_engine(
    transactions: List[Transaction],
    expected_receivable_amount: float = 0.0,
    expected_receivable_date: Optional[str] = None,
    extra_cash: float = 0.0,
    fx_scenario: Optional[str] = None,
    scenario: Optional[Union[str, List[str]]] = None,
    product_description: str = "",
    company_title: Optional[str] = None,
    tax_id_vkn: Optional[str] = None,
    include_runway_band: bool = False,
    skipped_rows: int = 0,
) -> Tuple[FinancialMetrics, AuditTrails, List[ProjectionPoint], MoneyMap, CorporateShowcase, InvestorSummary]:
    """
    Sıfır-AI Deterministik Finans Motoru (v2).
    - Tek seferlik sermaye/yatırım girişlerini (yatirim_fonlama) asla müşteri geliri saymaz.
    - 2 Kolonlu Tarafsız Para Haritası üretir.
    - İki eksenli, HMAC-SHA256 imzalı Kurumsal Vitrin ve Yatırımcı Özeti üretir.
    """
    # Senaryo normalizasyonu (hem yeni scenario listesi hem eski fx_scenario desteklenir)
    if scenario is not None:
        active_scenarios = [scenario] if isinstance(scenario, str) else list(scenario)
    elif fx_scenario is not None:
        active_scenarios = [fx_scenario]
    else:
        active_scenarios = ["normal"]

    if not active_scenarios:
        active_scenarios = ["normal"]

    if not transactions:
        now_str = datetime.date.today().strftime("%Y-%m-%d")
        dummy_metrics = FinancialMetrics(
            current_balance=round(extra_cash, 2),
            monthly_revenue=0.0,
            monthly_burn=0.0,
            net_monthly_burn=0.0,
            usd_expense_ratio=0.0,
            runway_months=0.0,
            is_cash_positive=False,
            cash_gap_date=now_str,
            cash_gap_amount=0.0,
            top_customer_name=None,
            top_customer_share=0.0,
            data_period_days=0,
            data_warnings=["Ekstrede işlenebilir satır bulunamadı."],
            assumptions=[],
        )
        dummy_trail = AuditTrail(
            title="Veri Yok",
            formula_text="0 TL",
            explanation="İşlem verisi bulunamadı.",
            source_transaction_ids=[],
            source_rows_preview=[],
        )
        dummy_trails = AuditTrails(
            runway=dummy_trail, cash_gap=dummy_trail, monthly_burn=dummy_trail, usd_exposure=dummy_trail
        )
        dummy_showcase, dummy_investor = build_profiles(
            transactions=[],
            total_days=0,
            runway_months=0.0,
            cash_gap_date=now_str,
            cash_gap_amount=0.0,
            net_monthly_burn=0.0,
            usd_expense_ratio=0.0,
            top_customer_name=None,
            top_customer_share=0.0,
            company_title=company_title,
            tax_id_vkn=tax_id_vkn,
            include_runway_band=include_runway_band,
        )
        dummy_map = MoneyMap(
            ranking_reason="İşlem ekstresi yüklenmedi.",
            priority_side="supports",
            supports=[],
            corporates=[],
        )
        return dummy_metrics, dummy_trails, [], dummy_map, dummy_showcase, dummy_investor

    # 1. Sıralama ve Tarih Aralığı Tespiti
    sorted_txns = sorted(transactions, key=lambda t: parse_date(t.date))
    first_date = parse_date(sorted_txns[0].date)
    last_date = parse_date(sorted_txns[-1].date)

    total_days = max(1, (last_date - first_date).days)
    months_count = max(1.0, round(total_days / 30.4375, 2))

    # 2. Başlangıç Nakdi (Kasa Bakiyesi)
    latest_balance = None
    for txn in reversed(sorted_txns):
        if txn.balance is not None and txn.balance > 0:
            latest_balance = txn.balance
            break

    if latest_balance is None:
        calc_bal = 0.0
        for txn in sorted_txns:
            if txn.direction == "in":
                calc_bal += txn.amount
            else:
                calc_bal -= txn.amount
        latest_balance = max(0.0, calc_bal)

    starting_cash = round(latest_balance + extra_cash, 2)

    # 3. Gelir ve Gider Ayrıştırması (KRİTİK: YATIRIM GİRİŞLERİ GELİR SAYILMAZ)
    customer_inflows = [
        t for t in sorted_txns
        if t.direction == "in" and t.category == "musteri_geliri"
    ]
    outflows = [t for t in sorted_txns if t.direction == "out"]

    total_customer_revenue = sum(t.amount for t in customer_inflows)
    total_expense = sum(t.amount for t in outflows)

    base_monthly_revenue = round(total_customer_revenue / months_count, 2)
    base_monthly_burn = round(total_expense / months_count, 2)

    # USD Gider Oranı Hesabı
    usd_outflows = [t for t in outflows if t.currency_exposure == "USD"]
    total_usd_expense = sum(t.amount for t in usd_outflows)
    usd_expense_ratio = round(total_usd_expense / total_expense, 4) if total_expense > 0 else 0.0

    # En Büyük Müşteri Tespiti (Yalnızca müşteri gelirlerinden)
    customer_group_sums: Dict[str, float] = {}
    for txn in customer_inflows:
        name = txn.vendor_group or txn.description.strip()
        customer_group_sums[name] = customer_group_sums.get(name, 0.0) + txn.amount

    top_customer_name = None
    top_customer_share = 0.0
    if customer_group_sums and total_customer_revenue > 0:
        sorted_customers = sorted(customer_group_sums.items(), key=lambda x: x[1], reverse=True)
        top_customer_name, top_customer_total = sorted_customers[0]
        top_customer_share = round(top_customer_total / total_customer_revenue, 4)

    # 4. Stres Testi (Çoklu Birleşik Senaryo Motoru)
    base_usd_burn = base_monthly_burn * usd_expense_ratio
    base_tl_burn = base_monthly_burn * (1.0 - usd_expense_ratio)

    usd_mult = 1.00
    tl_mult = 1.00
    if "inflation" in active_scenarios:
        usd_mult *= 1.10
        tl_mult *= 1.15
    if "usd_plus_25" in active_scenarios:
        usd_mult *= 1.25
        tl_mult *= 1.05

    final_monthly_burn = round((base_usd_burn * usd_mult) + (base_tl_burn * tl_mult), 2)
    final_monthly_revenue = base_monthly_revenue
    if "lose_top_customer" in active_scenarios and top_customer_share > 0:
        final_monthly_revenue = round(base_monthly_revenue * (1.0 - top_customer_share), 2)

    net_monthly_burn = round(final_monthly_burn - final_monthly_revenue, 2)

    # Runway (Nakit Ömrü) Hesabı, Güven Aralığı ve Kenar Durumları
    is_cash_positive = False
    if starting_cash <= 0:
        runway_months: Optional[float] = 0.0
        runway_pessimistic: Optional[float] = 0.0
        runway_optimistic: Optional[float] = 0.0
    else:
        if net_monthly_burn > 0:
            runway_months = round(starting_cash / net_monthly_burn, 1)
        else:
            runway_months = None
            is_cash_positive = True

        # Kötümser (-%15 gelir, +%10 gider) ve İyimser (+%10 gelir, -%5 gider)
        pess_net_burn = round((final_monthly_burn * 1.10) - (final_monthly_revenue * 0.85), 2)
        runway_pessimistic = round(starting_cash / pess_net_burn, 1) if pess_net_burn > 0 else None

        opt_net_burn = round((final_monthly_burn * 0.95) - (final_monthly_revenue * 1.10), 2)
        runway_optimistic = round(starting_cash / opt_net_burn, 1) if opt_net_burn > 0 else None

    # 5. Tekrarlayan Takvim Kalıpları ve 180 Günlük Günlük Simülasyon
    sgk_txns = [t for t in outflows if t.category == "sgk_vergi"]
    maas_txns = [t for t in outflows if t.category == "maas"]
    cloud_txns = [t for t in outflows if t.category == "bulut_ai"]

    monthly_sgk = round(sum(t.amount for t in sgk_txns) / months_count, 2) if sgk_txns else (final_monthly_burn * 0.22)
    monthly_maas = round(sum(t.amount for t in maas_txns) / months_count, 2) if maas_txns else (final_monthly_burn * 0.40)
    monthly_cloud = round(sum(t.amount for t in cloud_txns) / months_count, 2) if cloud_txns else (final_monthly_burn * 0.15)

    lump_expenses_monthly = monthly_sgk + monthly_maas + monthly_cloud
    daily_general_burn = max(0.0, (final_monthly_burn - lump_expenses_monthly) / 30.0)
    daily_general_revenue = max(0.0, (final_monthly_revenue * 0.4) / 30.0)

    sim_balance = starting_cash
    cash_gap_date = None
    cash_gap_amount = 0.0
    min_sim_balance = starting_cash

    projection_daily: List[Tuple[datetime.date, float, Optional[str], bool]] = []
    receivable_applied = False
    delay_30d = "collection_delay_30d" in active_scenarios
    rec_target_date = parse_date(expected_receivable_date) if expected_receivable_date else None
    if delay_30d and rec_target_date:
        rec_target_date = rec_target_date + datetime.timedelta(days=30)
    default_rec_day_idx = 60 if delay_30d else 30

    current_sim_date = last_date
    for day_idx in range(1, 181):
        current_sim_date += datetime.timedelta(days=1)
        day_of_month = current_sim_date.day

        label = None
        is_gap_point = False

        # collection_delay_30d aktifse ilk 30 gün tüm müşteri tahsilatları ötelenir
        if not delay_30d or day_idx > 30:
            sim_balance += daily_general_revenue
        sim_balance -= daily_general_burn

        if expected_receivable_amount > 0 and not receivable_applied:
            if rec_target_date and current_sim_date == rec_target_date:
                sim_balance += expected_receivable_amount
                receivable_applied = True
                label = f"Tahsilat (+{format_currency_tr(expected_receivable_amount)})"
            elif not rec_target_date and day_idx == default_rec_day_idx:
                sim_balance += expected_receivable_amount
                receivable_applied = True
                label = f"Tahsilat (+{format_currency_tr(expected_receivable_amount)})"

        if day_of_month == 1:
            sim_balance -= monthly_maas
            label = "Maaş Ödemeleri"
        if day_of_month == 12:
            sim_balance -= monthly_cloud
            label = "Bulut & AI"
        if day_of_month == 15 and final_monthly_revenue > 0 and (not delay_30d or day_idx > 30):
            sim_balance += (final_monthly_revenue * 0.6)
            label = "Ana Müşteri Tahsilatı"
        if day_of_month == 26:
            sim_balance -= monthly_sgk
            label = "SGK & Vergi"

        if sim_balance < 0:
            if sim_balance < min_sim_balance:
                min_sim_balance = sim_balance
            if cash_gap_date is None:
                cash_gap_date = current_sim_date.strftime("%Y-%m-%d")
                cash_gap_amount = round(abs(sim_balance), 2)
                is_gap_point = True
                label = f"Nakit Açığı ({format_currency_tr(abs(sim_balance))})"

        projection_daily.append((current_sim_date, round(sim_balance, 2), label, is_gap_point))

    projection_series: List[ProjectionPoint] = [
        ProjectionPoint(
            date=last_date.strftime("%Y-%m-%d"),
            balance=starting_cash,
            label="Başlangıç Kasa Bakiyesi",
            is_gap_point=False,
        )
    ]
    for idx, (p_date, p_bal, p_label, p_is_gap) in enumerate(projection_daily):
        p_date_str = p_date.strftime("%Y-%m-%d")
        if idx % 7 == 0 or p_is_gap or (p_label and len(projection_series) < 35):
            projection_series.append(
                ProjectionPoint(
                    date=p_date_str,
                    balance=p_bal,
                    label=p_label,
                    is_gap_point=p_is_gap,
                )
            )

    # 6. Hesaplama İzi (Audit Trail)
    source_preview_rows = [
        {"id": t.id, "date": t.date, "description": t.description, "amount": t.amount, "category": t.category}
        for t in sorted_txns[:6]
    ]

    runway_formula_str = (
        f"{format_currency_tr(starting_cash)} Başlangıç Kasası ÷ {format_currency_tr(net_monthly_burn)} Net Aylık Yakım = {runway_months:.1f} Ay"
        if runway_months is not None
        else f"Müşteri Geliri ({format_currency_tr(final_monthly_revenue)}) ≥ Aylık Gider ({format_currency_tr(final_monthly_burn)}) → Nakit Pozitif (∞)"
    )
    runway_trail = AuditTrail(
        title="Nakit Ömrü (Runway) Formülü",
        formula_text=runway_formula_str,
        explanation="Başlangıç nakdi, en son işlem bakiyesi ile ek nakdin toplamıdır. Net yakım, tekrarlayan giderlerden yalnızca müşteri tahsilatları düşülerek hesaplanır (tek seferlik yatırım sermayeleri hariçtir).",
        source_transaction_ids=[t.id for t in sorted_txns[-10:]],
        source_rows_preview=source_preview_rows,
    )

    gap_trail_formula = (
        f"Tahmini Sıfırlanma Tarihi: {cash_gap_date or '180+ Gün Pozitif'} | İlk Açık Tutarı: {format_currency_tr(cash_gap_amount)}"
        if cash_gap_date
        else "180 Günlük Simülasyonda Bakiye Pozitif Kalmaktadır"
    )
    cash_gap_trail = AuditTrail(
        title="Nakit Açığı Hesaplama İzi",
        formula_text=gap_trail_formula,
        explanation="Maaş (1'i), Bulut faturaları (12'si) ve SGK/Vergi yükümlülüklerinin (26'sı) takvim çakışmalarıyla nakit bakiyesinin sıfırın altına indiği ilk gün hesaplanmıştır.",
        source_transaction_ids=[t.id for t in (sgk_txns + maas_txns + cloud_txns)[:10]],
        source_rows_preview=[
            {"id": t.id, "date": t.date, "description": t.description, "amount": t.amount, "category": t.category}
            for t in (sgk_txns + maas_txns)[:5]
        ],
    )

    monthly_burn_trail = AuditTrail(
        title="Aylık Operasyonel Yakım İzi",
        formula_text=f"{format_currency_tr(final_monthly_burn)} Brüt Gider - {format_currency_tr(final_monthly_revenue)} Düzenli Müşteri Geliri = {format_currency_tr(net_monthly_burn)} Net Yakım",
        explanation=f"Son {months_count} aylık toplam {format_currency_tr(total_expense)} operasyonel gider ile {format_currency_tr(total_customer_revenue)} müşteri tahsilatının aylık ortalamasıdır.",
        source_transaction_ids=[t.id for t in outflows[:10]],
        source_rows_preview=[
            {"id": t.id, "date": t.date, "description": t.description, "amount": t.amount, "category": t.category}
            for t in outflows[:5]
        ],
    )

    usd_exposure_trail = AuditTrail(
        title="Döviz Kırılganlığı ve Kur Şoku İzi",
        formula_text=f"{format_currency_tr(total_usd_expense)} USD Gideri ÷ {format_currency_tr(total_expense)} Toplam Gider = %{usd_expense_ratio * 100:.1f}",
        explanation="Ekstredeki OpenAI, AWS, GitHub, Vercel, Google Cloud ve SaaS sağlayıcılarına yapılan ödemelerin toplam gider içindeki tahmini payıdır.",
        source_transaction_ids=[t.id for t in usd_outflows[:10]],
        source_rows_preview=[
            {"id": t.id, "date": t.date, "description": t.description, "amount": t.amount, "category": t.category}
            for t in usd_outflows[:5]
        ],
    )

    audit_trails = AuditTrails(
        runway=runway_trail,
        cash_gap=cash_gap_trail,
        monthly_burn=monthly_burn_trail,
        usd_exposure=usd_exposure_trail,
    )

    # Açık varsayımlar ve temel veri uyarıları
    assumptions = [
        "Analiz tek banka hesabı ekstresi üzerinden yapılır; kredi kartı, diğer banka hesapları ve POS blokajları dahil değildir.",
        "Bulut/AI ve SaaS abonelikleri anahtar kelime eşleşmesiyle USD gideri olarak sınıflandırılmıştır.",
        "Projeksiyon geçmiş aylık ortalamaları baz alır; mevsimsellik, KDV mahsuplaşması ve planlı personel artışı dahil değildir.",
    ]
    data_warnings: List[str] = []
    if total_days < 60:
        data_warnings.append(f"Ekstre dönemi {total_days} gün (<60 gün); aylık ortalama ve runway tahmini yüksek hata payı içerebilir.")
    if len(sgk_txns) == 0:
        data_warnings.append("Ekstrede SGK/vergi ödemesi tespit edilmedi; şirket yeni olabilir veya farklı hesaptan ödeniyor olabilir.")
    if skipped_rows > 0:
        data_warnings.append(f"CSV ayrıştırmasında biçimi bozuk {skipped_rows} satır atlandı.")

    # 7. İki Kolonlu Tarafsız Para Haritası
    money_map = build_money_map(runway_months=runway_months, product_description=product_description)

    # 8. İki Eksenli, İmzalı Kurumsal Vitrin ve Yatırımcı Özeti
    corporate_showcase, investor_summary = build_profiles(
        transactions=sorted_txns,
        total_days=total_days,
        runway_months=runway_months,
        cash_gap_date=cash_gap_date,
        cash_gap_amount=cash_gap_amount,
        net_monthly_burn=net_monthly_burn,
        usd_expense_ratio=usd_expense_ratio,
        top_customer_name=top_customer_name,
        top_customer_share=top_customer_share,
        company_title=company_title,
        tax_id_vkn=tax_id_vkn,
        include_runway_band=include_runway_band,
    )

    # 9. Nihai Metrikler
    metrics = FinancialMetrics(
        current_balance=starting_cash,
        monthly_revenue=final_monthly_revenue,
        monthly_burn=final_monthly_burn,
        net_monthly_burn=net_monthly_burn,
        usd_expense_ratio=usd_expense_ratio,
        runway_months=runway_months,
        is_cash_positive=is_cash_positive,
        runway_pessimistic=runway_pessimistic,
        runway_optimistic=runway_optimistic,
        cash_gap_date=cash_gap_date,
        cash_gap_amount=cash_gap_amount,
        top_customer_name=top_customer_name,
        top_customer_share=top_customer_share,
        data_period_days=total_days,
        data_warnings=data_warnings,
        assumptions=assumptions,
    )

    return metrics, audit_trails, projection_series, money_map, corporate_showcase, investor_summary


def _load_verified_supports(runway_months: Optional[float]) -> List[SupportItem]:
    """
    backend/data/grants.json dosyasındaki doğrulanmış destek verilerini okur ve
    Kişi 3'ün tarafsız iç kaldıraç seçeneği (supp_internal_levers) ile birleştirir.
    """
    internal_lever = SupportItem(
        id="supp_internal_levers",
        name="İç Nakit Kaldıraçları (Tahsilat & Gider Dengeleme)",
        type="internal",
        category_group="internal_lever",
        provider="Şirket İçi Operasyon",
        estimated_amount=0.0,
        amount_label="Borçsuz / %0 Faiz",
        timeline="1–2 hafta",
        urgency_fit="Açığına yetişir",
        fit_badge_color="emerald",
        description="Mevcut müşterilerden erken tahsilat/yıllık peşin anlaşma ve gereksiz SaaS/bulut harcamalarının optimizasyonu.",
        tradeoff_cost="Faiz ve hisse sulandırması yoktur; erken ödeme indirimi gerektirebilir.",
        tradeoff_requirement="Mevcut müşteri anlaşmaları ve gider kalemlerinin kurucu tarafından gözden geçirilmesi.",
        source_url=None,
        requires_kvkk_consent=False,
        disclaimer="Karar destek amaçlı iç operasyonel seçenektir; mali müşavirinizle birlikte değerlendiriniz.",
    )

    grants_path = os.path.join(os.path.dirname(__file__), "data", "grants.json")
    if not os.path.exists(grants_path):
        return []

    try:
        with open(grants_path, "r", encoding="utf-8") as f:
            raw_grants = json.load(f)
        if not isinstance(raw_grants, list) or not raw_grants:
            return []
    except Exception:
        return []

    type_map = {
        "kredi": ("credit", "external_finance"),
        "credit": ("credit", "external_finance"),
        "geri_odemeli_destek": ("geri_odemeli_destek", "public_grant"),
        "hibe": ("grant", "public_grant"),
        "grant": ("grant", "public_grant"),
        "vergi_istisnasi": ("tax_relief", "tax_incentive"),
        "tax_relief": ("tax_relief", "tax_incentive"),
        "internal": ("internal", "internal_lever"),
    }
    tradeoff_cost_by_id = {
        "supp_bank_bridge": "Faiz, BSMV ve dosya masrafı içerir (sulandırmasız).",
        "supp_kgf_tech": "Faiz, kefalet komisyonu ve dosya masrafı içerir (sulandırmasız).",
        "supp_kosgeb_adv": "Faizsiz geri ödemeli destek (24 ay proje + 12 ay ödemesiz dönem + 4 taksit); başvuru ve raporlama eforu gerektirir.",
        "supp_tubitak_1507": "Hisse sulandırması ve faiz yok; harcama sonrası dönemsel ödeme ve YMM raporlaması gerektirir.",
        "supp_teknokent_relief": "Kira ve teknokent yönetim gideri karşılığı kalıcı aylık bordro ve stopaj tasarrufu.",
        "supp_eturquality": "Harcama önce şirketten çıkar; belgelenen yurt dışı pazarlama/fuar giderlerinin bir kısmı sonradan karşılanır.",
    }
    default_cost_by_type = {
        "credit": "Faiz ve dosya masrafı içerir (sulandırmasız).",
        "geri_odemeli_destek": "Faizsiz geri ödemeli; başvuru ve dönemsel raporlama eforu gerektirir.",
        "grant": "Karşılıksız hibe; harcama sonrası belgeleme ve raporlama gerektirir.",
        "tax_relief": "Yasal istisna; düzenli beyanname ve mali müşavir takibi gerektirir.",
        "internal": "Borç ve hisse sulandırması yoktur.",
    }

    rw = 12.0 if runway_months is None else max(0.0, float(runway_months))
    loaded: List[SupportItem] = []

    for g in raw_grants:
        if not isinstance(g, dict) or not g.get("id") or not g.get("name"):
            continue
        raw_type = str(g.get("type", "hibe")).strip().lower()
        mapped_type, cat_group = type_map.get(raw_type, ("grant", "public_grant"))
        timeline_m = float(g.get("estimated_timeline_months", 2.5) or 2.5)

        if timeline_m <= max(0.75, rw * 0.45):
            urgency_fit = "Açığına yetişir"
            badge_color = "emerald"
        elif timeline_m <= rw:
            urgency_fit = "Sınırda yetişir — paralel başlat"
            badge_color = "amber"
        else:
            urgency_fit = "Açık sonrası için — orta vadeli"
            badge_color = "blue"

        criteria = g.get("eligibility_criteria") or []
        req_text = (
            "; ".join(str(c).strip() for c in criteria[:2] if str(c).strip())
            if isinstance(criteria, list) and criteria
            else "Program resmi çağrı uygunluk kriterleri ve evrak değerlendirmesi."
        )
        cost_text = tradeoff_cost_by_id.get(g["id"]) or default_cost_by_type.get(mapped_type, "Program koşullarına tabidir.")

        loaded.append(
            SupportItem(
                id=str(g["id"]),
                name=str(g["name"]),
                type=mapped_type,
                category_group=cat_group,
                provider=str(g.get("provider") or "Program Yürütücüsü"),
                estimated_amount=float(g.get("estimated_amount") or 0.0),
                amount_label=str(g.get("max_amount_label") or g.get("amount_label") or "Program kriterlerine göre"),
                timeline=str(g.get("estimated_timeline_label") or g.get("timeline") or "Program takvimine göre"),
                urgency_fit=urgency_fit,
                fit_badge_color=badge_color,
                description=str(g.get("description") or ""),
                tradeoff_cost=cost_text,
                tradeoff_requirement=req_text,
                source_url=g.get("source_url") or None,
                requires_kvkk_consent=bool(g.get("requires_kvkk_consent", mapped_type == "credit")),
                disclaimer=str(
                    g.get("disclaimer")
                    or "Karar destek amaçlı ön uygunluk bilgisidir; finansal tavsiye, kredi aracılığı veya kurum partnerliği taahhüdü değildir."
                ),
            )
        )

    if not loaded:
        return []

    # Tarafsızlık kuralı (DEC-10): İç nakit kaldıraçları her zaman görünür kalsın
    insert_idx = 1 if loaded and loaded[0].id == "supp_bank_bridge" else 0
    loaded.insert(insert_idx, internal_lever)
    return loaded


def build_money_map(runway_months: Optional[float], product_description: str = "") -> MoneyMap:
    """Runway süresine göre finansman, iç kaldıraç ve kurumsal müşteri seçeneklerini tarafsız olarak sıralar."""
    supports = _load_verified_supports(runway_months)
    if not supports:
        supports = [
            SupportItem(
                id="supp_bank_bridge",
                name="Girişimci Bankacılığı Köprü Kredisi",
                type="credit",
                category_group="external_finance",
                provider="Girişimci Bankacılığı Ekipleri",
                estimated_amount=500000.0,
                amount_label="500.000 TL'ye kadar",
                timeline="~2–4 hafta (tahmini)",
                urgency_fit="Kısa Vadeli Seçenek",
                fit_badge_color="emerald",
                description="Düzenli operasyonel nakit döngüsüne sahip şirketlerin değerlendirebileceği kısa vadeli kredi seçeneği.",
                tradeoff_cost="Faiz, BSMV ve dosya masrafı içerir (sulandırmasız).",
                tradeoff_requirement="Banka kredi skoru, teminat/kefalet ve resmi mizan incelemesi gerekir.",
                requires_kvkk_consent=True,
                disclaimer="Hazırlık formatıdır; BDDK/SPK kapsamında kredi aracılığı, tavsiye veya kesin onay taahhüdü değildir.",
            ),
            SupportItem(
                id="supp_internal_levers",
                name="İç Nakit Kaldıraçları (Tahsilat & Gider Dengeleme)",
                type="internal",
                category_group="internal_lever",
                provider="Şirket İçi Operasyon",
                estimated_amount=0.0,
                amount_label="Borçsuz / %0 Faiz",
                timeline="1–2 hafta",
                urgency_fit="Düşük Maliyetli Alternatif",
                fit_badge_color="emerald",
                description="Mevcut müşterilerden erken tahsilat/yıllık peşin anlaşma ve gereksiz SaaS/bulut harcamalarının optimizasyonu.",
                tradeoff_cost="Faiz ve hisse sulandırması yoktur; erken ödeme indirimi gerektirebilir.",
                tradeoff_requirement="Mevcut müşteri anlaşmaları ve gider kalemlerinin kurucu tarafından gözden geçirilmesi.",
                requires_kvkk_consent=False,
                disclaimer="Karar destek amaçlı iç operasyonel seçenektir; mali müşavirinizle birlikte değerlendiriniz.",
            ),
            SupportItem(
                id="supp_kosgeb_adv",
                name="KOSGEB Girişimci Destek Programı – İş Geliştirme Desteği",
                type="geri_odemeli_destek",
                category_group="public_grant",
                provider="KOSGEB",
                estimated_amount=2250000.0,
                amount_label="2.250.000 TL'ye kadar, %80 oranında, faizsiz geri ödemeli",
                timeline="Yaklaşık 3–4 ay (tahmini)",
                urgency_fit="Orta Vadeli Destek",
                fit_badge_color="amber",
                description="Bilgisayar programlama, veri işleme ve Ar-Ge işletmeleri için faizsiz geri ödemeli destek.",
                tradeoff_cost="Faizsiz geri ödemeli; başvuru ve raporlama eforu gerektirir.",
                tradeoff_requirement="KOSGEB uygunluk kriterleri, iş geliştirme planı ve kurul değerlendirmesi.",
                requires_kvkk_consent=False,
                disclaimer="Program başvuru koşulları ve güncel çağrı bütçe kriterlerine tabidir.",
            ),
            SupportItem(
                id="supp_tubitak_1507",
                name="TÜBİTAK 1507 – KOBİ Ar-Ge Başlangıç Destek Programı",
                type="grant",
                category_group="public_grant",
                provider="TÜBİTAK TEYDEB",
                estimated_amount=0.0,
                amount_label="Ar-Ge proje giderlerine %75 hibe (çağrı üst sınırına göre)",
                timeline="Yaklaşık 6–7 ay (tahmini)",
                urgency_fit="Açık sonrası için — orta vadeli",
                fit_badge_color="blue",
                description="Personel ve Ar-Ge proje giderleri için geri ödemesiz hibe seçeneği.",
                tradeoff_cost="Hisse sulandırması ve faiz yok; harcama sonrası dönemsel ödeme yapılır.",
                tradeoff_requirement="Ar-Ge özgünlük kriterleri, hakem değerlendirmesi ve YMM raporu.",
                requires_kvkk_consent=False,
                disclaimer="TÜBİTAK TEYDEB güncel çağrı ve hakem değerlendirme sürecine tabidir.",
            ),
            SupportItem(
                id="supp_teknokent_relief",
                name="Teknopark Ar-Ge Personeli Vergi ve SGK Teşviki (4691 Sayılı Kanun)",
                type="tax_relief",
                category_group="tax_incentive",
                provider="Teknoloji Geliştirme Bölgeleri (4691 Sayılı Kanun)",
                estimated_amount=0.0,
                amount_label="Gelir vergisi stopajı ve SGK işveren hissesi teşviki",
                timeline="1–2 ay (başvuru sonrası sürekli)",
                urgency_fit="Yasal Teşvik",
                fit_badge_color="emerald",
                description="4691 sayılı kanun kapsamında Ar-Ge personeli SGK işveren payı ve gelir vergisi stopaj istisnası.",
                tradeoff_cost="Kira ve teknokent yönetim gideri karşılığı kalıcı aylık bordro tasarrufu.",
                tradeoff_requirement="Teknokent proje kabulü ve yönetici şirket onayı gerekir.",
                requires_kvkk_consent=False,
                disclaimer="4691 sayılı kanun ve mali müşavir değerlendirmesine tabidir.",
            ),
        ]

    # Sağ Kolon: Gerçek Kurumlar (Kaynak Şeffaflığı + Prototip Uyarısı)
    corporates = [
        CorporateLead(
            id="corp_garanti",
            company_name="Garanti BBVA",
            industry="Dijital Bankacılık ve Operasyon",
            signal_type="Örnek Sinyal (Prototip)",
            signal_summary="Yapay zekâ tabanlı müşteri iletişim çözümleri ve çağrı merkezi otomasyonu odağı.",
            sales_cycle_estimate="~4–6 ay",
            match_reason="Ürün tanımınızdaki B2B müşteri destek otomasyonu odağıyla sektörel örtüşme (anahtar kelime eşleşmesi).",
            source="Örnek Sinyal (Prototip)",
            source_document=None,
            source_year="2026",
            source_section=None,
            accessed_at=None,
            is_verified_source=False,
            prototype_notice="Prototip: gerçek bir satın alma niyeti göstermez.",
            contact_role_target="Müşteri Deneyimi & Dijital Dönüşüm Direktörlüğü",
        ),
        CorporateLead(
            id="corp_turkcell",
            company_name="Turkcell",
            industry="Telekom & Dijital Müşteri Deneyimi",
            signal_type="Örnek Sinyal (Prototip)",
            signal_summary="Çok kanallı (omni-channel) yapay zekâ asistanı ve dijital kanal verimliliği odağı.",
            sales_cycle_estimate="~4–5 ay",
            match_reason="Çok kanallı B2B müşteri destek çözümünüzle sektörel ihtiyaç örtüşmesi (anahtar kelime eşleşmesi).",
            source="Örnek Sinyal (Prototip)",
            source_document=None,
            source_year="2026",
            source_section=None,
            accessed_at=None,
            is_verified_source=False,
            prototype_notice="Prototip: gerçek bir satın alma niyeti göstermez.",
            contact_role_target="Dijital Kanallar ve Süreç İnovasyonu Bölümü",
        ),
        CorporateLead(
            id="corp_hepsiburada",
            company_name="D-Market Hepsiburada",
            industry="E-Ticaret & Pazaryeri Operasyonları",
            signal_type="Örnek Sinyal (Prototip)",
            signal_summary="Pazaryeri satıcı panelinde satıcı sorularını otomatik yanıtlama ve LLM entegrasyonu odağı.",
            sales_cycle_estimate="~3–5 ay",
            match_reason="E-ticaret satıcı destek ve sipariş otomasyonu kapsamıyla sektörel örtüşme.",
            source="Örnek Sinyal (Prototip)",
            source_document=None,
            source_year="2026",
            source_section=None,
            accessed_at=None,
            is_verified_source=False,
            prototype_notice="Prototip: gerçek bir satın alma niyeti göstermez.",
            contact_role_target="Satıcı Operasyonları & B2B Destek Direktörlüğü",
        ),
        CorporateLead(
            id="corp_trendyol",
            company_name="Trendyol",
            industry="E-Ticaret Marketplace",
            signal_type="Örnek Sinyal (Prototip)",
            signal_summary="Müşteri hizmetlerinde konuşmaya dayalı yapay zekâ ve self-servis destek deneyimi odağı.",
            sales_cycle_estimate="~4–6 ay",
            match_reason="E-ticaret ve müşteri deneyimi otomasyonu ürün tanımınızla sektörel örtüşme.",
            source="Örnek Sinyal (Prototip)",
            source_document=None,
            source_year="2026",
            source_section=None,
            accessed_at=None,
            is_verified_source=False,
            prototype_notice="Prototip: gerçek bir satın alma niyeti göstermez.",
            contact_role_target="Müşteri Hizmetleri Teknolojileri Liderliği",
        ),
    ]

    # Tarafsız Karar Desteği Sıralama Açıklaması
    if runway_months is not None and runway_months < 5.5:
        priority_side = "supports"
        ranking_reason = (
            f"Tahmini baz nakit ömrünüz ~{runway_months:.1f} ay görünmektedir. Kurumsal B2B satış döngüleri ortalama "
            f"4–6 ay sürdüğünden, tek başına kısa vadeli nakit açığına yetişmeyebilir. Aşağıda iç operasyonel kaldıraçlar "
            f"(tahsilat/gider), kısa vadeli finansman ve hibe seçenekleri maliyet/şart takaslarıyla birlikte karşılaştırmalı "
            f"olarak listelenmiştir; kurumsal görüşmeleri paralel değerlendirebilirsiniz. (Karar destek bilgisidir; "
            f"finansal tavsiye değildir.)"
        )
    else:
        priority_side = "corporates"
        runway_desc = "nakit pozitif" if runway_months is None else f"~{runway_months:.1f} ay"
        ranking_reason = (
            f"Tahmini nakit durumunuz ({runway_desc}) kurumsal satış döngülerini karşılayabilecek aralıktadır. "
            f"Gelir çeşitlendirme için kurumsal müşteri fırsatlarını değerlendirebilir; destek ve iç optimizasyon "
            f"seçeneklerini maliyet/şartlarına göre karşılaştırabilirsiniz. (Karar destek bilgisidir; finansal tavsiye değildir.)"
        )

    return MoneyMap(
        ranking_reason=ranking_reason,
        priority_side=priority_side,
        supports=supports,
        corporates=corporates,
    )


def build_profiles(
    transactions: List[Transaction],
    total_days: int,
    runway_months: Optional[float],
    cash_gap_date: Optional[str],
    cash_gap_amount: float,
    net_monthly_burn: float,
    usd_expense_ratio: float,
    top_customer_name: Optional[str],
    top_customer_share: float,
    company_title: Optional[str] = None,
    tax_id_vkn: Optional[str] = None,
    include_runway_band: bool = False,
) -> Tuple[CorporateShowcase, InvestorSummary]:
    """İki eksenli, HMAC-SHA256 imzalı Kurumsal Vitrin ve kaynaklı Yatırımcı Özeti üretir."""
    (
        hygiene_tier,
        hygiene_badge,
        tier_criteria,
        late_sgk_detected,
        distinct_sgk_months,
        distinct_customers,
        regular_sgk_tax,
    ) = evaluate_hygiene_tier(transactions, total_days)

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    generated_at = now_utc.isoformat()
    expires_at = (now_utc + datetime.timedelta(days=14)).isoformat()

    optional_band = derive_runway_band(runway_months, include_runway_band)

    # KIRMIZI ÇİZGİ: runway_months ve cash_gap_amount bu nesneye KESİNLİKLE girmez!
    unsigned_showcase_fields: Dict[str, Any] = {
        "company_title": company_title.strip() if company_title and company_title.strip() else None,
        "tax_id_vkn": tax_id_vkn.strip() if tax_id_vkn and tax_id_vkn.strip() else None,
        "identity_verification_note": "Doğrulanmamış kurucu beyanı",
        "hygiene_tier": hygiene_tier,
        "hygiene_badge": hygiene_badge,
        "tier_criteria": tier_criteria,
        "late_sgk_payment_detected": late_sgk_detected,
        "distinct_sgk_months": distinct_sgk_months,
        "distinct_customer_count": distinct_customers,
        "data_period_days": total_days,
        "regular_sgk_tax": regular_sgk_tax,
        "revenue_trend_label": (
            f"{distinct_customers} farklı müşteri tahsilat kaynağı tespit edildi."
            if distinct_customers > 0
            else "Ekstrede müşteri tahsilatı tespit edilmedi."
        ),
        "operational_continuity_note": (
            "Bu özet, kurucunun yüklediği CSV ekstresindeki SGK/vergi ve tahsilat ödeme düzenini yansıtır. "
            "Satınalma kararları öncesinde resmi SGK hizmet dökümü ve vergi levhası ile teyit edilmelidir."
        ),
        "verification_level": "Seviye 1: Kurucu Beyanı (CSV)",
        "optional_runway_band": optional_band,
        "optional_runway_band_basis": (
            "Paylaşım açıksa yalnızca baz senaryo runway tahmininden türetilir; "
            "kötümser/iyimser aralık ve nakit açığı tutarı hariçtir."
        ),
        "schema_version": "2.0",
        "generated_at": generated_at,
        "expires_at": expires_at,
        "signature_alg": "HMAC-SHA256",
        "solvency_disclaimer": (
            "Bu rapor yalnızca yüklenen ekstredeki operasyonel ödeme düzenini özetler; "
            "likidite, kredi veya iflas etmeme garantisi değildir."
        ),
        "hidden_sensitive_note": (
            "Kesin nakit ömrü (runway_months) ve nakit açığı tutarı (cash_gap_amount) "
            "kurumsal gizlilik gereği rapora dahil edilmez."
        ),
    }

    signature = sign_showcase_payload(unsigned_showcase_fields)
    corporate_showcase = CorporateShowcase(signature=signature, **unsigned_showcase_fields)

    # Yatırımcı Özeti (Kaynak izi ile)
    top_cust_desc = f"'{top_customer_name or 'Ana Müşteri'}' (%{top_customer_share * 100:.1f})"
    hard_questions = [
        HardQuestion(
            question="Döviz kuru %25 sıçrarsa veya bulut/AI sağlayıcıları fiyat artırırsa nakit akışı nasıl etkilenir?",
            draft_answer=(
                f"Ekstredeki USD gider payımız %{usd_expense_ratio * 100:.1f} düzeyindedir. "
                f"USD +%25 stres senaryosunda aylık net yakımın yaklaşık {format_currency_tr(max(0.0, net_monthly_burn) * 0.12)} "
                f"artması öngörülmektedir; bulut optimizasyonu ve yıllık taahhüt alternatifleri değerlendirilmektedir."
            ),
            source_metric_note=f"Kaynak: usd_expense_ratio=%{usd_expense_ratio * 100:.1f}, net_monthly_burn={format_currency_tr(net_monthly_burn)}",
        ),
        HardQuestion(
            question=f"En büyük müşteriniz olan {top_cust_desc} sözleşmeyi yenilemezse planınız nedir?",
            draft_answer=(
                f"En büyük müşteri gelir payımız %{top_customer_share * 100:.1f} seviyesindedir. "
                f"Gelir konsantrasyonunu azaltmak için paralel B2B kurumsal pilot görüşmeleri ve müşteri çeşitlendirme hedeflenmektedir."
            ),
            source_metric_note=f"Kaynak: top_customer_share=%{top_customer_share * 100:.1f}",
        ),
        HardQuestion(
            question="Tahmini nakit açığı tarihine kadar yeni tur kapanmazsa hangi seçenekleri değerlendiriyorsunuz?",
            draft_answer=(
                "İç nakit kaldıraçları (erken tahsilat ve gider optimizasyonu), uygunluk kriterlerini karşılayan "
                "Ar-Ge hibe/teşvik programları ve mali müşavir değerlendirmesiyle kısa vadeli finansman seçenekleri "
                "karşılaştırmalı olarak masada tutulmaktadır."
            ),
            source_metric_note=f"Kaynak: cash_gap_date={cash_gap_date or '180+ gün pozitif'}, cash_gap_amount={format_currency_tr(cash_gap_amount)}",
        ),
    ]

    investor_summary = InvestorSummary(
        runway_months=runway_months,
        cash_gap_date=cash_gap_date,
        cash_gap_amount=cash_gap_amount,
        net_monthly_burn=net_monthly_burn,
        usd_expense_ratio=usd_expense_ratio,
        top_customer_name=top_customer_name,
        top_customer_share=top_customer_share,
        top_customer_risk=(
            f"Konsantrasyon Uyarısı: Müşteri gelirinin %{top_customer_share * 100:.1f}'i '{top_customer_name or 'Ana Müşteri'}' kaynağından gelmektedir."
            if top_customer_share > 0.35
            else "Dengeli Müşteri Portföyü: Tek müşteri bağımlılık riski düşüktür."
        ),
        hard_questions=hard_questions,
    )

    return corporate_showcase, investor_summary
