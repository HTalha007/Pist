# HANDOFF.md (Ekip ve IDE Devir Protokolü)

- **Devreden Rol / Ortam:** Kişi 3 (Core Backend, Deterministik Motor & Frontend) — Antigravity IDE
- **Devralan Rol:** Kişi 1 (`backend/data/corporates.json` final teslimi) veya Kişi 3 (son yayın hazırlığı)
- **Aktif Aşama / Durum:** Faz A (Güven Dili K8, Sıralama Bağımsızlığı K9, Sıfır-Ham-Veri Opt-in Startup Dizini K1/K2/K5, Yetki Katmanı K4) + `v1.5` Güvenlik/QA + Rol Bazlı UI & Hareket Cilası (Tamamlandı — Demo Hazır)
- **Branch & Commit Durumu:** `main` | `e54a53d` (`v1.4` + `v1.5` + 11 UI cilası commit'i, 2026-11-29) — Rol bazlı 5 görünümlü Sidebar çalışma alanı, 11 API uç noktası, 16 senaryolu önbellek, HMAC doğrulayıcı ve Kişi 2 AI Pipeline entegrasyonu
- **Mevcut VERIFY Durumu:** **YEŞİL** (`.\scripts\verify.ps1` 4/4 — motor 10/10, API 8/8, `test_directory_entitlements.py` 13/13, frontend build — ve `python backend/test_ai_service.py` 8/8 hatasız geçiyor).

---

## Koddaki Kritik Bağlam ve Mimari Kurallar
1. **Yatırım Gelir İzolasyonu:**
   `backend/engine.py` içinde `monthly_revenue` hesabı yalnızca `direction == "in"` ve `category == "musteri_geliri"` olan satırları toplar. Tek seferlik yatırım (`yatirim_fonlama`) kasa bakiyesinde kalır ama aylık geliri şişirmez.
2. **Demo Ekstre Kalibrasyonu (`backend/data/demo_ekstre.csv`):**
   51 satırlık satır-satır tutarlı demo ekstre (2026-09-01..2026-11-29). Kasa: 464.250 TL, Net Burn: 114.298 TL/ay, Runway: 4,1 ay, Açık: 2027-03-12 tarihinde 89.199 TL (`USD +%25` senaryosunda ~3,0 ay / 2027-02-12, Kurumsal Vitrin `Seviye A`). Yedek `BUILTIN_DEMO_CSV` (23 satır) `backend/main.py` içinde korunur.
3. **Kişi 2 AI Pipeline (`backend/ai_service.py`):**
   Entegre edildi (`ai_service_available: true`). `x-goog-api-key` başlığı, 5 sn timeout, kelime bazlı yatırım izolasyonu, LLM çıktı denetimi, doğrulanmış `backend/data/grants.json` (6 program + `supp_internal_levers` = 7 seçenek) ve `PIST_DISABLE_LLM=1` deterministik fallback koruması aktif.
4. **Hukuki Koruma & HMAC Doğrulama:**
   Banka köprü kredisi çekmecesinde `requires_kvkk_consent = true` kuralı mevcuttur; frontend'de onay kutusu işaretlenmeden kopyalama/indirme yapılamaz. Kurumsal Vitrin paketleri sunucuda `HMAC-SHA256` ile imzalanır ve `POST /api/showcase/verify` ile doğrulanır.
5. **Kişi 1 `corporates.json` Durumu (Bilinçli Erteleme):**
   `backend/data/corporates.json` henüz repoya eklenmedi (IDE'de büyük veri setinin token tüketimini önlemek için bilinçli olarak sona bırakıldı). Şu an kurumsal radar prototip etiketli 4 kayıt (`Garanti BBVA`, `Turkcell`, `Hepsiburada`, `Trendyol`) üzerinden çalışır.
6. **Faz A Keşif/Yetki Katmanı (`DEC-12`) & UI Yenilemesi (`v1.5`..`e54a53d`):**
   Bellek içi opt-in Startup Dizini (`backend/directory.py`, `DirectoryProfile` `extra="forbid"`, `ÖRNEK VERİ`, `Seviye C` varsayılan gizli, süresi dolanlar otomatik kalkar, VKN yalnızca açık onayla paylaşılır, kapasite sınırı 429) ve sunucu taraflı yetki katmanı (`backend/entitlements.py`, `403/200` kapısı, `PIST_PILOT_FREE_CORPORATE_ACCESS` bayrağı, K9 sıralama bağımsızlığı) eklendi. Arayüz rol bazlı 2 menü grubuna (*Startup olarak* / *Kurum olarak*) ayrıldı; 16 senaryolu paralel istemci önbelleği (`utils/scenarios.ts`), dinamik ölçekli `CashProjectionChart.tsx`, `?demo=1` sunum kısayolu, kart düzeni (`MoneyMapSection`, `StartupDirectorySection`), `SideSheet`/`PageHeader`/`LegalNote`/`AnimatedNumber` primitifleri, hareket token'ları ve `frontend/src/utils/format.ts` ile tamamlandı.

---

## Önce Okunacak Dosyalar (Maksimum 5)
1. `AGENTS.md` (Evrensel kural ve dosya sınırları)
2. `docs/.workflow-state.md` (Aktif durum özeti)
3. `backend/engine.py` (Deterministik finans motoru ve HMAC imzalama)
4. `backend/schemas.py` (Pydantic v2 sözleşmesi — `DirectoryProfile` dahil)
5. `frontend/src/App.tsx` (Sidebar tabanlı 5 görünümlü çalışma alanı)

---

## Sıradaki Somut Adım
1. `powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1` (motor, API, dizin/yetki, frontend build) ve `python backend/test_ai_service.py` komutlarıyla tüm kapıların yeşil olduğunu doğrula.
2. Yayın öncesi son aşamada Kişi 1'in doğrulanmış kamuya açık kaynak alanlarını içeren `backend/data/corporates.json` dosyasını repoya ekleyip kurumsal radarı güncelle.
