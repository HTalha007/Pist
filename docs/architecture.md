# Architecture Specification: Pist (Para Haritası)

## 1. Sistem Bileşenleri ve Sorumluluk Sınırları

```text
+-------------------------------------------------------------------------+
|                              FRONTEND                                   |
|   React 18 + TypeScript + Vite 5 + Tailwind CSS + Recharts + Lucide    |
|   (Trueform Açık Nötr Tema — ui-design/DESIGN.md & styles/tokens.css)   |
|                                                                         |
|  [SidebarLayout (232px rol bazlı sol menü + 52px sticky breadcrumb bar)] |
|   Startup olarak:                                                       |
|   1. Kokpit (DiagnosisSection + CashProjectionChart: CSV/Demo/?demo=1,  |
|      4 KPI, AuditTrail, 16 kombinasyonlu senaryo önbelleği, 180g dinamik|
|      grafik, İşlem Kategorisi Düzenleme)                                |
|   2. Para Haritası (MoneyMapSection: Karar Kartı + 3 Özet Metrik + CTA  |
|      + 2 Sekmeli Kart Düzeni & Filtreler — Destekler [7], Kurumsal [4]) |
|   3. Yatırımcı Özeti (InvestorSummaryModal: Yatırımcı + Kurumsal sekme, |
|      3 VC Çetin Sorusu, yazdırılabilir çıktı)                           |
|   Kurum olarak:                                                         |
|   4. Kurumsal Değerlendirme (CorporateEvaluatorModal: #showcase /       |
|      .pist.json HMAC-SHA256 imza, 2 eksenli doğrulama ve K8 Güven Kutusu)|
|   5. Startup Dizini (StartupDirectorySection: Üyeliksiz Kart Düzeni,    |
|      ÖRNEK VERİ, SideSheet Opt-in Yayın & İletişim Yetki Kapısı)        |
|  [Çekmeceler & UI: SupportActionDrawer (KVKK kilitli), CorporateAction- |
|   Drawer, SideSheet, PageHeader, LegalNote, AnimatedNumber]             |
|  [Yardımcılar & Hook'lar: utils/{format,scenarios}.ts, hooks/{useExit-  |
|   Transition,useTweenedNumber}.ts]                                      |
+------------------------------------+------------------------------------+
                                     | JSON REST API
                                     v
+-------------------------------------------------------------------------+
|                               BACKEND                                   |
|                     FastAPI (Python 3.11+ / 3.13)                       |
|                                                                         |
|   +-----------------------+     +-----------------------------------+   |
|   |   schemas.py          |     |   engine.py (Deterministik Motor) |   |
|   |   Pydantic v2 Veri    |     |   - Sıfır-AI finans matematiği    |   |
|   |   Sözleşmesi          |     |   - 180g simülasyon & 5 senaryo   |   |
|   |   (extra="forbid"     |     |   - grants.json + iç kaldıraçlar  |   |
|   |    DirectoryProfile)  |     |   - HMAC-SHA256 vitrin imzalama   |   |
|   +-----------------------+     +-----------------------------------+   |
|                                                   ^                     |
|   +-----------------------+                       |                     |
|   |   main.py (11 Rota)   |     +-----------------------------------+   |
|   |   GET  /health        |     |   ai_service.py (Kişi 2 Modülü)   |   |
|   |   GET  /api/demo-csv  |---->|   - CSV sınıflandırma (kural/LLM) |   |
|   |   POST /api/analyze   |     |   - 5 sn timeout & çıktı denetimi |   |
|   |   POST /api/simulate  |     |   - Satış mesajı & başvuru paketi |   |
|   |   POST /api/showcase/ |     |   - PIST_DISABLE_LLM=1 fallback   |   |
|   |        verify         |     +-----------------------------------+   |
|   |   POST /api/action/   |                                             |
|   |        sales-message  |     +-----------------------------------+   |
|   |   POST /api/action/   |     |   directory.py & entitlements.py  |   |
|   |        application-   |---->|   - RAM içi opt-in Startup Dizini |   |
|   |        package        |     |   - Seviye C gizli, TTL otokaldır |   |
|   |   GET  /api/plans     |     |   - Sunucu 403/200 yetki kapısı   |   |
|   |   GET  /api/directory |     |   - Pilot erişim bayrağı & K9     |   |
|   |   POST /api/directory/|     +-----------------------------------+   |
|   |        publish        |                                             |
|   |   POST /api/directory/|     Veri: backend/data/{demo_ekstre.csv,    |
|   |        {id}/contact-  |           grants.json, fallback_demo...}    |
|   |        request        |                                             |
|   +-----------------------+                                             |
+-------------------------------------------------------------------------+
```

## 2. Kritik Veri Akışı (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Founder as Kurucu (Kullanıcı)
    participant UI as React SPA (Frontend)
    participant API as FastAPI (main.py)
    participant AIService as AI Pipeline (ai_service.py)
    participant Engine as Deterministik Motor (engine.py)

    Founder->>UI: CSV yükler veya "Örnek veriyi yükle" tıklar
    UI->>API: POST /api/analyze (csv_text, product_description, ...)
    API->>AIService: classify_transactions(csv_text)
    Note over AIService: Kural tabanlı / opsiyonel LLM (5 sn timeout) + yatırım izolasyonu
    AIService-->>API: Sınıflandırılmış Transaction listesi
    API->>Engine: run_financial_engine(transactions, ...)
    Note over Engine: Saf Python: Net burn, runway, 180g projeksiyon, MoneyMap, HMAC vitrin
    Engine-->>API: AnalyzeResponse (metrics, projection, money_map, showcase, investor_summary)
    API-->>UI: AnalyzeResponse (JSON)
    UI-->>Founder: Kokpit (4,1 ay, 12 Mart 2027), 180g grafik ve Para Haritası render edilir

    Founder->>UI: Çoklu Stres Testi şalterlerini değiştirir (örn. USD +%25)
    UI->>API: POST /api/simulate (transactions, scenario: ["usd_plus_25"])
    API->>Engine: run_financial_engine(...)
    Engine-->>API: Güncel metrikler ve projeksiyon (~3,0 ay, 12 Şubat 2027)
    API-->>UI: Güncel grafik ve nakit açığı tarihi canlı kayar

    Founder->>UI: Kurumsal Vitrin paketini (#showcase / .pist.json) doğrular
    UI->>API: POST /api/showcase/verify (showcase)
    API->>Engine: verify_showcase_package(showcase)
    Engine-->>API: HMAC-SHA256 imza + 14 gün geçerlilik sonucu
    API-->>UI: ShowcaseVerifyResponse
```

## 3. Tehdit ve Gizlilik Modeli (Security & Privacy)
- **Zero-DB & Zero-Auth:** Sunucu diskine veya veritabanına hiçbir işlem kaydı yazılmaz. Analiz tamamlanıp yanıt döndükten sonra RAM serbest bırakılır.
- **KVKK Log Sızıntı Koruması:** `main.py` içindeki global `safe_exception_handler` ham CSV veya bordro metinlerinin sunucu hata loglarına ve HTTP 500 yanıtlarına sızmasını engeller.
- **Hassas Veri İzolasyonu & HMAC-SHA256 İmzalama:** Kurumsal vitrinde (`corporate_showcase`) kurucunun ham runway ayı ve nakit açığı tutarı **asla dışarı sızdırılmaz**; yalnızca iki eksenli doğrulama (**Veri Yeterliliği: Seviye A/B/C** ve **Kaynak: Seviye 1 Kurucu Beyanı CSV**) sunulur. Paket sunucuda `PIST_SHOWCASE_SIGNING_KEY` ile kanonik JSON üzerinden `HMAC-SHA256` imzalanır (`PIST_ENV=production` iken anahtar zorunludur), 14 gün geçerlidir ve `#showcase` URL fragment veya `.pist.json` taşıyıcı belgesi olarak paylaşılır.
- **KVKK Uyumluluğu:** Banka köprü kredisi başvuru paketini kopyalamadan veya indirmeden önce açık rıza onay kutusu (`requires_kvkk_consent`) zorunlu tutulur.
- **AI Çıktı Güvenlik Duvarı:** `ai_service.py` motor dışı uydurma rakam veya yasaklı ortaklık/banka iddiası üretirse metni reddedip deterministik şablona döner.
- **Sıfır-Ham-Veri Dizin Kalkanı & Sunucu Yetki Kapısı (`DEC-12`):** `backend/directory.py` yalnızca HMAC doğrulamalı ve süresi dolmamış `DirectoryProfile` (`ConfigDict(extra="forbid")`) kayıtlarını RAM'de tutar; ham CSV, `runway_months`, `cash_gap_amount`, net burn, kasa bakiyesi ve seviye geçmişi asla kabul edilmez veya dönülmez. `Seviye C` varsayılan gizlidir ve süresi dolmuş kayıtlar otomatik düşer. `backend/entitlements.py` dizin yayını ve kurumsal iletişim talebi için sunucu taraflı `403/200` denetimi uygular; K8 kapsamında imzanın yalnızca bütünlüğü ve tazeliği doğruladığı (kaynak CSV doğruluğunu garanti etmediği) her doğrulama yüzeyinde açıkça belirtilir.
