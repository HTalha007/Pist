import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

# Güncellenmiş demo CSV verisini test et
BUILTIN_DEMO_CSV = """id,tarih,aciklama,tutar,bakiye
txn_1,2025-08-15,Kolektif House Ofis Kira,-25000,550000
txn_2,2025-08-20,Trendyol Marketplace B2B Tahsilat,85000,635000
txn_3,2025-08-26,SGK ve Muhtasar Vergi Odemesi,-52000,583000
txn_4,2025-09-01,Agustos Maas Odemeleri Bordro,-110000,473000
txn_5,2025-09-10,Amazon Web Services AWS Cloud,-24000,449000
txn_6,2025-09-12,OpenAI API Platform Fatura,-18000,431000
txn_7,2025-09-15,Kolektif House Ofis Kira,-25000,406000
txn_8,2025-09-20,Trendyol Marketplace B2B Tahsilat,80000,486000
txn_9,2025-09-26,SGK ve Muhtasar Vergi Odemesi,-53000,433000
txn_10,2025-10-01,Eylul Maas Odemeleri Bordro,-110000,323000
txn_11,2025-10-10,Amazon Web Services AWS Cloud,-26000,297000
txn_12,2025-10-12,OpenAI API Platform Fatura,-20000,277000
txn_13,2025-10-15,Kolektif House Ofis Kira,-25000,252000
txn_14,2025-10-18,Figma & Notion Yazilim Abonelikleri,-9500,242500
txn_15,2025-10-20,Trendyol Marketplace B2B Tahsilat,85000,327500
txn_16,2025-10-26,SGK ve Muhtasar Vergi Odemesi,-54000,273500
txn_17,2025-11-01,Ekim Maas Odemeleri Bordro,-115000,158500
txn_18,2025-11-05,Yatirimci Kopru Sermaye Aktarimi,440000,598500
txn_19,2025-11-10,Amazon Web Services AWS Cloud,-28000,570500
txn_20,2025-11-12,OpenAI API Platform Fatura,-22000,548500
txn_21,2025-11-15,Kolektif House Ofis Kira,-25000,523500
txn_22,2025-11-16,Trendyol Marketplace B2B Tahsilat,85000,608500
txn_23,2025-11-26,SGK ve Muhtasar Vergi Odemesi,-55000,553500"""

from main import rule_based_classify_csv
from engine import run_financial_engine

def test_engine_final():
    print("=== PIST FINAL MOTOR VE PARA HARITASI TESTI BASLIYOR ===")
    
    txns = rule_based_classify_csv(BUILTIN_DEMO_CSV)
    print(f"Toplam Ayrıştırılan İşlem: {len(txns)} adet")
    
    # Yatırım satırının doğru sınıflandırıldığını doğrula
    investor_txns = [t for t in txns if t.category == "yatirim_fonlama"]
    assert len(investor_txns) == 1, "Yatırımcı transferi 'yatirim_fonlama' kategorisinde olmalı"
    print(f"[TEST 0 - KRITIK BUG KORUMASI] Yatırım satırı: {investor_txns[0].description} -> {investor_txns[0].category}")

    # Motoru çalıştır
    metrics, trails, proj, money_map, showcase, investor = run_financial_engine(
        transactions=txns,
        product_description="B2B müşteri hizmetleri yapay zeka asistanı"
    )

    print("\n[TEST 1 - TEŞHİS VE KASA RÖNTGENİ]")
    print(f"  Başlangıç Kasası: {metrics.current_balance:,.0f} TL")
    print(f"  Aylık Müşteri Geliri: {metrics.monthly_revenue:,.0f} TL")
    print(f"  Aylık Brüt Gider: {metrics.monthly_burn:,.0f} TL")
    print(f"  Net Aylık Yakım: {metrics.net_monthly_burn:,.0f} TL")
    print(f"  Runway: {metrics.runway_months:.1f} Ay")
    print(f"  Nakit Açığı Tarihi: {metrics.cash_gap_date}")
    print(f"  Tepe Açık Tutarı: {metrics.cash_gap_amount:,.0f} TL")
    print(f"  En Büyük Müşteri: {metrics.top_customer_name} (%{metrics.top_customer_share*100:.1f})")

    assert 3.8 <= metrics.runway_months <= 4.4, f"Runway ~4.1 ay civarında olmalı, çıkan: {metrics.runway_months}"
    assert metrics.cash_gap_date is not None, "Nakit açığı tarihi tespit edilmeli"
    assert "Yatirimci" not in (metrics.top_customer_name or ""), "Yatırımcı en büyük müşteri listesine girmemeli!"
    print("  -> TEŞHİS VE RUNWAY MATEMATİĞİ TAM DOĞRULANDI!")

    # İki Kolonlu Para Haritası Sıralaması
    print("\n[TEST 2 - PARA HARİTASI (2 KOLON)]")
    print(f"  Öncelikli Taraf: {money_map.priority_side} (Beklenen: supports)")
    print(f"  Sıralama Gerekçesi: {money_map.ranking_reason}")
    print(f"  Destekler (Sol Kolon): {len(money_map.supports)} adet")
    print(f"  Müşteriler (Sağ Kolon): {len(money_map.corporates)} adet")

    assert money_map.priority_side == "supports", "Runway < 5.5 iken priority_side 'supports' olmalı"
    assert len(money_map.supports) >= 3, "En az 3 destek programı bulunmalı"
    assert len(money_map.corporates) >= 3, "En az 3 kurumsal alıcı bulunmalı"
    assert money_map.supports[0].requires_kvkk_consent == True, "Banka köprü kredisi zorunlu KVKK onayı gerektirmeli"
    print("  -> PARA HARİTASI VE RUNWAY ÖNCELİKLENDİRMESİ BAŞARILI!")

    # Kurumsal Vitrin Gizlilik Kontrolü
    print("\n[TEST 3 - KURUMSAL VİTRİN KVKK & GİZLİLİK]")
    showcase_dict = showcase.model_dump() if hasattr(showcase, "model_dump") else showcase.__dict__
    assert "runway_months" not in showcase_dict, "Kurumsal vitrinde runway_months ASLA bulunamaz!"
    assert "cash_gap_amount" not in showcase_dict, "Kurumsal vitrinde cash_gap_amount ASLA bulunamaz!"
    print(f"  Rozet: {showcase.hygiene_badge}")
    print(f"  Düzenli SGK/Vergi: {showcase.regular_sgk_tax}")
    print(f"  Gizli Bilgi Notu: {showcase.hidden_sensitive_note}")
    print("  -> KURUMSAL VİTRİN GİZLİLİĞİ %100 DOĞRULANDI!")

    # Kur Şoku Şalteri (USD +%25)
    print("\n[TEST 4 - KUR ŞOKU ŞALTERİ]")
    metrics_fx, _, _, _, _, _ = run_financial_engine(
        transactions=txns,
        fx_scenario="usd_plus_25"
    )
    print(f"  Normal Net Yakım: {metrics.net_monthly_burn:,.0f} TL -> Kur Şoku Net Yakım: {metrics_fx.net_monthly_burn:,.0f} TL")
    print(f"  Normal Runway: {metrics.runway_months:.1f} ay -> Kur Şoku Runway: {metrics_fx.runway_months:.1f} ay")
    assert metrics_fx.net_monthly_burn > metrics.net_monthly_burn, "Kur şokunda gider ve net yakım artmalı"
    assert metrics_fx.runway_months < metrics.runway_months, "Kur şokunda runway kısalmalı"
    print("  -> KUR ŞOKU ŞALTERİ BAŞARIYLA ÇALIŞIYOR!")

    print("\n=== TÜM PİST FINAL MOTOR VE PARA HARİTASI TESTLERİ %100 GEÇTİ! ===")

if __name__ == "__main__":
    test_engine_final()
