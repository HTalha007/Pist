# Architecture Specification: Pist (Para Haritası)

## 1. Sistem Bileşenleri ve Sorumluluk Sınırları

```text
+-------------------------------------------------------------------------+
|                              FRONTEND                                   |
|   React 19 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide      |
|                                                                         |
|  [Navbar: Logo, Rozetler, Yatırımcı Modal Butonu, Demo Butonu]          |
|  [Adım 1: Teşhis (CSV Dropzone, 4 KPI Kartı, Kur Şoku, 180g Grafik)]   |
|  [Adım 2: Para Haritası (Gerekçe Bandı, Sol: Destekler, Sağ: Müşteri)]  |
|  [Adım 3: Çekmeceler (Banka/Destek Paketi - KVKK Kilitli, Satış Mesajı)]|
|  [Arka Kapı Silahı: Yatırımcı Özeti Modalı + 3 VC Çetin Sorusu]        |
+------------------------------------+------------------------------------+
                                     | JSON REST API
                                     v
+-------------------------------------------------------------------------+
|                               BACKEND                                   |
|                     FastAPI (Python 3.11+ / 3.13)                      |
|                                                                         |
|   +-----------------------+     +-----------------------------------+   |
|   |   schemas.py          |     |   engine.py (Deterministik Motor) |   |
|   |   Pydantic v2 Veri    |     |   - Sıfır-AI matematik            |   |
|   |   Sözleşmesi          |     |   - 180 günlük günlük simülasyon  |   |
|   +-----------------------+     |   - Kasa, runway, açık tespiti    |   |
|                                 |   - 2 kolonlu Money Map sıralama  |   |
|   +-----------------------+     |   - Profil ve audit trail üretimi |   |
|   |   main.py             |     +-----------------------------------+   |
|   |   CORS, API Routes    |                       |                     |
|   |   /demo-csv, /analyze |                       v                     |
|   |   /simulate, /actions |     +-----------------------------------+   |
|   +-----------------------+     |   ai_service.py (Kişi 2 Modülü)   |   |
|                                 |   - Mock fallback hazır           |   |
|                                 |   - Açık veri sinyalli pitch      |   |
|                                 +-----------------------------------+   |
+-------------------------------------------------------------------------+
```

## 2. Kritik Veri Akışı (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Founder as Kurucu (Kullanıcı)
    participant UI as React SPA (Frontend)
    participant API as FastAPI (main.py)
    participant Engine as Deterministik Motor (engine.py)
    participant AIService as AI & Veri Servisi (ai_service.py)

    Founder->>UI: CSV yükler veya "Örnek Ekstre" tıklar
    UI->>API: POST /api/analyze (csv_content, pitch, fx_scenario)
    API->>Engine: run_financial_engine(...)
    Note over Engine: Saf Python: Net burn, runway, 180 gün simülasyonu
    Engine-->>API: FinancialMetrics, Projection, MoneyMap, Showcase, InvestorSummary
    API->>AIService: get_corporate_signals_or_fallback()
    AIService-->>API: Kurumsal müşteri sinyalleri & destek eşleşmeleri
    API-->>UI: AnalyzeResponse (JSON)
    UI-->>Founder: Teşhis kartları (4,1 ay), 180g grafik ve Para Haritası render edilir

    Founder->>UI: Kur Şoku Şalterini değiştirir (örn. USD +%25)
    UI->>API: POST /api/simulate (transactions, fx_scenario)
    API->>Engine: run_financial_engine(...)
    Engine-->>API: Yeni metrikler ve projeksiyon
    API-->>UI: Güncel grafik ve nakit açığı tarihi canlı kayar
```

## 3. Tehdit ve Gizlilik Modeli (Security & Privacy)
- **Zero-DB & Zero-Auth:** Sunucu diskine veya veritabanına hiçbir işlem kaydı yazılmaz. Analiz tamamlanıp yanıt döndükten sonra RAM serbest bırakılır.
- **Hassas Veri İzolasyonu:** Kurumsal vitrinde (`corporate_showcase`) kurucunun net runway'i ve nakit açığı tutarı **asla dışarı sızdırılmaz**; sadece düzenli vergi/SGK ödemesi ve finansal hijyen rozeti verilir.
- **KVKK Uyumluluğu:** Banka köprü kredisi başvuru paketini kopyalamadan veya indirmeden önce açık rıza onay kutusu zorunlu tutulur.
