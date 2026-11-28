# Requirements Specification: Pist (Para Haritası)

## 1. Ürün Vizyonu ve Problem Tanımı
Erken aşama kurucular muhasebe yazılımlarındaki karmaşık tablolardan nakit açığı tarihini ve tutarını çıkaramazlar. Pist, sıfır kayıt ve sıfır form süreciyle, tek bir CSV dosyasından dakikalar içinde net teşhis koyar ve açığı kapatacak aksiyonları runway aciliyetine göre sıralar.

## 2. Hedef Kullanıcı (Persona)
- **Adı:** Burak — B2B AI SaaS Kurucusu (Pre-seed, 4 kişilik ekip).
- **Sıkıntı:** Kasada 550.000 TL var gibi görünüyor ancak aylık net yakma hızı (burn rate) 136.000 TL ve bulut faturaları USD bazında artıyor. Ne zaman batacağını ve hangi kaynağa önce başvurması gerektiğini kestiremiyor.
- **Hedef:** Finansal verilerini hiçbir sunucuya kaydettirmeden net runway'ini görmek, audit trail ile emin olmak ve açığı kapatacak hibe ile kurumsal müşteri aksiyonlarını hemen başlatmak.

## 3. Fonksiyonel Gereksinimler (Functional Requirements)
- **FR-01 (Yüksek):** CSV Ekstre İçe Aktarımı ve Ayrıştırma. Kullanıcı Türkiye banka standartlarındaki CSV ekstresini yükleyebilmeli veya tek tıkla "Örnek Ekstre" çalıştırabilmelidir.
- **FR-02 (Yüksek):** Deterministik Finansal Metrikler. Kasa bakiyesinden aylık müşteri geliri, aylık gider ve net burn hesaplanarak runway (ay) ve kesin nakit açığı tarihi/tutarı çıkarılmalıdır.
- **FR-03 (Yüksek):** Yatırım/Sermaye Girişi İzolasyonu. Tek seferlik yatırım veya sermaye girişleri (`category == "yatirim_fonlama"`), tekrarlayan aylık müşteri gelirine asla dahil edilmemelidir.
- **FR-04 (Yüksek):** Canlı Stres Testi (Kur Şoku Şalteri). `normal`, `inflation` (+%15 gider, %20 tahsilat gecikmesi) ve `usd_plus_25` (+%25 USD/bulut gideri) senaryoları simüle edilebilmelidir.
- **FR-05 (Yüksek):** 180 Günlük Dinamik Nakit Projeksiyonu. Günlük nakit simülasyonu (1. gün maaş, 12. gün bulut, 15. gün %60 tahsilat, 26. gün SGK/vergi) grafiğe dökülmeli ve 0 TL eşik çizgisi gösterilmelidir.
- **FR-06 (Yüksek):** 2 Kolonlu Para Haritası Sıralama Motoru. `runway < 5.5` ay ise sol kolon (Destekler) önceliklendirilmeli; gerekçe bandında kurumsal satışın 4-6 ay sürdüğü açıklanmalıdır.
- **FR-07 (Yüksek):** Aksiyon Çekmeceleri. Destek başvuru paketi çekmecesinde KVKK zorunlu onay kutusu yer almalı; Kurumsal satış mesajı çekmecesinde açık veri sinyalleri ve düzenlenebilir e-posta taslağı sunulmalıdır.
- **FR-08 (Orta):** Arka Kapı Silahları (Kurumsal Vitrin & Yatırımcı Özeti). Kurumsal vitrinde kesin runway ve açık gizlenerek finansal hijyen rozeti sunulmalı; Yatırımcı Özetinde ise tam metrikler ve 3 VC çetin sorusu yer almalıdır.

## 4. Fonksiyonel Olmayan Gereksinimler (Non-Functional Requirements)
- **NFR-01 (Güvenlik & Gizlilik):** Sıfır Veritabanı, Sıfır Auth. Tüm analiz bellek içi (in-memory) yapılmalı, oturum kapanınca veri uçmalıdır.
- **NFR-02 (Performans):** Ekstre yükleme ve analiz yanıt süresi < 500 ms olmalıdır.
- **NFR-03 (Doğruluk):** Finansal hesaplamalar deterministik olmalı, ondalık yuvarlamalar 2 basamak (`round(x, 2)`) hassasiyetle korunmalıdır.
- **NFR-04 (Tasarım Standartları):** Koyu tema fintech estetiği, tabular-nums rakamlar, WCAG uyumlu kontrast renkler.

## 5. Başarı Ölçütleri (Success Metrics)
- Örnek ekstrenin yüklenip teşhisin görülmesi: < 3 saniye.
- Rakamlara tıklandığında Hesaplama İzi (Audit Trail) çekmecesinin açılması: %100 çalışır.
- Banka köprü kredisi onay kutusu işaretlenmeden kopyalama/indirme yapılamaması: %100 engel.

---

## 6. Bilinen Sınırlamalar (Prototip Kapsamı Dışı)
Aşağıdaki konular yarışma prototipi kapsamında bilinçli olarak dışarıda bırakılmıştır ve kullanıcıya açıkça beyan edilir:
1. **Banka CSV Biçimi Çeşitliliği:** Türkiye'deki farklı bankaların dışa aktardığı farklı sütun adları, ayraçlar (`;`, `,`) ve karakter kodlamaları (Windows-1254 / UTF-8) için kapsamlı banka bazlı dönüştürücü matrisi prototip kapsamı dışındadır.
2. **Çoklu Hesap, Kredi Kartı ve POS Blokajı:** Mevcut motor tek bir banka hesabı ekstresini analiz eder; birden fazla banka hesabının, şirket kredi kartlarının ve POS blokajlarının konsolidasyonu kapsam dışıdır.
3. **Sürekli İzleme ve Otomatik Bildirim:** Sıfır-DB mimarisi gereği geçmiş dönem karşılaştırması veya SGK gecikmesi başladığında kurumsala otomatik uyarı gönderilmesi yoktur; yerine 14 günlük geçerlilik süresi ve *"güncel rapor üret"* akışı kullanılır.
4. **Hukuk İncelemesi:** KVKK Aydınlatma Metni taslağı ve BDDK/SPK finansal aracılık sınırına ilişkin çekinceler canlı kullanım öncesinde hukuk danışmanı incelemesine tabidir.
