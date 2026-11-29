# Acceptance Criteria: Pist (Para Haritası)

## Kabul Kriterleri Tablosu

| ID | Bağlı MVP | Given / When / Then | Test Yöntemi | Kritik Alan mı? |
|---|---|---|---|---|
| **AC-01** | M-01, M-02 | **Given** varsayılan 51 satırlık `backend/data/demo_ekstre.csv` yüklendiğinde (`GET /api/demo-csv`), **When** `/api/analyze` çağrıldığında, **Then** `runway_months` ~4,1 ay, `cash_gap_date` `2027-03-12` ve `cash_gap_amount` `89.199 TL` olmalıdır. *(Yedek 23 satırlık `BUILTIN_DEMO_CSV` motor birim testinde ~4,1 ay / `2026-04-01` / ~90k TL kalibrasyonunu korur.)* | Birim & Pipeline Testi (`test_engine.py`, `test_ai_service.py`) | Evet |
| **AC-02** | M-02 | **Given** ekstrede tek seferlik yatırım girişi (`yatirim_fonlama`) olduğunda, **When** aylık gelir hesaplandığında, **Then** bu tutar `monthly_revenue` toplamına dahil edilmemelidir. | Birim Test (`test_engine.py`, `test_ai_service.py`) | Evet |
| **AC-03** | M-03 | **Given** çoklu stres testinde `usd_plus_25` (veya `inflation`, `lose_top_customer`, `collection_delay_30d`) seçildiğinde, **When** `/api/simulate` çağrıldığında, **Then** nakit açığı tarihi daha erkene çekilmeli ve net burn artmalıdır. | Birim & Entegrasyon Testi (`test_engine.py`, `test_api_async.py`) | Hayır |
| **AC-04** | M-04 | **Given** hesaplanan runway 5,5 aydan kısa olduğunda (`runway < 5.5`), **When** Para Haritası oluşturulduğunda, **Then** `priority_side = "supports"` olmalı, Destekler sekmesi önde açılmalı ve gerekçe bandında kurumsal satışın 4–6 ay sürdüğü açıklanmalıdır. | Birim Test (`test_engine.py`) | Evet |
| **AC-05** | M-04 | **Given** Destekler çekmecesinde Banka Köprü Kredisi seçildiğinde, **When** KVKK onay kutusu işaretlenmediğinde, **Then** Başvuru paketi kopyalama butonu (paket yüklenirken dahil) devre dışı (disabled) kalmalıdır. | E2E / UI Doğrulama (`SupportActionDrawer.tsx`) | Evet |
| **AC-06** | M-04 | **Given** Kurumsal Müşteri çekmecesi açıldığında, **When** müşteri satırı tıklandığında, **Then** açık veri sinyal kaynağı, prototip uyarı etiketi ve hazır satış mesajı taslağı gösterilmelidir. | API & UI Doğrulama (`test_api_async.py`, `CorporateActionDrawer.tsx`) | Hayır |
| **AC-07** | M-05 | **Given** Kurumsal Vitrin çıktısı incelendiğinde, **When** payload kontrol edildiğinde, **Then** kesin runway ayı ve nakit açığı tutarı gizlenmiş olmalı, yalnızca iki eksenli finansal hijyen ve kaynak seviyesi sunulmalıdır. | Birim Test (`test_engine.py`) | Evet |
| **AC-08** | M-05 | **Given** sunucu tarafından `HMAC-SHA256` imzalanmış bir Kurumsal Vitrin paketi değiştirildiğinde veya süresi (14 gün) dolduğunda, **When** `POST /api/showcase/verify` çağrıldığında, **Then** doğrulama reddedilmelidir (`valid: false`). | Birim & Entegrasyon Testi (`test_engine.py`, `test_api_async.py`) | Evet |
| **AC-09** | NFR-01 | **Given** hassas bordro/satır içeriği taşıyan CSV işlendiğinde, **When** `/api/analyze` çalıştırıldığında veya hata oluştuğunda, **Then** ham CSV içeriği sunucu loglarına sızmamalıdır. | Entegrasyon Testi (`test_api_async.py`) | Evet |
| **AC-10** | M-04 | **Given** LLM yanıtında motor dışı rakam, yasaklı banka/partner iddiası veya timeout oluştuğunda, **When** `ai_service.py` çalıştırıldığında, **Then** çıktı reddedilip 0 exception ile deterministik şablona düşmelidir. | Pipeline Testi (`test_ai_service.py`) | Evet |
| **AC-11** | Faz A (DEC-12) | **Given** `GET /api/directory` üyeliksiz çağrıldığında, **When** yanıt incelendiğinde, **Then** yasaklı finansal alanlar (`runway_months`, `cash_gap_amount`, `net_burn`, `current_balance`, `csv_text`) ve seviye geçmişi bulunmamalı, `Seviye C` varsayılan gizli olmalı, süresi dolmuş kayıtlar dönmemelidir; VKN yalnızca kurucunun açık `share_vkn_in_directory` onayıyla görünmeli (onaysız yayın `400`), tekrar yayında profil kimliği korunmalı ve kapasite dolunca yeni yayın `429` dönmelidir. | Birim & API Testi (`test_directory_entitlements.py`) | Evet |
| **AC-12** | Faz A (DEC-12) | **Given** `POST /api/directory/publish` veya `POST /api/directory/{id}/contact-request` çağrıldığında, **When** ücretsiz plan kullanıldığında, **Then** sunucu `403` dönmeli (`PIST_PILOT_FREE_CORPORATE_ACCESS=1` hariç), `Pro` planda `200` dönmeli; `MoneyMap` destek sıralaması plandan bağımsız kalmalı ve mevcut destek başvuru paketi ücretsiz erişilebilir olmalıdır. | Birim & API Testi (`test_directory_entitlements.py`) | Evet |

## Definition of Done (Bitti Tanımı)
- [x] Çekirdek doğrulama kapısı (`.\scripts\verify.ps1`: `test_engine.py`, `test_api_async.py`, `npm --prefix frontend run build`) yeşil.
- [x] Faz A dizin, gizlilik ve yetki testleri (`python backend/test_directory_entitlements.py`, 13/13) yeşil ve `verify.ps1` kapısına dahil.
- [x] AI Pipeline doğrulama testleri (`python backend/test_ai_service.py`, normal ve `PIST_DISABLE_LLM=1` modlarında) yeşil.
- [x] Frontend derlemesi (`npm --prefix frontend run build`) 0 hata ile `dist/` paketini üretiyor.
- [x] Kod tabanında hassas anahtar (secret) veya diske/DB'ye yazılan kullanıcı verisi bulunmuyor.
