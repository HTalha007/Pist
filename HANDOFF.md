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
2. **Demo Ekstre Kalibrasyonu:**
   `BUILTIN_DEMO_CSV` 23 satırlık gerçekçi bir Türk teknoloji girişimini temsil eder. Kasa: 553.500 TL, Net Burn: 136.538 TL, Runway: 4,1 ay, Açık: 2026-04-01 tarihinde 90.317 TL.
3. **Kişi 2 Entegrasyon Köprüsü:**
   `backend/main.py` içinde `ai_service.py` için `try/except ImportError` korumalı mock fallback bulunur. Kişi 2 kendi modülünü eklediğinde sistem sıfır eforla canlı Gemini API'ye bağlanır.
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
