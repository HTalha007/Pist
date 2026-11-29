# Roadmap: Pist (Para Haritası) — Dikey Dilimler

## Dikey Dilimler Genel Bakış

| Dilim | Başlık | Kullanıcı Değeri | Kapsanan M | Karşılanan AC | Vites | Durum |
|---|---|---|---|---|---|---|
| **D0** | Walking Skeleton & VERIFY Kapısı | Temiz proje iskeleti, bağımlılıklar ve tek satırlık doğrulama komutu | - | - | Vites 1 | **Tamamlandı** |
| **D1** | Deterministik Finans Motoru | Kasa, net burn, runway, açık tespiti ve stres testi simülasyonu | M-01, M-02, M-03 | AC-01, AC-02, AC-03 | Vites 2 | **Tamamlandı** |
| **D2** | FastAPI Backend & Mock Fallback | REST API uç noktaları, CORS ve Kişi 2 modül köprüsü | M-01, M-04, M-05 | AC-01, AC-04, AC-07 | Vites 2 | **Tamamlandı** |
| **D3** | Teşhis & 180 Günlük Projeksiyon | CSV dropzone, 4 KPI kartı, audit trail ve Recharts grafiği | M-01, M-02, M-03 | AC-01, AC-03 | Vites 1 | **Tamamlandı** |
| **D4** | Para Haritası, Çekmeceler & Yatırımcı Modalı | Öncelikli harita, KVKK kilitli başvuru, satış mesajı ve VC özeti | M-04, M-05 | AC-04, AC-05, AC-06, AC-07 | Vites 1 | **Tamamlandı** |
| **D5** | Sertleştirme Planı v2 | 5'li çoklu senaryo, HMAC-SHA256 vitrin imzalama & `/api/showcase/verify`, 2 eksenli doğrulama, KVKK log koruması, `supp_internal_levers` | M-02, M-03, M-04, M-05 | AC-03, AC-07, AC-08, AC-09 | Vites 3 | **Tamamlandı** |
| **D6** | Trueform UI Yeniden Tasarımı | Açık nötr tasarım sistemi (`DESIGN.md` / `tokens.css`), Sidebar 4 görünüm, 2 sekmeli kompakt tablo | M-01..M-05 | AC-01..AC-08 | Vites 1 | **Tamamlandı** |
| **D7** | Kişi 2 AI Pipeline Entegrasyonu | `ai_service.py` (5 sn timeout, çıktı denetimi, fallback), `grants.json` (6 doğrulanmış destek), 51 satırlık `demo_ekstre.csv` | M-01, M-04 | AC-01, AC-02, AC-06, AC-10 | Vites 2 | **Tamamlandı** |
| **D8** | Faz A — Güven Dili, Startup Dizini & Yetki Katmanı | K8 imza sınırı kutusu, K9 sıralama bağımsızlığı, DB'siz opt-in Startup Dizini (`ÖRNEK VERİ`), sunucu `403/200` yetki kapısı, `docs/business-model.md` | M-04, M-05 | AC-11, AC-12 | Vites 3 | **Tamamlandı** |
| **D8.5** | Demo Hazırlık UI Denetimi, Rol Bazlı Menü & Hareket Cilası (`v1.5`..`e54a53d`) | İç plan/jargon temizliği, rol bazlı 2 gruplu Sidebar, 16 senaryolu önbellek & `?demo=1`, `CashProjectionChart`, kart düzeni (`MoneyMapSection`, `StartupDirectorySection`), `SideSheet`/`PageHeader`/`LegalNote`/`AnimatedNumber`, hareket token'ları ve `verify.ps1` 4/4 | M-01..M-05 | AC-04..AC-12 | Vites 1 | **Tamamlandı** |
| **D9** | Kişi 1 Açık Veri `corporates.json` | Genişletilmiş doğrulanmış kurumsal müşteri veri setinin bağlanması *(token verimliliği için bilinçli olarak en sona bırakıldı)* | M-04 | AC-06 | Vites 2 | **Bekliyor (Bilinçli Erteleme)** |
| **Faz B** | Gerçek Ürün (Auth, Kalıcı DB, İlan Panosu, Seviye 2+) | Magic-link hesaplar (K3), kalıcı depolama, kurumsal ilan panosu (K6) & başvuru kutusu (K7), gerçek ödeme ve Açık Bankacılık | — | — | Vites 3 | **Ertelendi (Faz B)** |

---

## 3 Adımlık Demo Senaryosu (Hackathon Sunumu)
1. **Adım 1 (Kokpit):** Kokpit başlangıç ekranından *"Örnek veriyi yükle"* butonuna tıkla (veya sunumda doğrudan `http://localhost:5173/?demo=1` aç — `backend/data/demo_ekstre.csv`, 51 satır). Anında **4,1 ay runway**, **464.250 TL kasa**, **114.298 TL/ay net burn**, **`12 Mart 2027`'de 89.199 TL nakit açığı** ve 180 günlük 0 TL eşikli dinamik nakit grafiğini gör. Herhangi bir KPI kartına tıklayarak matematiksel formül dökümünü (Audit Trail) aç.
2. **Adım 2 (Stres Testi & Para Haritası):** Stres testi şalterlerinden `USD +%25` (ve isteğe bağlı `Ana müşteri kaybı` / `Tahsilat +30 gün`) seç; önbellekten beklemeden güncellenen grafikte runway'in **~3,0 aya** ve açık tarihinin **`12 Şubat 2027`** tarihine kayışını canlı izle. Sol menüden (`Startup olarak`) **Para haritası** görünümüne geç; üst karar kartını, tek birincil aksiyon butonunu ve 4,1 ay ömür nedeniyle **Destekler ve finansman** sekmesinin (7 seçenek: iç kaldıraçlar + doğrulanmış `grants.json` programları) önde açıldığını doğrula.
3. **Adım 3 (Aksiyon, Startup Dizini, HMAC Doğrulama & Yatırımcı Özeti):** Banka Köprü Kredisi kartından çekmeceyi aç, KVKK açık rıza onay kutusunu işaretleyip başvuru paketini kopyala. **Kurumsal müşteriler** sekmesinden `Turkcell` kartını açıp açık veri sinyalli e-posta taslağını ve Kurumsal Vitrin paylaşımını (`#showcase` / `.pist.json`) incele. Sol menüden (`Kurum olarak`) **Startup dizini** ile ham finansal veri sızdırmayan kurumsal keşif akışını, **Kurumsal değerlendirme** ile HMAC imzasını + K8 güven sınırını ve (`Startup olarak`) **Yatırımcı özeti** ekranında VC sorularını + tam metrikleri göster.

---

## AC Kapsam ve İzlenebilirlik Matrisi

| Kabul Kriteri (AC) | İlgili Dilim | Gerçek Test Dosyası / Doğrulama Yöntemi |
|---|---|---|
| **AC-01** (51 satırlık canlı demo 4,1 ay / `2027-03-12` / 89.199 TL + 23 satırlık yedek kalibrasyon) | D1, D2, D3, D7 | `backend/test_engine.py::test_engine_final`, `backend/test_ai_service.py::test_classify_and_engine_calibration` |
| **AC-02** (Yatırım girişlerinin izolasyonu ve yanlış-pozitif koruması) | D1, D7 | `backend/test_engine.py::test_engine_final`, `backend/test_ai_service.py::test_investment_false_positives` |
| **AC-03** (5'li çoklu stres testi simülasyonu) | D1, D3, D5 | `backend/test_engine.py::test_engine_final`, `backend/test_api_async.py::main` |
| **AC-04** (Runway < 5,5 ay için Destekler önceliği ve gerekçe bandı) | D1, D4, D6, D8.5 | `backend/test_engine.py::test_engine_final`, `frontend/src/components/MoneyMapSection.tsx` |
| **AC-05** (Banka kredisinde zorunlu KVKK onay kilidi) | D4 | `frontend/src/components/SupportActionDrawer.tsx`, `backend/test_api_async.py::main` |
| **AC-06** (Açık veri sinyalli satış mesajı & prototip etiketi) | D2, D4, D7 | `backend/test_api_async.py::main`, `backend/test_ai_service.py::test_generate_sales_message` |
| **AC-07** (Kurumsal vitrinde gizlilik kalkanı & 2 eksenli hijyen) | D1, D4, D5 | `backend/test_engine.py::test_engine_final` |
| **AC-08** (HMAC-SHA256 imza doğrulama & 14 gün geçerlilik) | D5 | `backend/test_engine.py::test_engine_final`, `backend/test_api_async.py::main` |
| **AC-09** (KVKK log sızıntı koruması) | D5 | `backend/test_api_async.py::main` |
| **AC-10** (LLM 5 sn timeout, çıktı denetimi & deterministik fallback) | D7 | `backend/test_ai_service.py::test_llm_guards` |
| **AC-11** (Dizin Sıfır-Ham-Veri gizliliği, `Seviye C` gizli, süresi dolanlar kalkar, seviye geçmişi yok) | D8 | `backend/test_directory_entitlements.py` |
| **AC-12** (Sunucu `403/200` yetki kapısı, `PIST_PILOT_FREE_CORPORATE_ACCESS` ve K9 sıralama bağımsızlığı) | D8 | `backend/test_directory_entitlements.py` |
