import os
import sys
import copy
import unicodedata
import datetime

sys.path.insert(0, os.path.dirname(__file__))

from main import rule_based_classify_csv, BUILTIN_DEMO_CSV
from engine import (
    run_financial_engine,
    canonicalize_showcase_payload,
    sign_showcase_payload,
    verify_showcase_package,
)
from schemas import Transaction


def test_engine_final():
    print("=== PIST FINAL MOTOR VE PARA HARITASI TESTI BASLIYOR (PARTI 1) ===")

    # Demo CSV'de genel B2B müşteri adı olmalı (Trendyol yerine)
    assert "Trendyol" not in BUILTIN_DEMO_CSV, "BUILTIN_DEMO_CSV'de gercek sirket adi (Trendyol) olmamali!"
    txns = rule_based_classify_csv(BUILTIN_DEMO_CSV)
    print(f"Toplam Ayrıştırılan İşlem: {len(txns)} adet")

    # Yatırım satırının doğru sınıflandırıldığını doğrula
    investor_txns = [t for t in txns if t.category == "yatirim_fonlama"]
    assert len(investor_txns) == 1, "Yatırımcı transferi 'yatirim_fonlama' kategorisinde olmalı"
    print(f"[TEST 0 - KRITIK BUG KORUMASI] Yatırım satırı: {investor_txns[0].description} -> {investor_txns[0].category}")

    # Motoru çalıştır
    metrics, trails, proj, money_map, showcase, investor = run_financial_engine(
        transactions=txns,
        product_description="B2B müşteri hizmetleri yapay zeka asistanı",
        company_title="Örnek Yapay Zeka A.Ş.",
        tax_id_vkn="1234567890",
        include_runway_band=False,
    )

    print("\n[TEST 1 - TEŞHİS VE KASA RÖNTGENİ]")
    assert metrics.runway_months is not None
    assert 3.8 <= metrics.runway_months <= 4.4, f"Runway ~4.1 ay civarında olmalı, çıkan: {metrics.runway_months}"
    assert metrics.cash_gap_date is not None, "Nakit açığı tarihi tespit edilmeli"
    assert "Yatirimci" not in (metrics.top_customer_name or ""), "Yatırımcı en büyük müşteri listesine girmemeli!"
    print(f"  Runway: {metrics.runway_months:.1f} Ay | Açık: {metrics.cash_gap_date} ({metrics.cash_gap_amount:,.0f} TL)")

    # [TEST 2] İki Kolonlu Para Haritası & Tarafsız Seçenekler & Gerçek Kurum Kaynakları
    print("\n[TEST 2 - PARA HARİTASI & TARAFSIZ SEÇENEKLER & KAYNAKLI KURUMLAR]")
    assert money_map.priority_side == "supports"
    assert any(s.category_group == "internal_lever" for s in money_map.supports), "İç operasyonel seçenek eklenmeli"
    assert all(s.tradeoff_cost and s.tradeoff_requirement for s in money_map.supports), "Her seçenekte maliyet/şart olmalı"
    corp_names = [c.company_name for c in money_map.corporates]
    assert "Garanti BBVA" in corp_names and "Turkcell" in corp_names, "Gerçek kurum adları korunmalı"
    for lead in money_map.corporates:
        assert "gerçek bir satın alma niyeti göstermez" in lead.prototype_notice.lower()
    print("  -> Para Haritası tarafsız seçenekler ve gerçek kurum kaynak etiketleri doğrulandı!")

    # [TEST 3] Kurumsal Vitrin Gizlilik Kalkanı (Runway Sızıntı Testi) & 2 Eksen
    print("\n[TEST 3 - KURUMSAL VİTRİN GİZLİLİK KALKANI & 2 EKSEN]")
    showcase_dict = showcase.model_dump()
    assert "runway_months" not in showcase_dict, "KIRMIZI ÇİZGİ: runway_months vitrinde olamaz!"
    assert "cash_gap_amount" not in showcase_dict, "KIRMIZI ÇİZGİ: cash_gap_amount vitrinde olamaz!"
    assert showcase.optional_runway_band is None, "Varsayılan olarak opsiyonel runway bandı gizli (None) olmalı"
    assert showcase.company_title == "Örnek Yapay Zeka A.Ş."
    assert showcase.tax_id_vkn == "1234567890"
    assert "doğrulanmamış" in showcase.identity_verification_note.lower()
    assert showcase.verification_level == "Seviye 1: Kurucu Beyanı (CSV)"
    assert showcase.hygiene_tier in ("Seviye A", "Seviye B", "Seviye C")
    assert showcase.signature and len(showcase.signature) == 64, "HMAC-SHA256 imzası 64 hex karakter olmalı"

    # Opsiyonel runway bandı açıldığında baz runway'den türetilmeli
    _, _, _, _, showcase_with_band, _ = run_financial_engine(
        transactions=txns,
        include_runway_band=True,
    )
    assert showcase_with_band.optional_runway_band == "3–6 Ay", f"4.1 ay için '3–6 Ay' olmalı, çıkan: {showcase_with_band.optional_runway_band}"
    assert "runway_months" not in showcase_with_band.model_dump()
    print("  -> Gizlilik kalkanı, 2 eksen ve opsiyonel baz runway bandı doğrulandı!")

    # [TEST 4] Kanonik JSON Determinizm Testi (Anahtar sırası, NFC/NFD Unicode, Float biçimi)
    print("\n[TEST 4 - KANONİK JSON DETERMİNİZMİ]")
    p1 = {"b": 10.5, "a": unicodedata.normalize("NFC", "Şirket Öğe"), "nested": {"z": 1.00, "y": "İstanbul"}}
    p2 = {"nested": {"y": unicodedata.normalize("NFD", "İstanbul"), "z": 1}, "a": unicodedata.normalize("NFD", "Şirket Öğe"), "b": 10.50}
    c1 = canonicalize_showcase_payload(p1)
    c2 = canonicalize_showcase_payload(p2)
    assert c1 == c2, f"Kanonik JSON deterministik olmalı!\nc1={c1}\nc2={c2}"
    print("  -> Kanonik JSON (key order, Unicode NFC, float) %100 deterministik!")

    # [TEST 5] HMAC-SHA256 İmza Doğrulama, Kurcalama ve Süre Dolumu Testi
    print("\n[TEST 5 - HMAC-SHA256 DOĞRULAMA, KURCALAMA & SÜRE DOLUMU]")
    res_ok = verify_showcase_package(showcase)
    assert res_ok.is_valid is True and res_ok.is_expired is False
    assert res_ok.status_label == "Pist tarafından üretildiği ve sonradan değiştirilmediği doğrulandı; içerik kurucu beyanıdır."

    # Kurcalama testi (tamper)
    tampered = copy.deepcopy(showcase)
    tampered.company_title = "Sahte Holding A.Ş."
    res_tamper = verify_showcase_package(tampered)
    assert res_tamper.is_valid is False, "Kurcalanan paketin imzası geçersiz olmalı!"

    # Süre dolumu testi (geçerli imza ama geçmiş expires_at)
    expired = copy.deepcopy(showcase)
    expired.expires_at = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=1)).isoformat()
    expired_dict = expired.model_dump()
    expired_dict.pop("signature", None)
    expired.signature = sign_showcase_payload(expired_dict)
    res_expired = verify_showcase_package(expired)
    assert res_expired.is_expired is True and res_expired.is_valid is False, "Süresi dolmuş paket geçersiz olmalı!"
    print("  -> İmza doğrulama, kurcalama ve süre dolumu testleri geçti!")

    # [TEST 6] Ay Bazlı Seviye A / B / C ve Geç Ödeme Düşürme Testi
    print("\n[TEST 6 - AY BAZLI SEVİYE A/B/C VE GEÇ ÖDEME DÜŞÜRME]")
    # 6a: Aynı ayda 3 SGK satırı olsa bile yalnızca 1 farklı ay olduğu için Seviye A OLMAMALI
    same_month_txns = [
        Transaction(id="1", date="2025-09-01", description="SGK 1", amount=10000, balance=100000, direction="out", category="sgk_vergi"),
        Transaction(id="2", date="2025-09-10", description="SGK 2", amount=10000, balance=90000, direction="out", category="sgk_vergi"),
        Transaction(id="3", date="2025-09-20", description="SGK 3", amount=10000, balance=80000, direction="out", category="sgk_vergi"),
        Transaction(id="4", date="2025-09-25", description="Musteri A", amount=50000, balance=130000, direction="in", category="musteri_geliri", vendor_group="Musteri A"),
        Transaction(id="5", date="2025-11-15", description="Musteri B", amount=50000, balance=180000, direction="in", category="musteri_geliri", vendor_group="Musteri B"),
    ]
    _, _, _, _, sc_same_month, _ = run_financial_engine(transactions=same_month_txns)
    assert sc_same_month.hygiene_tier != "Seviye A", f"Aynı ayda 3 SGK ile Seviye A verilmemeli, çıkan: {sc_same_month.hygiene_tier}"

    # 6b: >=60 gün + >=2 farklı SGK ayı + >=2 farklı müşteri + zamanında ödeme -> Seviye A
    tier_a_txns = [
        Transaction(id="1", date="2025-08-25", description="SGK Ag", amount=20000, balance=200000, direction="out", category="sgk_vergi"),
        Transaction(id="2", date="2025-09-15", description="Musteri A", amount=60000, balance=260000, direction="in", category="musteri_geliri", vendor_group="Musteri A"),
        Transaction(id="3", date="2025-09-26", description="SGK Ey", amount=20000, balance=240000, direction="out", category="sgk_vergi"),
        Transaction(id="4", date="2025-10-15", description="Musteri B", amount=60000, balance=300000, direction="in", category="musteri_geliri", vendor_group="Musteri B"),
        Transaction(id="5", date="2025-10-26", description="SGK Ek", amount=20000, balance=280000, direction="out", category="sgk_vergi"),
    ]
    _, _, _, _, sc_tier_a, _ = run_financial_engine(transactions=tier_a_txns)
    assert sc_tier_a.hygiene_tier == "Seviye A", f"Beklenen Seviye A, çıkan: {sc_tier_a.hygiene_tier}"
    assert sc_tier_a.late_sgk_payment_detected is False

    # 6c: Geç SGK ödemesi (ayın 29'u veya >38 gün boşluk) -> Seviye A'dan Seviye B'ye düşmeli
    late_txns = [
        Transaction(id="1", date="2025-08-25", description="SGK Ag", amount=20000, balance=200000, direction="out", category="sgk_vergi"),
        Transaction(id="2", date="2025-09-15", description="Musteri A", amount=60000, balance=260000, direction="in", category="musteri_geliri", vendor_group="Musteri A"),
        Transaction(id="3", date="2025-10-29", description="SGK Gecikmeli", amount=20000, balance=240000, direction="out", category="sgk_vergi"),
        Transaction(id="4", date="2025-10-30", description="Musteri B", amount=60000, balance=300000, direction="in", category="musteri_geliri", vendor_group="Musteri B"),
    ]
    _, _, _, _, sc_late, _ = run_financial_engine(transactions=late_txns)
    assert sc_late.late_sgk_payment_detected is True, "Geç ödeme tespit edilmeli!"
    assert sc_late.hygiene_tier == "Seviye B", f"Geç ödeme Seviye A'yı B'ye düşürmeli, çıkan: {sc_late.hygiene_tier}"

    # 6d: <30 gün ve SGK/müşteri yok -> Seviye C
    tier_c_txns = [
        Transaction(id="1", date="2025-11-01", description="Ofis", amount=10000, balance=50000, direction="out", category="kira_ofis"),
        Transaction(id="2", date="2025-11-10", description="Bulut", amount=5000, balance=45000, direction="out", category="bulut_ai"),
    ]
    _, _, _, _, sc_tier_c, _ = run_financial_engine(transactions=tier_c_txns)
    assert sc_tier_c.hygiene_tier == "Seviye C", f"Beklenen Seviye C, çıkan: {sc_tier_c.hygiene_tier}"
    print("  -> Ay bazlı Seviye A/B/C ve geç ödeme düşürme testleri %100 geçti!")

    # [TEST 7] Kur Şoku Şalteri (scenario listesi ile)
    print("\n[TEST 7 - KUR ŞOKU ŞALTERİ (SCENARIO LİSTESİ)]")
    metrics_fx, _, _, _, _, _ = run_financial_engine(
        transactions=txns,
        scenario=["usd_plus_25"],
    )
    assert metrics_fx.net_monthly_burn > metrics.net_monthly_burn
    assert metrics_fx.runway_months < metrics.runway_months
    print("  -> Kur şoku şalteri doğrulandı!")

    # [TEST 8] Runway Güven Aralığı ve Kenar Durumları (Pozitif yakım, Nakit-pozitif, Negatif kasa)
    print("\n[TEST 8 - RUNWAY ARALIĞI VE KENAR DURUMLARI]")
    assert metrics.runway_pessimistic is not None and metrics.runway_optimistic is not None, "Pozitif yakımda runway aralığı hesaplanmalı!"
    assert metrics.runway_pessimistic < metrics.runway_months < metrics.runway_optimistic, (
        f"Beklenen: pessimistic < base < optimistic, çıkan: {metrics.runway_pessimistic} < {metrics.runway_months} < {metrics.runway_optimistic}"
    )

    # 8b: Nakit-pozitif şirket (gelir >= gider, kasa > 0) -> runway_months is None, is_cash_positive is True
    cash_pos_txns = [
        Transaction(id="1", date="2025-09-01", description="Maas", amount=50000, balance=300000, direction="out", category="maas"),
        Transaction(id="2", date="2025-09-15", description="Musteri A", amount=120000, balance=420000, direction="in", category="musteri_geliri", vendor_group="Musteri A"),
        Transaction(id="3", date="2025-10-01", description="Maas", amount=50000, balance=370000, direction="out", category="maas"),
        Transaction(id="4", date="2025-10-15", description="Musteri B", amount=120000, balance=490000, direction="in", category="musteri_geliri", vendor_group="Musteri B"),
    ]
    m_pos, _, _, _, _, _ = run_financial_engine(transactions=cash_pos_txns)
    assert m_pos.runway_months is None and m_pos.is_cash_positive is True, f"Nakit-pozitif şirkette runway None olmalı, çıkan: {m_pos.runway_months}"

    # 8c: Negatif veya sıfır kasa -> runway = 0.0
    m_zero, _, _, _, _, _ = run_financial_engine(transactions=txns, extra_cash=-600000.0)
    assert m_zero.runway_months == 0.0 and m_zero.runway_pessimistic == 0.0 and m_zero.runway_optimistic == 0.0, (
        f"Negatif kasada tüm runway değerleri 0.0 olmalı, çıkan: {m_zero.runway_months}, {m_zero.runway_pessimistic}, {m_zero.runway_optimistic}"
    )
    print("  -> Runway aralığı ve kenar durumları (∞ ve 0.0) doğrulandı!")

    # [TEST 9] Çoklu Birleşik Senaryo & Tüm Müşteri Tahsilatlarında 30 Gün Gecikme
    print("\n[TEST 9 - ÇOKLU BİRLEŞİK SENARYO & 30 GÜN TAHSİLAT GECİKMESİ]")
    m_combo, _, _, _, _, _ = run_financial_engine(
        transactions=txns,
        scenario=["usd_plus_25", "lose_top_customer"],
    )
    assert m_combo.monthly_revenue < metrics_fx.monthly_revenue, "lose_top_customer müşteri gelirini düşürmeli!"
    assert m_combo.runway_months < metrics_fx.runway_months, "Birleşik senaryo tekil kur şokundan daha kısa runway üretmeli!"

    _, _, proj_normal, _, _, _ = run_financial_engine(
        transactions=txns,
        expected_receivable_amount=100000.0,
        expected_receivable_date="2025-12-10",
        scenario=["normal"],
    )
    _, _, proj_delay, _, _, _ = run_financial_engine(
        transactions=txns,
        expected_receivable_amount=100000.0,
        expected_receivable_date="2025-12-10",
        scenario=["collection_delay_30d"],
    )
    # 20. gün civarında (ilk 30 gün içinde) gecikmeli senaryoda bakiye belirgin şekilde düşük olmalı
    bal_norm_d20 = [p.balance for p in proj_normal if p.date >= "2025-12-16"][0]
    bal_delay_d20 = [p.balance for p in proj_delay if p.date >= "2025-12-16"][0]
    assert bal_delay_d20 < bal_norm_d20 - 100000.0, (
        f"collection_delay_30d tüm tahsilatları (günlük + 15. gün + expected_receivable) ötelemeli! norm={bal_norm_d20}, delay={bal_delay_d20}"
    )
    print("  -> Çoklu birleşik senaryo ve 30g tüm tahsilat gecikmesi doğrulandı!")

    # [TEST 10] Uç Durum Uyarıları (<60 gün, 0 SGK, atlanan bozuk satır)
    print("\n[TEST 10 - UÇ DURUM UYARILARI]")
    m_edge, _, _, _, _, _ = run_financial_engine(transactions=tier_c_txns, skipped_rows=2)
    warnings_joined = " ".join(m_edge.data_warnings).lower()
    assert "60 gün" in warnings_joined, "Kısa veri aralığı uyarısı eksik!"
    assert "sgk" in warnings_joined, "SGK yokluğu uyarısı eksik!"
    assert "2" in warnings_joined and "satır" in warnings_joined, "Atlanan bozuk satır uyarısı eksik!"
    print("  -> Uç durum uyarıları doğrulandı!")

    print("\n=== TÜM PİST PARTİ 1 + PARTİ 2 MOTOR TESTLERİ %100 GEÇTİ! ===")


if __name__ == "__main__":
    test_engine_final()
