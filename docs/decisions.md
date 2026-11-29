# Architectural & Product Decision Log (ADR)

> **Kural:** Mimariyi veya teknoloji yığınını etkileyen her yeni karar buraya bir DEC kaydı olarak işlenir; karar kaydı eklenmeden mimari değiştirilemez.

---

### DEC-01: Sıfır-DB ve Sıfır-Auth Bellek İçi Mimari
- **Tarih:** 2026-11-28
- **Karar:** Uygulamada veritabanı (PostgreSQL, SQLite, Mongo vb.) ve kullanıcı kimlik doğrulama (Auth) katmanı kullanılmayacak; tüm analiz bellek içi (in-memory) çalışacaktır.
- **Neden:** Kurucuların banka hesap ekstresi gibi ultra hassas finansal verilerini bir sunucuya kaydetme çekincesini tamamen ortadan kaldırmak ve KVKK yükümlülüğünü sıfıra indirmek.
- **Reddedilen Alternatifler:** Supabase / PostgreSQL veya SQLite veritabanı.
- **Yeniden Değerlendirme Koşulu:** Gelecekte kurucular geçmiş aylar arası karşılaştırma ve ekip içi ortak çalışma talep ederse istemci taraflı şifreli (IndexedDB) depolama düşünülebilir.

---

### DEC-02: Sıfır-AI Deterministik Finans Motoru
- **Tarih:** 2026-11-28
- **Karar:** Nakit akışı, net burn, runway ve nakit açığı tarihi/tutarı hesaplamaları kesinlikle LLM'e yaptırılmayacak; saf Python deterministik matematik motoru (`engine.py`) tarafından hesaplanacaktır.
- **Neden:** Finansal hesaplamalarda halüsinasyon, değişkenlik ve ondalık yuvarlama hataları tolere edilemez.
- **Reddedilen Alternatifler:** LLM Function Calling veya Code Interpreter ile hesaplama.
- **Yeniden Değerlendirme Koşulu:** Asla. Finans matematiği her zaman deterministik kalacaktır.

---

### DEC-03: `yatirim_fonlama` Girişlerinin Tekrarlayan Gelirden İzolasyonu
- **Tarih:** 2026-11-28
- **Karar:** Ekstredeki tek seferlik melek/fon yatırımları (`category == "yatirim_fonlama"`), kasa başlangıç bakiyesine dahil edilecek ancak asla aylık tekrarlayan müşteri geliri (`monthly_revenue`) toplamına katılamaz.
- **Neden:** Yatırım girişlerinin gelir sayılması runway'i 1,8 aydan 10,7 aya fırlatarak sahte bir güven duygusu yaratıyordu.
- **Reddedilen Alternatifler:** Kullanıcıya "bu gelir mi?" diye sormak (kullanıcı deneyimini yavaşlatır).
- **Yeniden Değerlendirme Koşulu:** Kullanıcı elle gelir türlerini yeniden etiketlemek isterse.

---

### DEC-04: 2 Gruplu Aciliyet Sıralı Para Haritası (Trueform 2 Sekmeli Tablo)
- **Tarih:** 2026-11-28
- **Karar:** Eylem planı 3 ayrı kolon (Kes/Fon Bul/Müşteri) yerine, "Destekler ve finansman" (iç kaldıraçlar + hibe/kredi/teşvik) ve "Kurumsal müşteriler" olmak üzere 2 ana grupta toplanacak; runway < 5,5 ay ise `priority_side = "supports"` ile Destekler grubu öncelikli gösterilecektir.
- **UI Revizyonu (Trueform):** İlk prototipteki yan yana 2 kolonlu yerleşim yerine, okunabilirlik ve veri yoğunluğu için öncelikli grubu varsayılan ilk sekmede açan **2 sekmeli kompakt genişletilebilir tablo** (`MoneyMapSection.tsx`) uygulanmıştır.
- **Neden:** Kurumsal satış 4-6 ay sürdüğü için 4 ay ömrü kalan bir girişime önce hızlı destek/köprü kredisi açılmalıdır.
- **Reddedilen Alternatifler:** Eşit öncelikli liste veya rastgele öneri akışı.
- **Yeniden Değerlendirme Koşulu:** Runway 5,5 aydan uzun olduğunda Kurumsal Müşteriler büyüme odağı olarak öncelikli sekme hâline gelir.

---

### DEC-05: Kurumsal Vitrin Gizlilik Kalkanı (Privacy Shield)
- **Tarih:** 2026-11-28
- **Karar:** Kurumsal müşterilere sunulan vitrin profilinde (`corporate_showcase`), girişimin ham runway ayı ve nakit açığı tutarı kesinlikle gizlenecek; yalnızca SGK/vergi düzenliliği ve finansal hijyen rozeti gösterilecektir.
- **Neden:** Bir kurumsal alıcı girişimcinin 2 ay ömrü kaldığını bilirse fiyat kırar veya satışı geciktirerek girişimi riske atar.
- **Reddedilen Alternatifler:** Tam finansal metrikleri her iki tarafa da göstermek.
- **Yeniden Değerlendirme Koşulu:** Asla bozulamaz (kurucu güvenliği esastır).

---

### DEC-06: Banka Köprü Kredisi İçin Zorunlu KVKK Onay Kilidi
- **Tarih:** 2026-11-28
- **Karar:** Destekler çekmecesindeki banka köprü kredisi başvuru paketi, kullanıcı açık rıza onay kutusunu işaretlemeden kopyalanamaz.
- **Neden:** Girişimcinin finansal verilerini üçüncü taraflarla paylaşma niyetini yasal olarak beyan etmesini sağlamak.
- **Reddedilen Alternatifler:** Doğrudan açık buton sunmak.
- **Yeniden Değerlendirme Koşulu:** Hukuki düzenlemeler değişmediği sürece geçerlidir.

---

### DEC-07: Hukuki ve Ortaklık İletişim Sınırı
- **Tarih:** 2026-11-28
- **Karar:** Hiçbir banka veya kamu kurumuyla "resmi ortaklığımız var", "krediniz onaylandı" şeklinde yanıltıcı ifadeler kullanılamaz. İletişim dili *"Girişimci bankacılığı ekipleri için tasarlandı"*, *"Program kriterlerine göre ön uygunluk"* şeklinde yapılandırılacaktır.
- **Neden:** Tüketiciyi yanıltıcı tanıtım ve lisans ihlali risklerini önlemek.
- **Reddedilen Alternatifler:** Agresif ortaklık iddiaları.
- **Yeniden Değerlendirme Koşulu:** Gerçek bir kurumsal ortaklık anlaşması imzalanana kadar katı kuraldır.

---

### DEC-08: Taşıyıcı Belge (Bearer Artifact) Olarak `#showcase` Paylaşımı ve `.pist.json` Yedek Yolu
- **Tarih:** 2026-11-28
- **Karar:** Kurumsal Vitrin paylaşımı Sıfır-DB ilkesini korumak için sunucuya kaydedilmeyecek; tarayıcıda **URL Fragment (`#showcase=...`)** ve indirilebilir **`.pist.json`** dosyası olarak üretilecektir.
- **Neden:** URL `#` bölümü HTTP sunucusuna hiç gönderilmediğinden sıfır sunucu saklaması korunur. Uzun URL'ler bazı e-posta/mesajlaşma istemcilerinde kesilebileceği için `.pist.json` dosyası birinci sınıf yedek paylaşım yolu olarak sunulur.
- **Açık Sınırlar:** `#showcase` linki bir **taşıyıcı belgedir (bearer artifact)**; iptal (revocation) ve erişim logu yoktur. Kalıcı izleme veya otomatik bildirim yapılmaz; bunun yerine **14 günlük geçerlilik süresi (`expires_at`)** ve **"güncel rapor üret"** akışı uygulanır.
- **Reddedilen Alternatifler:** Sunucuda geçici TTL önbelleği veya veritabanı saklaması (Sıfır-DB anayasasıyla çelişir).
- **Yeniden Değerlendirme Koşulu:** Üretim aşamasında kurumsal erişim logu veya link iptali yasal zorunluluk olursa.

---

### DEC-09: Sunucu Tarafı HMAC-SHA256 Kanonik JSON İmzalama ve İki Eksenli Doğrulama
- **Tarih:** 2026-11-28
- **Karar:** Vitrin paketleri anahtarsız SHA-256 yerine sunucuda ortam değişkeninden (`PIST_SHOWCASE_SIGNING_KEY`) okunan gizli anahtarla **HMAC-SHA256** olarak kanonik JSON (sıralı anahtar, NFC Unicode, sabit float) üzerinden imzalanır. Arayüzde **Veri Yeterliliği (Seviye A/B/C — ay bazlı ve geç ödeme düşürmeli)** ile **Kaynak Doğrulama Seviyesi (Seviye 1: Kurucu Beyanı CSV)** iki ayrı eksen olarak gösterilir.
- **Neden:** Anahtarsız hash kurcalamayı engellemez. İki ayrı eksen, kurucunun CSV beyanının resmi belge veya Açık Bankacılık doğrulaması yerine geçmediğini şeffafça ortaya koyar.
- **Reddedilen Alternatifler:** İstemci taraflı hash veya tek eksenli "doğrulandı" rozeti.
- **Yeniden Değerlendirme Koşulu:** Çoklu doğrulayıcı gerekirse asimetrik Ed25519 anahtar çiftine geçilebilir.

---

### DEC-10: Tarafsız Karar Desteği, Hukuk İncelemesi ve Gerçek Kurum Prototip Etiketleri
- **Tarih:** 2026-11-28
- **Karar:** Para Haritası tek bir finansman ürününe yönlendirmek yerine iç operasyonel kaldıraçlar, hibeler, teşvikler ve kısa vadeli finansmanı maliyet/şart takaslarıyla birlikte sunar. KVKK Aydınlatma Metni (3. kişi/bordro minimizasyonu dahil) ve BDDK/SPK çekinceleri canlı kullanım öncesi hukuk danışmanı incelemesine tabidir. Yarışma prototipinde gerçek kurum adları (`Garanti BBVA`, `Turkcell`, `Hepsiburada`, `Trendyol`) korunur ancak her kartta kaynak şeffaflığı ve *"Prototip: gerçek bir satın alma niyeti göstermez"* uyarısı yer alır.
- **Neden:** Finansal aracılık/tavsiye algısını ve yanıltıcı vaat riskini önlemek.
- **Reddedilen Alternatifler:** Garanti ifadeleri veya tek ürün odaklı yönlendirme.
- **Yeniden Değerlendirme Koşulu:** Canlı ticari yayına geçildiğinde hukuk danışmanı onayıyla nihai metinler güncellenir.

---

### DEC-11: AI Pipeline Çıktı Denetimi, 5 sn Timeout ve Doğrulanmış Destek Verisi
- **Tarih:** 2026-11-28
- **Karar:** `backend/ai_service.py` yalnızca sınıflandırma ve metin taslağı üretir; finansal matematik asla LLM'e bırakılmaz. Gemini API anahtarı URL yerine `x-goog-api-key` başlığında gönderilir, tüm LLM çağrıları 5 sn zaman aşımı ile sınırlanır ve `PIST_DISABLE_LLM=1` / anahtarsız / hata durumlarında deterministik şablona düşer (sıfır exception). LLM çıktılarında motor dışı rakam veya doğrulanamayan iddia (`anlaşma`, `pilot imzaladı`, `garanti`, `partner`) tespit edilirse metin reddedilip şablona dönülür; destek `fit_reason` alanı her zaman deterministik üretilir. `backend/data/grants.json` yalnızca doğrulanmış güncel program parametrelerini (KOSGEB İş Geliştirme 2.250.000 TL / %80 faizsiz `geri_odemeli_destek`, TÜBİTAK 1507, Ticaret Bakanlığı Bilişim Sektörü Hizmet İhracatı, Teknopark 4691) ve `source_url` bağlantılarını taşır (kaynaksız tutarlar `0`).
- **Neden:** Halüsinasyon, sahte başarı/ortaklık iddiası, gecikme kaynaklı demo çökmesi ve eski/yanlış destek limitlerinin sunulmasını engellemek.
- **Reddedilen Alternatifler:** Denetimsiz LLM çıktısı kullanmak veya kaynaksız hibe tutarları tahmin etmek.
- **Yeniden Değerlendirme Koşulu:** Resmi destek çağrıları güncellendikçe `grants.json` `last_checked` ve `source_url` alanlarıyla yenilenir.

---

### DEC-12: Sıfır-Ham-Veri İlkesi, Opt-in Vitrin Dizini Gizliliği, Güven Dili ve Sıralama Bağımsızlığı (Faz A)
- **Tarih:** 2026-11-29
- **Karar:**
  1. **Sıfır-Ham-Veri (K1 — Faz A DB'siz):** `DEC-01` ham finansal veriler için aynen korunur: ham banka CSV'si, işlem satırları, `runway_months`, `cash_gap_amount`, net burn, kasa bakiyesi ve kur kırılganlığı **asla** kalıcı şemalara, dizin yanıtlarına veya loglara girmez. Faz A'da veritabanı kurulmaz; opt-in Startup Dizini yalnızca RAM içi (`backend/directory.py`) çalışır. Kalıcı DB, gerçek magic-link hesaplar (K3), ilan panosu (K6) ve ödeme entegrasyonu **Faz B** kapsamındadır.
  2. **Vitrin Dizini Gizlilik Kuralları (K2 & K5):** Dizin yanıtları yalnızca türetilmiş, hassas olmayan `DirectoryProfile` alanlarını (`extra="forbid"`) taşır. Varsayılan dizinde **`Seviye C` gizlidir** (yalnızca kurucu açık opt-in / açık filtreyle), süresi dolan (`expires_at < now`) kayıtlar otomatik gizlenir ve **seviye geçmişi asla tutulmaz/dönmez**. Örnek kayıtlar açıkça `ÖRNEK VERİ` ile etiketlenir ve VKN taşımaz. VKN içeren bir kurucu vitrini herkese açık dizine yalnızca açık `share_vkn_in_directory` onayıyla girer (imzalı paketten VKN silinemediği için onaysız yayın `400` ile reddedilir). Aynı imzalı vitrinin tekrar yayını profil kimliğini korur; bellek içi canlı profil sayısı `MAX_LIVE_PROFILES` (200) ile sınırlıdır ve dolunca yeni yayın `429` döner.
  3. **Uyarlanmış Yetki Modeli (K4):** Sunucu taraflı `backend/entitlements.py` yetki kontrolü yalnızca yeni keşif aksiyonlarında uygulanır (`POST /api/directory/publish` ve `POST /api/directory/{id}/contact-request`); mevcut çalışan teşhis, Para Haritası ve KVKK kilitli destek başvuru paketi (`SupportActionDrawer`) kurucular için **ücretsiz kalır**. Soğuk başlangıç için `PIST_PILOT_FREE_CORPORATE_ACCESS` yapılandırma bayrağı desteklenir; fiyatlar koda gömülmez. **Faz A sınırı:** plan, istemcinin `X-Pist-Plan` başlığıyla seçilen bir üyelik önizlemesidir; kimlik doğrulama olmadığı için bu kapı bir güvenlik sınırı değil, iş modeli gösterimidir (hesap ve abonelik doğrulaması Faz B).
  4. **Güven Dili (K8):** Tüm doğrulama yüzeylerinde `HMAC-SHA256` imzasının belgenin üretim sonrası **bütünlüğünü** ve 14 günlük tazeliğini doğruladığı, ancak yüklenen CSV'nin kaynağının doğruluğunu kanıtlamadığı (`Seviye 1: Kurucu Beyanı (CSV)` vs Faz B `Seviye 2+`) açıkça yazılır.
  5. **Sıralama Bağımsızlığı (K9):** `MoneyMap` içindeki destek ve finansman öncelik sıralaması abonelik planından ve ticari ilişkiden %100 bağımsızdır; komisyon veya sponsorlu sıralama ayrı karar kaydı ve açık etiket olmadan eklenemez.
- **Neden:** Keşif ve gelir modeli akışını mevcut Sıfır-DB finans güvenliğini ve çalışan hackathon demosunu kırmadan kanıtlamak; kurumsal alıcının "bu imza neyi garanti ediyor?" ve "sıralama tarafsız mı?" sorularına şeffaf yanıt vermek.
- **Reddedilen Alternatifler:** Çalışan destek başvuru paketini paywall'a kilitlemek (mevcut akışı/testleri bozar ve nakdi biten kurucuyu engeller); yarışma aşamasında tam DB + magic-link auth + ilan CRUD'u açmak (yüksek regresyon/kapsam riski).
- **Yeniden Değerlendirme Koşulu:** Yarışma sonrası Faz B'ye geçildiğinde kalıcı depolama teknolojisi, magic-link kimlik doğrulama ve Seviye 2 Açık Bankacılık entegrasyonu ayrı DEC kaydıyla onaylanır.
