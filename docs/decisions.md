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

### DEC-04: 2 Kolonlu Aciliyet Sıralı Para Haritası
- **Tarih:** 2026-11-28
- **Karar:** Eylem planı 3 ayrı kolon (Kes/Fon Bul/Müşteri) yerine, "Destekler" ve "Kurumsal Müşteriler" olmak üzere 2 ana kolonda toplanacak; runway < 5,5 ay ise Destekler sol kolonda öncelikli gösterilecektir.
- **Neden:** Kurumsal satış 4-6 ay sürdüğü için 4 ay ömrü kalan bir girişime önce hızlı destek/köprü kredisi açılmalıdır.
- **Reddedilen Alternatifler:** Eşit öncelikli liste veya rastgele öneri akışı.
- **Yeniden Değerlendirme Koşulu:** Runway 6 aydan uzun olduğunda Kurumsal Müşteriler sol kolonda büyüme odağı olarak öne geçer.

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
- **Karar:** Destekler çekmecesindeki banka köprü kredisi başvuru paketi, kullanıcı açık rıza onay kutusunu işaretlemeden kopyalanamaz veya indirilemez.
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
