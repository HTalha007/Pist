# HANDOFF.md (Ekip ve IDE Devir Protokolü)

- **Devreden Model / IDE:** Antigravity / Gemini 3.8 Flash
- **Devralan Rol:** Kişi 3 (Core Backend & Frontend) veya Kişi 2 (Backend AI Entegrasyonu)
- **Aktif Aşama / Bilet:** Aşama 4 — Dilim D4 / `tasks/004-frontend-money-map-drawers.md` (Tamamlandı)
- **Branch & Commit Durumu:** `main` | Çalışan 3-Adımlı Para Haritası MVP'si ve testleri
- **Mevcut VERIFY Durumu:** **YEŞİL** (`.\scripts\verify.ps1` motor testleri, API testleri ve frontend derlemesi hatasız geçiyor).

---

## Koddaki Kritik Bağlam ve Mimari Kurallar
1. **Yatırım Gelir İzolasyonu:**
   `backend/engine.py` içinde `monthly_revenue` hesabı yalnızca `direction == "in"` ve `category == "musteri_geliri"` olan satırları toplar. Tek seferlik yatırım (`yatirim_fonlama`) kasa bakiyesinde kalır ama aylık geliri şişirmez.
2. **Demo Ekstre Kalibrasyonu (`backend/data/demo_ekstre.csv`):**
   51 satırlık satır-satır tutarlı demo ekstre (2026-09-01..2026-11-29). Kasa: 464.250 TL, Runway: 4,1 ay, Açık: 2027-03-12 tarihinde 89.199 TL (`USD +%25` senaryosunda ~3,0 ay / 2027-02-12). Yedek `BUILTIN_DEMO_CSV` (23 satır) `backend/main.py` içinde korunur.
3. **Kişi 2 AI Pipeline (`backend/ai_service.py`):**
   Entegre edildi (`ai_service_available: true`). `x-goog-api-key` başlığı, 5 sn timeout, kelime bazlı yatırım izolasyonu, LLM çıktı denetimi, doğrulanmış `backend/data/grants.json` ve `PIST_DISABLE_LLM=1` deterministik fallback koruması aktif.
4. **Hukuki Koruma:**
   Banka köprü kredisi çekmecesinde `requires_kvkk_consent = true` kuralı mevcuttur; frontend'de onay kutusu işaretlenmeden kopyalama/indirme yapılamaz.

---

## Önce Okunacak Dosyalar (Maksimum 5)
1. `AGENTS.md` (Evrensel kural ve dosya sınırları)
2. `docs/.workflow-state.md` (Aktif durum özeti)
3. `backend/engine.py` (Deterministik finans motoru)
4. `backend/schemas.py` (Pydantic v2 sözleşmesi)
5. `frontend/src/App.tsx` (3 adımlı tek ekran mimarisi)

---

## Sıradaki Somut Adım
1. `powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1` komutunu çalıştırarak tüm kapıların yeşil olduğunu doğrula.
2. İhtiyaç halinde Kişi 2'nin `backend/ai_service.py` ve `backend/data/corporates.json` dosyalarını teslim al.
