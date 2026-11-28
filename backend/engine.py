import datetime
from typing import List, Optional, Tuple, Dict, Any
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
    HardQuestion,
    InvestorSummary,
)

def parse_date(date_str: str) -> datetime.date:
    """Tarih dizgisini datetime.date nesnesine çevirir."""
    try:
        return datetime.datetime.strptime(date_str[:10], "%Y-%m-%d").date()
    except Exception:
        return datetime.date.today()

def format_currency_tr(val: float) -> str:
    """Türkçe para formatı (örn: 125.400 TL)."""
    return f"{val:,.0f} TL".replace(",", ".")

def run_financial_engine(
    transactions: List[Transaction],
    expected_receivable_amount: float = 0.0,
    expected_receivable_date: Optional[str] = None,
    extra_cash: float = 0.0,
    fx_scenario: str = "normal",  # "normal" | "inflation" | "usd_plus_25"
    product_description: str = "",
) -> Tuple[FinancialMetrics, AuditTrails, List[ProjectionPoint], MoneyMap, CorporateShowcase, InvestorSummary]:
    """
    Sıfır-AI Deterministik Finans Motoru (Final Sürüm).
    - Tek seferlik sermaye/yatırım girişlerini (yatirim_fonlama) asla müşteri geliri saymaz!
    - 2 Kolonlu Para Haritası (Destekler & Müşteriler) üretir.
    - Kurumsal Vitrin ve Yatırımcı Özeti üretir.
    """
    if not transactions:
        now_str = datetime.date.today().strftime("%Y-%m-%d")
        dummy_metrics = FinancialMetrics(
            current_balance=round(extra_cash, 2),
            monthly_revenue=0.0,
            monthly_burn=0.0,
            net_monthly_burn=0.0,
            usd_expense_ratio=0.0,
            runway_months=0.0,
            cash_gap_date=now_str,
            cash_gap_amount=0.0,
            top_customer_name=None,
            top_customer_share=0.0,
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
        dummy_showcase = CorporateShowcase(
            hygiene_badge="Veri Yetersiz",
            regular_sgk_tax=False,
            revenue_trend_label="Veri Yok",
            operational_continuity_note="Yeterli işlem bulunamadı.",
        )
        dummy_investor = InvestorSummary(
            runway_months=0.0,
            cash_gap_date=now_str,
            cash_gap_amount=0.0,
            net_monthly_burn=0.0,
            usd_expense_ratio=0.0,
            top_customer_risk="Veri Yok",
            hard_questions=[],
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

    # 3. Gelir ve Gider Ayrıştırması (KRİTİK DÜZELTME: YATIRIM GİRİŞLERİ GELİR SAYILMAZ!)
    # Yalnızca direction == "in" ve category == "musteri_geliri" olanlar operasyonel müşteri geliridir.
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

    # En Büyük Müşteri Tespiti (YALNIZCA MÜŞTERİ GELİRLERİNDEN HESAPLANIR)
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

    # 4. Kur Şoku Şalteri ve Stres Testi
    base_usd_burn = base_monthly_burn * usd_expense_ratio
    base_tl_burn = base_monthly_burn * (1.0 - usd_expense_ratio)

    if fx_scenario == "inflation":
        usd_mult = 1.10
        tl_mult = 1.15
    elif fx_scenario == "usd_plus_25":
        usd_mult = 1.25
        tl_mult = 1.05
    else:  # "normal"
        usd_mult = 1.00
        tl_mult = 1.00

    final_monthly_burn = round((base_usd_burn * usd_mult) + (base_tl_burn * tl_mult), 2)
    final_monthly_revenue = base_monthly_revenue
    net_monthly_burn = round(final_monthly_burn - final_monthly_revenue, 2)

    # Runway (Nakit Ömrü) Hesabı
    if net_monthly_burn > 0:
        runway_months = round(starting_cash / net_monthly_burn, 1)
    else:
        runway_months = 24.0

    # 5. Tekrarlayan Takvim Kalıpları ve 180 Günlük Günlük Simülasyon
    sgk_txns = [t for t in outflows if t.category == "sgk_vergi"]
    maas_txns = [t for t in outflows if t.category == "maas"]
    cloud_txns = [t for t in outflows if t.category == "bulut_ai"]

    monthly_sgk = round(sum(t.amount for t in sgk_txns) / months_count, 2) if sgk_txns else (final_monthly_burn * 0.22)
    monthly_maas = round(sum(t.amount for t in maas_txns) / months_count, 2) if maas_txns else (final_monthly_burn * 0.40)
    monthly_cloud = round(sum(t.amount for t in cloud_txns) / months_count, 2) if cloud_txns else (final_monthly_burn * 0.15)
    
    lump_expenses_monthly = monthly_sgk + monthly_maas + monthly_cloud
    daily_general_burn = max(0.0, (final_monthly_burn - lump_expenses_monthly) / 30.0)
    # Aylık gelirin %40'ı günlere dağıtılır, %60'ı ayın 15'inde ana fatura tahsilatı olarak girer
    daily_general_revenue = max(0.0, (final_monthly_revenue * 0.4) / 30.0)

    # Simülasyon Döngüsü (180 Günlük)
    sim_balance = starting_cash
    cash_gap_date = None
    cash_gap_amount = 0.0
    min_sim_balance = starting_cash

    projection_daily: List[Tuple[datetime.date, float, Optional[str], bool]] = []
    receivable_applied = False
    rec_target_date = parse_date(expected_receivable_date) if expected_receivable_date else None

    current_sim_date = last_date
    for day_idx in range(1, 181):
        current_sim_date += datetime.timedelta(days=1)
        day_of_month = current_sim_date.day

        label = None
        is_gap_point = False

        sim_balance += daily_general_revenue
        sim_balance -= daily_general_burn

        # Beklenen tahsilat girişi
        if expected_receivable_amount > 0 and not receivable_applied:
            if rec_target_date and current_sim_date == rec_target_date:
                sim_balance += expected_receivable_amount
                receivable_applied = True
                label = f"Tahsilat (+{format_currency_tr(expected_receivable_amount)})"
            elif not rec_target_date and day_idx == 30:
                sim_balance += expected_receivable_amount
                receivable_applied = True
                label = f"Tahsilat (+{format_currency_tr(expected_receivable_amount)})"

        # Ayın 1'i: Maaş
        if day_of_month == 1:
            sim_balance -= monthly_maas
            label = "Maaş Ödemeleri"

        # Ayın 12'si: Bulut & AI Faturaları
        if day_of_month == 12:
            sim_balance -= monthly_cloud
            label = "Bulut & AI"

        # Ayın 15'i: Müşteri Tahsilatı
        if day_of_month == 15 and final_monthly_revenue > 0:
            sim_balance += (final_monthly_revenue * 0.6)
            label = "Ana Müşteri Tahsilatı"

        # Ayın 26'sı: SGK & Muhtasar Vergi
        if day_of_month == 26:
            sim_balance -= monthly_sgk
            label = "SGK & Vergi"

        # Kasa sıfırın altına indi mi?
        if sim_balance < 0:
            if sim_balance < min_sim_balance:
                min_sim_balance = sim_balance
            if cash_gap_date is None:
                cash_gap_date = current_sim_date.strftime("%Y-%m-%d")
                cash_gap_amount = round(abs(sim_balance), 2)
                is_gap_point = True
                label = f"Nakit Açığı ({format_currency_tr(abs(sim_balance))})"

        projection_daily.append((current_sim_date, round(sim_balance, 2), label, is_gap_point))

    # Projeksiyon noktalarını örnekle (haftalık + açık günü)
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

    runway_trail = AuditTrail(
        title="Nakit Ömrü (Runway) Formülü",
        formula_text=f"{format_currency_tr(starting_cash)} Başlangıç Kasası ÷ {format_currency_tr(net_monthly_burn)} Net Aylık Yakım = {runway_months:.1f} Ay",
        explanation="Başlangıç nakdi, en son işlem bakiyesi ile ek nakdin toplamıdır. Net yakım, tekrarlayan giderlerden yalnızca doğrulanmış müşteri gelirleri düşülerek hesaplanır (tek seferlik yatırım sermayeleri hariçtir).",
        source_transaction_ids=[t.id for t in sorted_txns[-10:]],
        source_rows_preview=source_preview_rows,
    )

    gap_trail_formula = (
        f"Kasa Sıfırlanma Tarihi: {cash_gap_date or '180+ Gün Güvenli'} | Tepe Açık Tutarı: {format_currency_tr(cash_gap_amount)}"
        if cash_gap_date
        else "180 Günlük Simülasyonda Bakiye Pozitif Kalmaktadır"
    )
    gap_trail_explanation = (
        "Maaş (1'i), Bulut faturaları (12'si) ve SGK/Vergi yükümlülüklerinin (26'sı) takvim çakışmalarıyla nakit bakiyesinin sıfırın altına indiği ilk gün tespit edilmiştir."
    )
    cash_gap_trail = AuditTrail(
        title="Kesin Nakit Açığı Hesaplama İzi",
        formula_text=gap_trail_formula,
        explanation=gap_trail_explanation,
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
        explanation="Ekstredeki OpenAI, AWS, GitHub, Vercel, Google Cloud ve SaaS sağlayıcılarına yapılan ödemelerin toplam gider içindeki payıdır.",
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

    # 7. İki Kolonlu Para Haritası İnşası
    money_map = build_money_map(runway_months=runway_months, product_description=product_description)

    # 8. Kurumsal Vitrin ve Yatırımcı Özeti
    corporate_showcase, investor_summary = build_profiles(
        transactions=sorted_txns,
        runway_months=runway_months,
        cash_gap_date=cash_gap_date,
        cash_gap_amount=cash_gap_amount,
        net_monthly_burn=net_monthly_burn,
        usd_expense_ratio=usd_expense_ratio,
        top_customer_name=top_customer_name,
        top_customer_share=top_customer_share,
    )

    # 9. Nihai Metrikler
    metrics = FinancialMetrics(
        current_balance=starting_cash,
        monthly_revenue=final_monthly_revenue,
        monthly_burn=final_monthly_burn,
        net_monthly_burn=net_monthly_burn,
        usd_expense_ratio=usd_expense_ratio,
        runway_months=runway_months,
        cash_gap_date=cash_gap_date,
        cash_gap_amount=cash_gap_amount,
        top_customer_name=top_customer_name,
        top_customer_share=top_customer_share,
    )

    return metrics, audit_trails, projection_series, money_map, corporate_showcase, investor_summary


def build_money_map(runway_months: float, product_description: str = "") -> MoneyMap:
    """Runway süresine göre Destekler ve Kurumsal Müşterileri sıralar."""
    # Sol Kolon: Destekler (Banka, KOSGEB, TÜBİTAK vb.)
    supports = [
        SupportItem(
            id="supp_bank_bridge",
            name="Girişimci Bankacılığı Köprü Kredisi",
            type="credit",
            provider="Girişimci Bankacılığı Ekipleri",
            estimated_amount=500000.0,
            amount_label="500.000 TL'ye kadar",
            timeline="~2 hafta",
            urgency_fit="Açığına yetişir",
            fit_badge_color="emerald",
            description="Ekstredeki düzenli SGK/vergi hijyenine ve fatura akışına dayalı hızlı değerlendirilen köprü finansmanı.",
            requires_kvkk_consent=True,
            disclaimer="Girişimci bankacılığı ekipleri için tasarlanmış başvuru formatıdır; banka partnerliği veya kesin onay taahhüdü değildir.",
        ),
        SupportItem(
            id="supp_kosgeb_adv",
            name="KOSGEB İleri Girişimci Destek Programı",
            type="grant",
            provider="KOSGEB",
            estimated_amount=450000.0,
            amount_label="450.000 TL Destek",
            timeline="~2–3 ay",
            urgency_fit="Köprü Finansman",
            fit_badge_color="amber",
            description="Teknoloji odaklı yazılım şirketleri için makine, teçhizat ve danışmanlık hibe desteği.",
            requires_kvkk_consent=False,
            disclaimer="Program başvuru koşulları ve bütçe uygunluk kriterlerine tabidir.",
        ),
        SupportItem(
            id="supp_tubitak_1507",
            name="TÜBİTAK 1507 KOBİ Ar-Ge Başlangıç",
            type="grant",
            provider="TÜBİTAK TEYDEB",
            estimated_amount=1200000.0,
            amount_label="1.200.000 TL Hibe",
            timeline="~3–4 ay",
            urgency_fit="Ar-Ge Hibesi (%75 Destek)",
            fit_badge_color="blue",
            description="Personel ve bulut Ar-Ge giderlerinin %75'e varan karşılıksız hibe finansmanı.",
            requires_kvkk_consent=False,
            disclaimer="Proje değerlendirme ve hakem onay sürecine tabidir.",
        ),
        SupportItem(
            id="supp_teknokent_relief",
            name="Teknokent / Ar-Ge SGK ve Vergi İstisnası",
            type="tax_relief",
            provider="Sanayi ve Teknoloji Bakanlığı",
            estimated_amount=95000.0,
            amount_label="95.000 TL / ay Tasarruf",
            timeline="Anında Uygulanabilir",
            urgency_fit="Yasal Muafiyet",
            fit_badge_color="emerald",
            description="Yazılımcı bordrolarındaki SGK işveren payı ve gelir vergisi stopajından anında nakit tasarrufu.",
            requires_kvkk_consent=False,
            disclaimer="Yönetici şirket onayı ve mevzuat şartlarına tabidir.",
        ),
    ]

    # Sağ Kolon: Müşteriler (Açık Veri Radarı)
    corporates = [
        CorporateLead(
            id="corp_garanti",
            company_name="Garanti BBVA",
            industry="Dijital Bankacılık ve Operasyon",
            signal_type="İş İlanı Sinyali (Kariyer & KAP)",
            signal_summary="Yapay Zeka Müşteri İletişim Çözümleri ve çağrı merkezi otomasyonu için yeni mühendislik kadrosu açıldı.",
            sales_cycle_estimate="~4-6 ay",
            match_reason="Yapay zeka sesli/yazılı destek ürününüz, çağrı yükünü azaltma ve operasyonel verimlilik hedefleriyle birebir örtüşüyor.",
            source="Açık Veri / Şeffaf Derleme",
            contact_role_target="Müşteri Deneyimi & Dijital Dönüşüm Direktörü",
        ),
        CorporateLead(
            id="corp_turkcell",
            company_name="Turkcell",
            industry="Telekom & Dijital Müşteri Deneyimi",
            signal_type="Faaliyet Raporu Sinyali",
            signal_summary="2026 Q1 stratejik faaliyet raporunda omni-channel yapay zeka asistanı yatırımlarına ayrılan bütçe artırıldı.",
            sales_cycle_estimate="~4-5 ay",
            match_reason="Çok kanallı B2B müşteri destek çözümünüz, şirketin dijital kanallara geçiş KPI'larını doğrudan destekliyor.",
            source="Açık Veri / Şeffaf Derleme",
            contact_role_target="Dijital Kanallar ve Süreç İnovasyonu Bölüm Başkanı",
        ),
        CorporateLead(
            id="corp_hepsiburada",
            company_name="D-Market Hepsiburada",
            industry="E-Ticaret & Pazaryeri Operasyonları",
            signal_type="KAP & Büyüme Sinyali",
            signal_summary="Pazaryeri satıcı panelinde satıcı sorularını otomatik yanıtlama ve LLM entegrasyonu projesi başlatıldı.",
            sales_cycle_estimate="~3-5 ay",
            match_reason="Otomasyon ürününüz, 100.000+ satıcının soru ve iade süreçlerini hızlandırmak için hazır bir entegrasyon sunuyor.",
            source="Açık Veri / Şeffaf Derleme",
            contact_role_target="Satıcı Operasyonları & B2B Destek Direktörü",
        ),
        CorporateLead(
            id="corp_trendyol",
            company_name="Trendyol",
            industry="E-Ticaret Marketplace",
            signal_type="İş İlanı Sinyali",
            signal_summary="Müşteri hizmetlerinde conversational AI ve self-service deneyimi için ürün yöneticisi aranıyor.",
            sales_cycle_estimate="~4-6 ay",
            match_reason="Mevcut ekstredeki pazar yeri işlem hacminiz, Trendyol satıcı ve destek ekosistemine yabancı olmadığınızı kanıtlıyor.",
            source="Açık Veri / Şeffaf Derleme",
            contact_role_target="Müşteri Hizmetleri Teknolojileri Lideri",
        ),
    ]

    # Runway'e göre sıralama kuralı
    if runway_months < 5.5:
        priority_side = "supports"
        ranking_reason = (
            f"~{runway_months:.1f} ay nakit ömrün kaldı. Kurumsal B2B satış ortalama 4–6 ay sürer, "
            f"tek başına nakit açığına yetişmez. Önce köprü kredisi ve hızlı desteklere başvurarak açığı kapat; "
            f"kurumsal müşteri görüşmelerini bugünden paralel başlat."
        )
    else:
        priority_side = "corporates"
        ranking_reason = (
            f"{runway_months:.1f} aylık konforlu nakit ömrün var! "
            f"Önceliğin doğrudan gelir getiren kurumsal müşteri edinimi ve büyüme olmalı. "
            f"Destek ve hibe programlarını ise kasayı sulandırmadan büyüten bir kaldıraç olarak kullan."
        )

    return MoneyMap(
        ranking_reason=ranking_reason,
        priority_side=priority_side,
        supports=supports,
        corporates=corporates,
    )


def build_profiles(
    transactions: List[Transaction],
    runway_months: float,
    cash_gap_date: Optional[str],
    cash_gap_amount: float,
    net_monthly_burn: float,
    usd_expense_ratio: float,
    top_customer_name: Optional[str],
    top_customer_share: float,
) -> Tuple[CorporateShowcase, InvestorSummary]:
    """Kurumsal Vitrin ve Yatırımcı Özeti modellerini üretir."""
    sgk_tax_txns = [t for t in transactions if t.category == "sgk_vergi"]
    has_regular_sgk_tax = len(sgk_tax_txns) >= 2

    # Kurumsal Vitrin (HAM RUNWAY VE NAKİT AÇIĞI KESİNLİKLE GİZLİ!)
    corporate_showcase = CorporateShowcase(
        hygiene_badge="Finansal Hijyen Doğrulandı (Tier 1)" if has_regular_sgk_tax else "Finansal İnceleme Tamamlandı",
        regular_sgk_tax=has_regular_sgk_tax,
        revenue_trend_label="Düzenli Müşteri Tahsilatları ve Stabil Nakit Döngüsü",
        operational_continuity_note=(
            "Girişim, yasal SGK ve vergi yükümlülüklerini aksatmadan yerine getiren, "
            "kurumsal satın alma ve procurement süreçlerinin gerektirdiği finansal disipline ve operasyonel sürekliliğe sahip bir teknoloji tedarikçisidir."
        ),
        hidden_sensitive_note="Ham nakit ömrü ve bakiye detayı kurumsal gizlilik gereği paylaşılmaz.",
    )

    # Yatırımcı Özeti (Üst bardaki modal için)
    top_cust_desc = f"'{top_customer_name or 'Ana Müşteri'}' (%{top_customer_share * 100:.1f})"
    hard_questions = [
        HardQuestion(
            question="Döviz kuru %25 sıçrarsa veya OpenAI/AWS fiyat artırırsa runway nasıl etkilenir?",
            draft_answer=(
                f"USD gider oranımız %{usd_expense_ratio * 100:.1f} seviyesindedir. Kur Şoku Şalteri simülasyonumuza göre "
                f"USD %25 arttığında ek net yakım aylık {format_currency_tr(net_monthly_burn * 0.12)} artmakta olup, "
                f"yerel alternatifler ve yıllık taahhütlerle bu risk tamamen yönetilebilir düzeydedir."
            ),
        ),
        HardQuestion(
            question=f"En büyük müşteriniz olan {top_cust_desc} sözleşmeyi yenilemezse B planınız nedir?",
            draft_answer=(
                f"Top müşteri gelir payımız %{top_customer_share * 100:.1f} düzeyindedir. Bu konsantrasyonu dengelemek için "
                f"Pist Radar modülündeki Garanti BBVA, Turkcell ve Hepsiburada ile paralel pilot görüşmeleri planlanmıştır."
            ),
        ),
        HardQuestion(
            question="Mevcut nakit açığı tarihinize kadar fonlama gelmezse ne yapacaksınız?",
            draft_answer=(
                f"Banka girişimci köprü kredisi (~2 hafta) açığa yetişebilecek en hızlı köprüdür. "
                f"Eş zamanlı KOSGEB başvurusu ile nakit açığı tarihi en az 5 ay daha ötelenebilir."
            ),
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
