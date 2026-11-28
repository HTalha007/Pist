# Acceptance Criteria: Pist (Para Haritası)

## Kabul Kriterleri Tablosu

| ID | Bağlı MVP | Given / When / Then | Test Yöntemi | Kritik Alan mı? |
|---|---|---|---|---|
| **AC-01** | M-01, M-02 | **Given** 23 satırlık kalibre edilmiş demo ekstre yüklendiğinde, **When** `/api/analyze` çağrıldığında, **Then** `runway_months` 4,0–4,3 ay arasında çıkmalı, `cash_gap_date` ~2026-04-01 ve `cash_gap_amount` ~85.000–95.000 TL olmalıdır. | Birim Test (`test_engine.py`) | Evet |
| **AC-02** | M-02 | **Given** ekstrede tek seferlik yatırım girişi (`yatirim_fonlama`) olduğunda, **When** aylık gelir hesaplandığında, **Then** bu tutar `monthly_revenue` toplamına dahil edilmemelidir. | Birim Test (`test_engine.py`) | Evet |
| **AC-03** | M-03 | **Given** Kur Şoku Şalteri `usd_plus_25` seçildiğinde, **When** `/api/simulate` çağrıldığında, **Then** nakit açığı tarihi daha erkene çekilmeli ve net burn artmalıdır. | Entegrasyon Testi (`test_api_async.py`) | Hayır |
| **AC-04** | M-04 | **Given** hesaplanan runway 5,5 aydan kısa olduğunda (`runway < 5.5`), **When** Para Haritası oluşturulduğunda, **Then** `priority_side = "supports"` olmalı ve gerekçe bandında kurumsal satışın 4-6 ay sürdüğü açıklanmalıdır. | Birim Test (`test_engine.py`) | Evet |
| **AC-05** | M-04 | **Given** Destekler çekmecesinde Banka Köprü Kredisi seçildiğinde, **When** KVKK onay kutusu işaretlenmediğinde, **Then** Başvuru Kopyalama / İndirme butonları devre dışı (disabled) kalmalıdır. | E2E / UI Doğrulama | Evet |
| **AC-06** | M-04 | **Given** Kurumsal Müşteri çekmecesi açıldığında, **When** müşteri kartı tıklandığında, **Then** açık veri sinyal kaynağı (KAP, iş ilanı vb.) ve hazır satış mesajı taslağı gösterilmelidir. | UI Doğrulama | Hayır |
| **AC-07** | M-05 | **Given** Kurumsal Vitrin çıktısı incelendiğinde, **When** payload kontrol edildiğinde, **Then** kesin runway ayı ve nakit açığı tutarı gizlenmiş olmalı, yalnızca finansal hijyen rozeti sunulmalıdır. | Birim Test (`test_engine.py`) | Evet |

## Definition of Done (Bitti Tanımı)
- [x] Tüm AC'ler için otomatik testler (`test_engine.py` ve `test_api_async.py`) yeşil.
- [x] Frontend derlemesi (`npm run build`) 0 hata ile `dist/` paketini üretiyor.
- [x] Dev-workflow `verify.ps1` tek satırlık doğrulama komutu başarıyla tamamlanıyor.
- [x] Kod tabanında hassas anahtar (secret) veya persist edilen veri bulunmuyor.
