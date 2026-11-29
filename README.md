# Pist (Para Haritası) 🚀

> **"Hangi kaynağa önce gideceğiniz, paranızın ne zaman bittiğine bağlıdır."**  
> Fountain Hackathon 2026 (Growth Teması) — Demo Hazır Sürüm (Faz A + UI Denetimi).

Pist, erken aşama teknoloji ve AI girişimlerinin ne kadar paraya ne zamana kadar ihtiyacı olduğunu banka hesap ekstresinden saniyeler içinde deterministik olarak hesaplar; ardından o açığı kapatacak doğrulanmış hibe/destekleri, iç operasyonel kaldıraçları ve açık veri sinyalli kurumsal müşterileri startup'ın kalan runway süresine göre sıralayıp aksiyona hazır hâle getirir.

---

## 🌟 Öne Çıkan Özellikler (Trueform Rol Bazlı Sidebar Çalışma Alanı)

1. **Kokpit — Teşhis ve Kasa Röntgeni (`Startup olarak`):**
   - Banka ekstresi CSV sürükle-bırak, başlangıç ekranından tek tıkla *"Örnek veriyi yükle"* (`backend/data/demo_ekstre.csv`, 51 satır) veya canlı sunum için doğrudan `?demo=1` URL kısayolu (`http://localhost:5173/?demo=1`).
   - Kesin kasa bakiyesi, aylık net yakma hızı (net burn), runway (ay) ve nakit açığı tarihi/tutarı (örnek ekstrede: *464.250 TL kasa, 114.298 TL/ay net burn, 4,1 ay ömür, 12 Mart 2027'de 89.199 TL açık*).
   - Her kritik rakamda tıklanabilir **Hesaplama İzi (Audit Trail)** çekmecesi, kategori düzenleme ve veri kalitesi uyarıları.
   - **Çoklu Stres Testi (5 Senaryo & Anında Geçiş Önbelleği):** `Normal`, `Enflasyonist` (+%15 gider, %20 tahsilat gecikmesi), `USD +%25` (örnekte runway'i ~3,0 aya / `12 Şubat 2027`'ye çeker), `Ana müşteri kaybı` (`lose_top_customer`) ve `Tahsilat +30 gün` (`collection_delay_30d`) kombinasyonlarının tamamı analiz sonrası paralel önbelleğe alınır; dinamik ölçekli 180 günlük nakit grafiği (`CashProjectionChart.tsx`, 0 TL eşik çizgisi) çip değişiminde beklemeden güncellenir.

2. **Para Haritası — Aciliyete Göre Sıralı Karar Ekranı (2 Sekmeli Kart Düzeni):**
   - **Özet Karar Kartı & Tek Birincil Aksiyon:** Üstte tek ana mesaj, 3 özet metrik (kalan nakit ömrü, ilk açık tarihi/tutarı, acil öncelik) ve en uygun ilk adım için belirgin aksiyon butonu; analiz yapılmadan açıldığında kullanıcı dostu yönlendirme kartı sunar.
   - **Sıralama Bağımsızlığı (K9):** Destek ve finansman öncelik sırası abonelik planından ve ticari ilişkiden %100 bağımsızdır (`runway < 5,5` ay iken Destekler sekmesi önde açılır).
   - **Destekler ve Finansman Sekmesi (7 Seçenek):** Filtrelenebilir kart düzeninde (`Tümü`, `Hızlı çözümler`, `Hibe ve destekler`, `Kredi`) iç operasyonel kaldıraçlar (`supp_internal_levers`) + `backend/data/grants.json` içindeki 6 doğrulanmış program (Banka Köprü Kredisi, KOSGEB İş Geliştirme — 2.250.000 TL geri ödemeli destek, TÜBİTAK 1507, Teknopark 4691 Vergi/SGK Teşviki, Ticaret Bakanlığı Bilişim Sektörü Hizmet İhracatı, KGF Teknoloji Finansmanı) — resmi `source_url` bağlantıları (kosgeb.gov.tr, tubitak.gov.tr, mevzuat.gov.tr, ticaret.gov.tr, kgf.com.tr; belirli bir banka adı verilmemesi için Banka Köprü Kredisi'nde bilinçli olarak bağlantı yoktur), maliyet/şart takasları ve ön uygunluk rozetleriyle.
   - **Kurumsal Müşteriler Sekmesi (Radar):** Açık veri sinyallerine dayalı kurumsal eşleşmeler (`Garanti BBVA`, `Turkcell`, `Hepsiburada`, `Trendyol` — yarışma prototip etiketli 4 kayıt; Kişi 1'in genişletilmiş `backend/data/corporates.json` veri seti bilinçli olarak son entegrasyon aşamasına bırakılmıştır).

3. **Startup Dizini — Sıfır-Ham-Veri Opt-in Keşif Katmanı (`Kurum olarak`):**
   - Üyeliksiz ve ücretsiz gezilebilir, bellek içi (`backend/directory.py`) kart düzeninde startup keşif dizini ve `SideSheet` yan panelleri (yayınlama & iletişim talebi); başlangıçta gerçek HMAC imzalı kurgusal `ÖRNEK VERİ` profilleriyle gelir.
   - **Gizlilik Kalkanı (`DEC-12`):** Ham CSV, `runway_months`, `cash_gap_amount`, net burn ve kasa bakiyesi asla dizine girmez (`extra="forbid"`). `Seviye C` varsayılan gizlidir, süresi dolmuş profiller otomatik kalkar, seviye geçmişi tutulmaz ve VKN yalnızca kurucunun açık onayıyla paylaşılır.
   - **Sunucu Taraflı Yetki Katmanı (`backend/entitlements.py`):** Dizin yayını (`POST /api/directory/publish`) ve kurumsal iletişim/pilot talebi (`POST /api/directory/{profile_id}/contact-request`) sunucu tarafında `403/200` yetki kapısıyla korunur; temel teşhis, Para Haritası ve KVKK kilitli destek başvuru paketleri kurucular için ücretsiz kalır. **Faz A sınırı:** plan, istemcinin `X-Pist-Plan` başlığıyla seçilen bir üyelik önizlemesidir; kimlik doğrulama olmadığı için bu kapı bir güvenlik sınırı değil, iş modeli gösterimidir (hesap ve abonelik doğrulaması Faz B).

4. **Aksiyona Geç Çekmeceleri:**
   - **Destek / Başvuru Paketi Çekmecesi:** Canlı finansal özetle doldurulan başvuru paketi; Banka Köprü Kredisi için KVKK açık rıza onay kutusu işaretlenmeden kopyalanamaz (paket yüklenirken de kopyalama kilitlidir).
   - **Kurumsal Satış Çekmecesi:** Açık veri sinyalli, düzenlenebilir e-posta taslağı ve kurucunun ham runway/açık bilgisini gizleyen **Kurumsal Vitrin** paketi (`#showcase` taşıyıcı linki + `.pist.json` indirme).

5. **Kurumsal Değerlendirme (HMAC Doğrulayıcı & Güven Sınırı):**
   - Paylaşılan `#showcase` bağlantısını veya `.pist.json` dosyasını `POST /api/showcase/verify` üzerinden doğrular; iki eksenli değerlendirme (**Veri Yeterliliği: Seviye A/B/C** ve **Kaynak Doğrulama: Seviye 1 Kurucu Beyanı CSV**), 14 günlük geçerlilik kontrolü ve imzanın kapsamını açıkça ayıran **Güven Sınırı (K8)** kutusunu sunar.

6. **Yatırımcı Özeti & Kurumsal Görünüm:**
   - Tam finansal metrikler, net burn, kur kırılganlığı ve 3 VC çetin sorusu & kurucu cevap taslakları (yazdırılabilir / PDF çıktıya hazır) ile sekmeli Kurumsal Vitrin önizlemesi.

---

## 🔒 Güvenlik, Doğrulama ve Mimari İlkeler
- **Sıfır Veritabanı, Sıfır Auth:** Tüm analiz bellek içi (RAM) gerçekleşir. Ham CSV/bordro içeriği diske, veritabanına veya sunucu hata loglarına yazılmaz (`safe_exception_handler`).
- **Sıfır-AI Finans Matematiği:** Finansal hesaplamalar saf Python deterministik motoru (`backend/engine.py`) ile yapılır. `backend/ai_service.py` yalnızca sınıflandırma ve metin taslağı üretir; 5 sn zaman aşımı, çıktı denetimi ve `PIST_DISABLE_LLM=1` deterministik fallback korumasıyla çalışır.
- **HMAC-SHA256 İmzalı Kurumsal Vitrin:** Paylaşılan vitrin paketleri sunucuda kanonik JSON üzerinden `HMAC-SHA256` ile imzalanır (`PIST_SHOWCASE_SIGNING_KEY`, `PIST_ENV=production` iken fail-fast zorunludur) ve 14 günlük geçerlilik taşır.
- **Karar Desteği Sınırı:** Pist bir karar destek ve hazırlık prototipidir; BDDK/SPK kapsamında finansal aracılık, kredi tavsiyesi veya likidite/iflas etmeme garantisi sunmaz. KVKK aydınlatma metni taslağı canlı kullanım öncesi hukuk incelemesine tabidir.

---

## 🛠️ Kurulum ve Çalıştırma (Windows PowerShell)

### 1. Gereksinimler
- Python 3.11+ veya 3.13
- Node.js 18+ ve npm

### 2. Ortam Değişkenleri (Opsiyonel)
`.env.example` dosyasını referans alarak isteğe bağlı ortam değişkenlerini `.env` içine ekleyebilirsiniz:
- **AI Pipeline (opsiyonel — anahtar yoksa deterministik fallback otomatik çalışır):** `GEMINI_API_KEY`, `GEMINI_MODEL` (varsayılan `gemini-2.0-flash`), `OPENAI_API_KEY`, `OPENAI_MODEL` (varsayılan `gpt-4o-mini`), `PIST_DISABLE_LLM=1`
- **Kurumsal Vitrin İmzalama:** `PIST_ENV` (`development` | `production`), `PIST_SHOWCASE_SIGNING_KEY` (`production` ortamında zorunlu)
- **Pilot Kurumsal Erişim Bayrağı:** `PIST_PILOT_FREE_CORPORATE_ACCESS` (`0` | `1` — `1` iken ücretsiz kurumsal iletişim talebi açılır)
- **Doğrulama Betiği Python Yolu (opsiyonel):** `PIST_PYTHON` (`scripts/verify.ps1` için özel Python yorumlayıcı yolu)

### 3. Backend Başlatma
```powershell
# Python bağımlılıklarını kur (gerekirse)
pip install -r backend/requirements.txt

# FastAPI sunucusunu başlat (Port: 8000)
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

### 4. Frontend Başlatma
```powershell
# Frontend bağımlılıklarını kur
npm --prefix frontend install

# Geliştirme sunucusunu başlat (Port: 5173)
npm --prefix frontend run dev
```

Tarayıcınızda açın: `http://localhost:5173` *(doğrudan örnek ekstre yüklü başlamak için `http://localhost:5173/?demo=1`)*

> Frontend, `/api` isteklerini Vite proxy'si ile `127.0.0.1:8000`'e iletir. Backend yalnızca localhost'ta dinlediği halde, aynı ağdaki başka bir cihazdan (telefon, jüri bilgisayarı) Vite'ın yazdırdığı `Network` adresi (`http://<ip>:5173`) ile açıldığında da uygulama çalışır. Üretim derlemesini önizlemek için `npm --prefix frontend run preview` (port 4173, aynı proxy).

---

## ✅ Tek Satırlık Doğrulama Kapısı (VERIFY)

Tüm çekirdek katmanları (deterministik motor, asenkron API endpoint'leri, Faz A dizin/gizlilik/yetki testleri 13/13 ve frontend derlemesi) tek seferde doğrulamak için:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1
```

Kişi 2 AI Pipeline doğrulama paketini ayrıca çalıştırmak için:

```powershell
# Kişi 2 AI Pipeline (LLM güvenlik duvarları, 5 sn timeout, deterministik fallback)
python backend/test_ai_service.py
```

> Ek örnek veri: Kendi dosyanızla test etmek için `samples/ornek_startup_seviye_a.csv` kullanılabilir.
