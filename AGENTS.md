# AGENTS.md (Pist / Para Haritası — Evrensel Ajan Anayasası)

Bu dosya, bu projede görev alan tüm IDE ajanlarının (Antigravity, Cursor, Claude Code) her oturumda ilk okuyacağı ve asla çiğneyemeyeceği tek gerçek kural kaynağıdır.

---

## 1. Proje Özeti & Ortam
- **Proje:** **Pist (Para Haritası)** — Erken aşama startup'ın banka ekstresinden nakit açığı tarihini deterministik hesaplayıp, açığı kapatacak destek ve kurumsal müşteri aksiyonlarını runway aciliyetine göre sıralayan karar platformu.
- **Yığın:** Python 3.11+ / 3.13 + FastAPI + Pydantic v2 + React 18 + TypeScript + Vite + Tailwind CSS + Recharts.
- **Ortam:** Windows 11 + PowerShell.
- **Tek Satırlık Doğrulama Kapısı (VERIFY):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1
  ```

---

## 2. Ekip Rolleri ve Dosya Sahipliği Sınırları
Proje 3 kişilik paralel ekiple yürütülmektedir; izin almadan başkasının alanına DOKUNMA:
- **Kişi 1 (Ürün / Açık Veri Lideri):** `docs/` altındaki pazar araştırmaları ve `backend/data/corporates.json` (token verimliliği nedeniyle bilinçli olarak son aşamaya bırakıldı).
- **Kişi 2 (Backend AI Servisi Lideri):** `backend/ai_service.py`, `backend/test_ai_service.py` ve `backend/data/{demo_ekstre.csv,grants.json,fallback_demo_response.json}` (repoya entegre edildi; izin almadan değiştirme).
- **Kişi 3 (Core Backend, Deterministik Motor & Frontend Lideri - BİZ):** `backend/schemas.py`, `backend/engine.py`, `backend/main.py`, `backend/entitlements.py`, `backend/directory.py`, `backend/test_directory_entitlements.py` ve `frontend/*`.

---

## 3. Global Kırmızı Çizgiler (Tüm Viteslerde Değişmez)
1. **Sıfır Veritabanı, Sıfır Auth:** Tüm analiz tarayıcı ve bellek içi (in-memory) gerçekleşir. Kullanıcı ekstresi diske veya DB'ye yazılamaz.
2. **Sıfır-AI Finans Matematiği:** Nakit akışı, net burn, runway ve nakit açığı hesabı saf Python ile deterministik yapılır; LLM'e matematik yaptırılmaz.
3. **Yatırım İzolasyonu:** `category == "yatirim_fonlama"` transferleri asla müşteri geliri sayılmaz.
4. **Hukuki Sınır & KVKK:** Banka köprü kredisi KVKK açık rıza onay kutusu işaretlenmeden kopyalanamaz. Hiçbir bankayla "resmi ortaklık" iddiası yapılamaz.
5. **Yıkıcı İşlem ve Güvenlik:** İzin almadan paket ekleme, dosya silme, test gevşetme ve koda secret/API anahtarı gömme yasaktır.

---

## 4. 3 Vitesli Çalışma Modeli
- **Vites 1 (Otopilot - UI/CSS/Doküman):** Plan veya test onayı beklemeden doğrudan uygula, `verify.ps1` yeşil yap, diff sun.
- **Vites 2 (Standart - İş Mantığı & API):** Kısa özet plan yaz, test yaz (RED kanıtı göster), kodu tamamla, `verify.ps1` yeşil yap.
- **Vites 3 (Tam Kontrol - Kritik Finans & Hukuk):** Motor matematiği veya KVKK onay mantığı değişecekse önce plan onayı al -> yalnızca test yaz -> kodu yaz -> bağımsız diff sun.

---

## 5. Görev Kapanışı Rapor Şablonu
Her görev tamamlandığında:
1. Değişen dosyalar listesi
2. `verify.ps1` sonucu (Yeşil / Hata)
3. Kapsam dışı herhangi bir alana dokunulup dokunulmadığı
4. Varsa sıradaki adım
özetlenmelidir.
