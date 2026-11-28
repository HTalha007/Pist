"""
Kişi 2 — AI Pipeline, Kalibre Demo Verisi ve Aksiyon Servisleri Doğrulama Testi.

Kapsam:
1. backend/data/demo_ekstre.csv satır-satır bakiye matematiği ve engine.py kalibrasyonu
2. classify_transactions:
   - Tüm 8 kategori, USD maruziyeti, düzenli SGK/vergi tespiti
   - KRİTİK BUG KORUMASI: Yatırım / sermaye / fonlama / hibe / ortak girişleri -> yatirim_fonlama (is_recurring=False)
3. match_radar_and_grants:
   - En uygun 3 destek + 3–4 kurumsal eşleşmesi, fit_reason, match_reason, signal_source
4. generate_sales_message:
   - Açık veri sinyaline atıf, gizlilik koruması (runway/açık sızmaz), SalesMessageResponse uyumu
5. generate_application_package:
   - Gerçek metriklerle başvuru hazırlık dosyası, KVKK bayrağı, yasaklı banka/partner/SPK kontrolü
6. fallback_demo_response.json bütünlük doğrulaması
"""

import asyncio
import csv
import io
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))

import ai_service
from engine import run_financial_engine
from schemas import (
    AnalyzeResponse,
    ApplicationPackageResponse,
    SalesMessageResponse,
    Transaction,
)

DATA_DIR = Path(__file__).resolve().parent / "data"
PRODUCT_DESC = (
    "B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini "
    "otomatikleştiren yapay zekâ sesli/yazılı asistanı geliştiriyoruz."
)


def test_demo_csv_integrity() -> str:
    print("[TEST 1] demo_ekstre.csv bakiye tutarlılığı ve satır sayısı kontrolü...")
    csv_path = DATA_DIR / "demo_ekstre.csv"
    assert csv_path.exists(), "backend/data/demo_ekstre.csv bulunamadı!"

    csv_text = csv_path.read_text(encoding="utf-8")
    rows = list(csv.DictReader(io.StringIO(csv_text)))

    assert 45 <= len(rows) <= 55, f"Satır sayısı 45-55 aralığında olmalı, çıkan: {len(rows)}"
    assert list(rows[0].keys()) == ["id", "tarih", "aciklama", "tutar", "bakiye"]

    # Satır satır bakiye matematiği (%100 tutarlı)
    prev_bal = None
    for idx, row in enumerate(rows, start=1):
        amt = float(row["tutar"])
        bal = float(row["bakiye"])
        if prev_bal is not None:
            expected = prev_bal + amt
            assert abs(expected - bal) < 1e-6, (
                f"Satır {idx} ({row['id']}) bakiye tutarsız! Beklenen={expected}, Gerçek={bal}"
            )
        prev_bal = bal

    final_balance = float(rows[-1]["bakiye"])
    assert 450000 <= final_balance <= 475000, f"Son bakiye ~460.000 TL olmalı, çıkan: {final_balance}"
    print(f"  -> {len(rows)} satır, satır-satır bakiye %100 tutarlı, son bakiye: {final_balance:,.0f} TL")
    return csv_text


async def test_classify_and_engine_calibration(csv_text: str):
    print("\n[TEST 2] classify_transactions + engine.py kalibrasyonu...")
    raw_txns = await ai_service.classify_transactions(csv_text)
    assert len(raw_txns) >= 45
    txns = [Transaction(**t) for t in raw_txns]

    # SGK & Vergi her 3 ayda düzenli mi?
    sgk_txns = [t for t in txns if t.category == "sgk_vergi"]
    assert len(sgk_txns) >= 6, f"3 ayda en az 6 SGK/vergi satırı bekleniyordu, çıkan: {len(sgk_txns)}"

    # USD sağlayıcıları doğru işaretlendi mi?
    usd_txns = [t for t in txns if t.currency_exposure == "USD"]
    assert len(usd_txns) >= 15, f"USD gider satırı beklenenden az: {len(usd_txns)}"

    # Motor kalibrasyonu (Normal + USD +%25)
    metrics, _, _, money_map, showcase, _ = run_financial_engine(
        transactions=txns,
        fx_scenario="normal",
        product_description=PRODUCT_DESC,
    )
    metrics_fx, _, _, _, _, _ = run_financial_engine(
        transactions=txns,
        fx_scenario="usd_plus_25",
        product_description=PRODUCT_DESC,
    )

    print(f"  -> Son Bakiye: {metrics.current_balance:,.0f} TL")
    print(f"  -> Aylık Gelir: {metrics.monthly_revenue:,.0f} TL | Aylık Gider: {metrics.monthly_burn:,.0f} TL")
    print(f"  -> Aylık Net Yakım: {metrics.net_monthly_burn:,.0f} TL")
    print(f"  -> USD Gider Oranı: %{metrics.usd_expense_ratio * 100:.1f}")
    print(f"  -> Runway (Normal): {metrics.runway_months:.1f} ay | Açık: {metrics.cash_gap_date} ({metrics.cash_gap_amount:,.0f} TL)")
    print(f"  -> Runway (USD +%25): {metrics_fx.runway_months:.1f} ay | Net Yakım: {metrics_fx.net_monthly_burn:,.0f} TL | Açık: {metrics_fx.cash_gap_date}")

    assert 110000 <= metrics.net_monthly_burn <= 116000, f"Net yakım 110k-115k civarı olmalı: {metrics.net_monthly_burn}"
    assert 0.38 <= metrics.usd_expense_ratio <= 0.42, f"USD oranı %38-42 olmalı: {metrics.usd_expense_ratio}"
    assert 4.0 <= metrics.runway_months <= 4.3, f"Runway 4.0-4.3 ay olmalı: {metrics.runway_months}"
    assert metrics.cash_gap_date is not None and metrics.cash_gap_date.startswith("2027-03-"), (
        f"Açık tarihi Mart 2027 ortasında olmalı: {metrics.cash_gap_date}"
    )
    assert 80000 <= metrics.cash_gap_amount <= 95000, f"Nakit açığı 80k-95k TL olmalı: {metrics.cash_gap_amount}"
    assert metrics_fx.runway_months < metrics.runway_months, "USD +%25 şokunda runway kısalmalı!"
    assert metrics_fx.cash_gap_date < metrics.cash_gap_date, "USD +%25 şokunda açık tarihi öne kaymalı!"
    assert showcase.regular_sgk_tax is True, "Kurumsal Vitrin düzenli SGK/vergi rozeti True olmalı!"
    assert money_map.priority_side == "supports", "4.1 ay runway'de öncelikli kolon supports olmalı!"

    # KRİTİK BUG KORUMASI TESTİ: Tek seferlik yatırımcı/sermaye/fon/hibe/ortak girişi
    print("\n[TEST 2B] Kritik bug koruması: Yatırım / Sermaye / Fon / Hibe / Ortak izolasyonu...")
    investment_csv = "\n".join([
        "id,tarih,aciklama,tutar,bakiye",
        "inv_1,2026-09-10,TOHUM YATIRIM SERMAYE ARTIRIMI,500000,900000",
        "inv_2,2026-09-15,KOSGEB HIBE ODEMESI,120000,1020000",
        "inv_3,2026-10-01,KURUCU ORTAK SERMAYE AKTARIMI,100000,1120000",
        "inv_4,2026-10-10,MELEK FON AKTARIMI,250000,1370000",
        "inv_5,2026-10-18,NOVA PERAKENDE A.S. FATURA TAHSILAT,95000,1465000",
    ])
    inv_classified = await ai_service.classify_transactions(investment_csv)
    for row in inv_classified[:4]:
        assert row["category"] == "yatirim_fonlama", f"Hatalı kategori: {row}"
        assert row["is_recurring"] is False, f"Yatırım girişi is_recurring=False olmalı: {row}"
    assert inv_classified[4]["category"] == "musteri_geliri", f"Gerçek müşteri geliri kaçtı: {inv_classified[4]}"
    print("  -> Tüm yatırım/sermaye/fon/hibe/ortak girişleri 'yatirim_fonlama' (is_recurring=False) olarak izole edildi!")
    return metrics, showcase


async def test_match_radar_and_grants(runway_months: float):
    print("\n[TEST 3] match_radar_and_grants testi...")
    grants, corporates = await ai_service.match_radar_and_grants(
        product_description=PRODUCT_DESC,
        runway_months=runway_months,
    )
    assert len(grants) == 3, f"Tam 3 destek dönmeli, çıkan: {len(grants)}"
    assert 3 <= len(corporates) <= 4, f"3-4 kurumsal dönmeli, çıkan: {len(corporates)}"

    for g in grants:
        assert g.get("fit_reason"), f"Destekte fit_reason eksik: {g}"
        assert g.get("disclaimer"), f"Destekte disclaimer eksik: {g}"
        combined = f"{g.get('name', '')} {g.get('provider', '')} {g.get('fit_reason', '')} {g.get('disclaimer', '')}"
        assert not ai_service._contains_forbidden_support_terms(combined), (
            f"Destek kaydında yasaklı banka/partner ifadesi tespit edildi: {combined}"
        )

    for c in corporates:
        assert c.get("match_reason"), f"Kurumsalda match_reason eksik: {c}"
        assert c.get("signal_source"), f"Kurumsalda signal_source eksik: {c}"

    print(f"  -> {len(grants)} destek seçildi: {[g['name'] for g in grants]}")
    print(f"  -> {len(corporates)} kurumsal seçildi: {[c['company_name'] for c in corporates]}")
    return grants, corporates


async def test_generate_sales_message(corporates: list, metrics_dict: dict):
    print("\n[TEST 4] generate_sales_message testi (Demo Final Vuruşu)...")
    for corp in corporates:
        res = await ai_service.generate_sales_message(
            product_description=PRODUCT_DESC,
            corporate=corp,
            metrics=metrics_dict,
        )
        # Hem prompt şeması hem Pydantic SalesMessageResponse uyumu
        for key in ("subject", "message", "signal_used", "decision_maker_role", "target_role", "cta_note"):
            assert res.get(key), f"Satış mesajında '{key}' eksik: {res}"
        assert corp["company_name"] in res["subject"], f"Konu satırında şirket adı yok: {res['subject']}"
        # Gizlilik kontrolü: ham runway / nakit açığı sızmamalı
        msg_low = res["message"].lower()
        assert "runway" not in msg_low and "nakit açığı" not in msg_low, (
            f"Satış mesajında hassas runway/açık sızıntısı: {res['message']}"
        )
        validated = SalesMessageResponse(**res)
        assert validated.subject == res["subject"]

    # main.py çağrı biçimini de (sadece {"id": "corp_garanti"}) test et
    res_partial = await ai_service.generate_sales_message(
        product_description=PRODUCT_DESC,
        corporate={"id": "corp_garanti"},
        metrics={},
    )
    assert "Garanti BBVA" in res_partial["subject"]
    SalesMessageResponse(**res_partial)
    print(f"  -> {len(corporates)} kurumsal + partial ID çağrısı SalesMessageResponse ile %100 doğrulandı!")


async def test_generate_application_package(grants: list, metrics_dict: dict):
    print("\n[TEST 5] generate_application_package testi (Destek/Banka Aksiyonu)...")
    for g in grants:
        pkg = await ai_service.generate_application_package(
            product_description=PRODUCT_DESC,
            support_item=g,
            metrics=metrics_dict,
        )
        for key in (
            "title",
            "program_name",
            "executive_summary",
            "summary_bullets",
            "financial_snapshot",
            "required_documents",
            "checklist",
            "next_step_note",
            "disclaimer",
        ):
            assert pkg.get(key), f"Başvuru paketinde '{key}' eksik: {pkg}"
        assert isinstance(pkg["requires_kvkk_consent"], bool)

        # Yasaklı banka adı / anlaşmalı partner / SPK kontrolü
        full_blob = json.dumps(pkg, ensure_ascii=False)
        assert not ai_service._contains_forbidden_support_terms(full_blob), (
            f"Başvuru paketinde mevzuat/banka kırmızı çizgisi ihlali: {pkg['program_name']}"
        )

        # Pydantic ApplicationPackageResponse uyumu
        validated = ApplicationPackageResponse(**pkg)
        assert validated.program_name == pkg["program_name"]

    # Banka köprü kredisi KVKK zorunluluğu (main.py çağrı biçimi)
    bridge_pkg = await ai_service.generate_application_package(
        product_description=PRODUCT_DESC,
        support_item={"id": "supp_bank_bridge"},
        metrics={},
    )
    assert bridge_pkg["requires_kvkk_consent"] is True, "Köprü kredisinde requires_kvkk_consent=True olmalı!"
    ApplicationPackageResponse(**bridge_pkg)
    print(f"  -> {len(grants)} destek + köprü kredisi KVKK & mevzuat kontrolleri %100 doğrulandı!")


def test_fallback_json():
    print("\n[TEST 6] fallback_demo_response.json bütünlük kontrolü...")
    fb_path = DATA_DIR / "fallback_demo_response.json"
    assert fb_path.exists(), "backend/data/fallback_demo_response.json bulunamadı!"
    data = json.loads(fb_path.read_text(encoding="utf-8"))

    # AnalyzeResponse şemasıyla tam doğrulama
    parsed = AnalyzeResponse(**{
        k: data[k]
        for k in (
            "transactions",
            "metrics",
            "audit_trails",
            "projection_series",
            "money_map",
            "corporate_showcase",
            "investor_summary",
        )
    })
    assert 4.0 <= parsed.metrics.runway_months <= 4.3
    assert len(data["ai_matched_grants"]) == 3
    assert len(data["ai_matched_corporates"]) >= 3
    assert len(data["sample_sales_messages"]) >= 3
    assert len(data["sample_application_packages"]) == 3
    print(
        f"  -> fallback_demo_response.json geçerli! Runway={parsed.metrics.runway_months} ay, "
        f"Açık={parsed.metrics.cash_gap_date} ({parsed.metrics.cash_gap_amount:,.0f} TL)"
    )


async def test_llm_guards():
    """LLM yolu denetimi: sahte (kötü niyetli) LLM yanıtlarıyla uydurma rakam/iddiaların reddini test eder."""
    print("\n[TEST 7] LLM denetimi: uydurma rakam ve iddialar reddediliyor mu?")
    original_call = ai_service._call_llm_json
    old_key = os.environ.get("GEMINI_API_KEY")
    old_disable = os.environ.get("PIST_DISABLE_LLM")
    os.environ["GEMINI_API_KEY"] = "test-key"  # LLM yolunu aç (gerçek çağrı yapılmaz, sahte fonksiyon kullanılır)
    os.environ.pop("PIST_DISABLE_LLM", None)

    async def fake_llm(system_prompt, user_prompt):
        if "satış yazarısın" in system_prompt:
            return {"subject": "Garanti BBVA için pilot önerisi",
                    "message": "Merhaba, müşterilerimizde çağrı hacmini %65 azalttık ve üç bankayla çalışıyoruz. "
                               "Ürünümüz kısa sürede kurulur ve sonucu garanti ediyoruz. Görüşmek ister misiniz?"}
        if "başvuru" in system_prompt:
            return {"executive_summary": "Girişimimiz aylık 250.000 TL gelir ve 9 ay runway ile güçlü bir konumdadır, başvuru için idealdir.",
                    "summary_bullets": ["Aylık gelir 250.000 TL", "Runway 9 ay"],
                    "next_step_note": "Başvuruyu hemen tamamlayın, kesin onay alırsınız."}
        if "eşleştirme uzmanı" in system_prompt:
            return {"corporate_match_reasons": {"corp_turkcell": "Turkcell geçen ay bizimle pilot imzaladı ve büyük bütçe ayırdı."}}
        return None

    try:
        ai_service._call_llm_json = fake_llm
        msg = await ai_service.generate_sales_message(PRODUCT_DESC, {"id": "corp_garanti"}, {})
        assert "%65" not in msg["message"] and "garanti ediyoruz" not in msg["message"], "Uydurma rakamlı satış mesajı kabul edildi!"

        pkg = await ai_service.generate_application_package(
            PRODUCT_DESC, {"id": "supp_bank_bridge"}, {"runway_months": 4.1, "cash_gap_amount": 89199.0})
        blob = " ".join(pkg["summary_bullets"]) + pkg["executive_summary"]
        assert "9 ay" not in blob and "250.000" not in blob, "Motorla çelişen rakamlı başvuru özeti kabul edildi!"

        grants, corps = await ai_service.match_radar_and_grants(PRODUCT_DESC, 4.1)
        for c in corps:
            assert "imzaladı" not in c["match_reason"], "Uydurma iş birliği iddiası kabul edildi!"
        tubitak = [g for g in grants if g["id"] == "supp_tubitak_1507"]
        if tubitak:
            assert "6–7 ay" in tubitak[0]["fit_reason"], "Destek gerekçesi şablondan gelmeli (LLM yazmamalı)!"

        # İyi niyetli LLM yanıtı ise kabul edilmeli
        async def good_llm(system_prompt, user_prompt):
            if "satış yazarısın" in system_prompt:
                return {"subject": "Garanti BBVA müşteri operasyonları için kısa bir öneri",
                        "message": "Merhaba, çağrı merkezi otomasyonu için yeni kadrolar açtığınızı gördük. "
                                   "Geliştirdiğimiz yapay zekâ asistanı tekrar eden talepleri otomatik karşılıyor. "
                                   "Uygunsanız 15 dakikalık bir görüşmede nasıl çalıştığını göstermek isteriz."}
            return None
        ai_service._call_llm_json = good_llm
        msg2 = await ai_service.generate_sales_message(PRODUCT_DESC, {"id": "corp_garanti"}, {})
        assert msg2["message"].startswith("Merhaba, çağrı merkezi"), "Kurallara uyan LLM mesajı reddedilmemeli!"

        # PIST_DISABLE_LLM=1 iken LLM hiç çağrılmamalı (şablona düşmeli)
        os.environ["PIST_DISABLE_LLM"] = "1"
        msg_disabled = await ai_service.generate_sales_message(PRODUCT_DESC, {"id": "corp_garanti"}, {})
        assert not msg_disabled["message"].startswith("Merhaba, çağrı merkezi"), "PIST_DISABLE_LLM=1 LLM yolunu kapatmalı!"
    finally:
        ai_service._call_llm_json = original_call
        if old_key is None:
            os.environ.pop("GEMINI_API_KEY", None)
        else:
            os.environ["GEMINI_API_KEY"] = old_key
        if old_disable is None:
            os.environ.pop("PIST_DISABLE_LLM", None)
        else:
            os.environ["PIST_DISABLE_LLM"] = old_disable
    print("  -> Uydurma rakam/iddialar reddedildi, kurallara uyan LLM metni kabul edildi!")


async def test_investment_false_positives():
    """Müşteri adlarında geçen VC/ORTAK/FON harf dizileri yatırım sayılmamalı."""
    print("\n[TEST 8] Yatırım anahtar kelimelerinde yanlış pozitif kontrolü...")
    csv_text = "\n".join([
        "id,tarih,aciklama,tutar,bakiye",
        "fp_1,2026-11-02,GELEN EFT - EVCIL DUNYASI PET SHOP FATURA TAHSILAT,30000,30000",
        "fp_2,2026-11-03,GELEN EFT - ORTAKOY KAFE LTD FATURA TAHSILAT,20000,50000",
        "fp_3,2026-11-04,GELEN HAVALE - TELEFON MAGAZASI YAZILIM LISANS,15000,65000",
        "fp_4,2026-11-05,GELEN EFT - KREDI KULLANDIRIM,200000,265000",
    ])
    rows = await ai_service.classify_transactions(csv_text)
    cats = [r["category"] for r in rows]
    assert cats[:3] == ["musteri_geliri"] * 3, f"Müşteri ödemesi yanlışlıkla yatırım sayıldı: {cats}"
    assert cats[3] == "yatirim_fonlama", f"Kredi kullandırımı gelir sayılmamalı: {cats}"
    print("  -> EVCIL / ORTAKOY / TELEFON müşteri geliri, KREDI girişi yatırım/fonlama olarak doğru ayrıldı!")


async def main():
    print("=== KİŞİ 2 AI SERVİSİ & KALİBRE DEMO VERİSİ TEST SÜİTİ ===\n")
    csv_text = test_demo_csv_integrity()
    metrics, showcase = await test_classify_and_engine_calibration(csv_text)
    metrics_dict = metrics.model_dump()
    metrics_dict["regular_sgk_tax"] = showcase.regular_sgk_tax

    grants, corporates = await test_match_radar_and_grants(metrics.runway_months)
    await test_generate_sales_message(corporates, metrics_dict)
    await test_generate_application_package(grants, metrics_dict)
    test_fallback_json()
    await test_llm_guards()
    await test_investment_false_positives()

    print("\n=== TÜM KİŞİ 2 TESTLERİ %100 BAŞARIYLA GEÇTİ! ===")


if __name__ == "__main__":
    asyncio.run(main())
