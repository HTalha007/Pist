# Roadmap: Pist (Para Haritası) — Dikey Dilimler

## Dikey Dilimler Genel Bakış

| Dilim | Başlık | Kullanıcı Değeri | Kapsanan M | Karşılanan AC | Vites | Durum |
|---|---|---|---|---|---|---|
| **D0** | Walking Skeleton & VERIFY Kapısı | Temiz proje iskeleti, bağımlılıklar ve tek satırlık doğrulama komutu | - | - | Vites 1 | **Tamamlandı** |
| **D1** | Deterministik Finans Motoru | Kasa, net burn, runway, açık tespiti ve kur şoku simülasyonu | M-01, M-02, M-03 | AC-01, AC-02, AC-03 | Vites 2 | **Tamamlandı** |
| **D2** | FastAPI Backend & Mock Fallback | REST API uç noktaları, CORS ve Kişi 2 modül köprüsü | M-01, M-04, M-05 | AC-01, AC-04, AC-07 | Vites 2 | **Tamamlandı** |
| **D3** | Teşhis & 180 Günlük Projeksiyon | CSV dropzone, 4 KPI kartı, audit trail ve Recharts grafiği | M-01, M-02, M-03 | AC-01, AC-03 | Vites 1 | **Tamamlandı** |
| **D4** | Para Haritası, Çekmeceler & Yatırımcı Modalı | 2 kolonlu harita, KVKK kilitli başvuru, satış mesajı ve VC özeti | M-04, M-05 | AC-04, AC-05, AC-06, AC-07 | Vites 1 | **Tamamlandı** |

---

## 3 Adımlık Demo Senaryosu (Hackathon Sunumu)
1. **Adım 1:** Navbar'dan "Örnek Ekstreyle Dene" butonuna tıkla. Anında 4,1 ay runway, 1 Nisan'da 90.317 TL nakit açığı ve 180 günlük kırmızı eşikli nakit grafiğini gör. Herhangi bir KPI kartına tıklayarak matematiksel formül dökümünü (Audit Trail) aç.
2. **Adım 2:** Kur Şoku Şalterini `usd_plus_25` yap; açık tarihinin 17 Mart'a kayışını canlı izle. Para Haritasında 4 ay ömrü kalan girişim için sol kolondaki desteklerin ("Öncelik 1: Açığa Yetişen Kaynaklar") üstte olduğunu doğrula.
3. **Adım 3:** Banka Köprü Kredisi çekmecesini aç, KVKK açık rıza onay kutusunu işaretleyip başvuru paketini kopyala. Sağ kolondan Turkcell kurumsal müşteri çekmecesini açıp açık veri sinyalli e-posta taslağını incele. Navbar'dan "Yatırımcı Özeti" butonuna basıp VC sorularını ve tam metrikleri yazdırılabilir modalda göster.

---

## AC Kapsam ve İzlenebilirlik Matrisi

| Kabul Kriteri (AC) | İlgili Dilim | Test Dosyası / Doğrulama Yöntemi |
|---|---|---|
| **AC-01** (Demo ekstre 4,1 ay runway, 90k açık) | D1, D2, D3 | `backend/test_engine.py::test_demo_csv_calibration` |
| **AC-02** (Yatırım girişlerinin izolasyonu) | D1 | `backend/test_engine.py::test_investment_exclusion_from_revenue` |
| **AC-03** (Kur şoku simülasyonu) | D1, D3 | `backend/test_engine.py::test_fx_scenarios` |
| **AC-04** (Runway < 5.5 ay için sol kolon Destekler) | D1, D4 | `backend/test_engine.py::test_money_map_ranking` |
| **AC-05** (Banka kredisinde zorunlu KVKK onayı) | D4 | `frontend/src/components/SupportActionDrawer.tsx` |
| **AC-06** (Açık veri sinyalli satış mesajı) | D2, D4 | `backend/test_api_async.py::test_sales_message_endpoint` |
| **AC-07** (Kurumsal vitrinde gizlilik kalkanı) | D1, D4 | `backend/test_engine.py::test_corporate_showcase_privacy` |
