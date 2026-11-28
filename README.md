# Pist (Para Haritası) 🚀

> **"Hangi kaynağa önce gideceğiniz, paranızın ne zaman bittiğine bağlıdır."**  
> Fountain Hackathon 2026 (Growth Teması) MVP Teslimi.

Pist, erken aşama teknoloji ve AI girişimlerinin ne kadar paraya ne zamana kadar ihtiyacı olduğunu banka hesap ekstresinden saniyeler içinde deterministik olarak hesaplar; ardından o açığı kapatacak hibe/destekleri ve kurumsal müşterileri startup'ın kalan runway süresine göre sıralayıp aksiyona hazır hâle getirir.

---

## 🌟 Öne Çıkan Özellikler

1. **Adım 1 — Teşhis (Kasa Röntgeni):**
   - Banka ekstresi CSV sürükle-bırak veya tek tıkla *"Örnek Ekstreyle Dene"*.
   - Kesin runway (ay), nakit açığı tarihi ve tutarı (Örn: *4,1 ay ömür, 1 Nisan'da 90.317 TL açık*).
   - Her kritik rakamda tıklanabilir **Hesaplama İzi (Audit Trail)** çekmecesi.
   - **Kur Şoku Şalteri:** `Normal`, `Enflasyonist` (+%15 gider, %20 gecikme) ve `USD +%25` senaryolarıyla anında kayan 180 günlük dinamik nakit grafiği (0 TL kırmızı eşik çizgisi).

2. **Adım 2 — Para Haritası (2 Kolon, Runway'e Göre Sıralı):**
   - **Deterministik Gerekçe Bandı:** *~4,1 ayın var. Kurumsal satış 4–6 ay sürer, tek başına açığa yetişmez. Önce köprü kredisi ve desteklere başvur; kurumsal satışı paralel başlat.*
   - **Sol Kolon — Destekler:** Banka Köprü Kredisi (~2 hafta), KOSGEB (~2-3 ay), TÜBİTAK BİGG (~3-4 ay) ön uygunluk ve süre etiketleriyle.
   - **Sağ Kolon — Müşteriler (Radar):** Açık veri sinyallerine (iş ilanı, faaliyet raporu, KAP) dayalı kurumsal eşleşmeler (Garanti BBVA, Turkcell, Hepsiburada, Trendyol).

3. **Adım 3 — Aksiyona Geç (Akıllı Çekmeceler):**
   - **Banka Köprü Kredisi:** KVKK açık rıza onay kutusu işaretlenmeden kopyalanamayan güvenli başvuru paketi.
   - **Kurumsal Satış:** Açık veri sinyalli düzenlenebilir e-posta taslağı ve güvenli **Kurumsal Vitrin** (runway ve açık tutarı gizli, finansal hijyen rozetli).

4. **Arka Kapı Silahı — Yatırımcı Özeti (Investor Profile):**
   - Tam finansal metrikler, net burn, kur kırılganlığı ve 3 VC çetin sorusu & kurucu cevap taslakları (tek tıkla PDF çıktı).

---

## 🔒 Güvenlik, Doğrulama ve Mimari İlkeler
- **Sıfır Veritabanı, Sıfır Auth:** Tüm analiz bellek içi (RAM) gerçekleşir. Ham CSV içeriği diske, veritabanına veya sunucu loglarına yazılmaz.
- **Sıfır-AI Finans Matematiği:** Finansal hesaplamalar saf Python deterministik motoru ile yapılır; LLM halüsinasyonuna izin verilmez.
- **HMAC-SHA256 İmzalı Kurumsal Vitrin:** Paylaşılan vitrin paketleri sunucuda kanonik JSON üzerinden `HMAC-SHA256` ile imzalanır (`PIST_SHOWCASE_SIGNING_KEY`) ve 14 günlük geçerlilik taşır. Sunucuda kayıt tutulmaz (`#showcase` taşıyıcı linki + `.pist.json` yedek dosyası).
- **Karar Desteği Sınırı:** Pist bir karar destek ve hazırlık prototipidir; BDDK/SPK kapsamında finansal aracılık, kredi tavsiyesi veya likidite/iflas etmeme garantisi sunmaz. KVKK aydınlatma metni taslağı canlı kullanım öncesi hukuk incelemesine tabidir.

---

## 🛠️ Kurulum ve Çalıştırma (Windows PowerShell)

### 1. Gereksinimler
- Python 3.11+ veya 3.13
- Node.js 18+ ve npm

### 2. Backend Başlatma
```powershell
# Python bağımlılıklarını kur (gerekirse)
pip install -r backend/requirements.txt

# FastAPI sunucusunu başlat (Port: 8000)
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Başlatma
```powershell
# Frontend bağımlılıklarını kur
npm --prefix frontend install

# Geliştirme sunucusunu başlat (Port: 5173)
npm --prefix frontend run dev
```

Tarayıcınızda açın: `http://localhost:5173`

---

## ✅ Tek Satırlık Doğrulama Kapısı (VERIFY)

`dev-workflow` anayasasına uygun olarak tüm katmanları tek seferde doğrulamak için:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1
```

Bu komut motor testlerini, asenkron API endpoint testlerini ve Vite TypeScript üretim derlemesini uçtan uca doğrular.
