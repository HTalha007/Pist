# Requirements Specification: Pist (Para Haritası)

## 1. Ürün Vizyonu ve Problem Tanımı
Erken aşama kurucular muhasebe yazılımlarındaki karmaşık tablolardan nakit açığı tarihini ve tutarını çıkaramazlar. Pist, sıfır kayıt ve sıfır form süreciyle, tek bir CSV dosyasından saniyeler içinde net teşhis koyar ve açığı kapatacak aksiyonları runway aciliyetine göre sıralar.

## 2. Hedef Kullanıcı (Persona)
- **Adı:** Burak — B2B AI SaaS Kurucusu (Pre-seed, 4 kişilik ekip).
- **Sıkıntı:** Kasada 464.250 TL var gibi görünüyor ancak aylık net yakma hızı (burn rate) 114.298 TL ve bulut/AI faturaları USD bazında artıyor (toplam giderin %40,6'sı USD). Ne zaman nakit açığına düşeceğini ve hangi kaynağa önce başvurması gerektiğini kestiremiyor.
- **Hedef:** Finansal verilerini hiçbir sunucuya kaydettirmeden net runway'ini görmek, audit trail ile emin olmak ve açığı kapatacak iç kaldıraç, destek ve kurumsal müşteri aksiyonlarını hemen başlatmak.

## 3. Fonksiyonel Gereksinimler (Functional Requirements)
- **FR-01 (Yüksek):** CSV Ekstre İçe Aktarımı ve Ayrıştırma. Kullanıcı Türkiye banka standartlarındaki CSV ekstresini yükleyebilmeli veya tek tıkla "Örnek veriyi yükle" (`backend/data/demo_ekstre.csv`) çalıştırabilmelidir.
- **FR-02 (Yüksek):** Deterministik Finansal Metrikler. Kasa bakiyesinden aylık müşteri geliri, aylık gider ve net burn hesaplanarak runway (ay), iyimser/kötümser bant ve kesin nakit açığı tarihi/tutarı çıkarılmalıdır.
- **FR-03 (Yüksek):** Yatırım/Sermaye Girişi İzolasyonu. Tek seferlik yatırım veya sermaye girişleri (`category == "yatirim_fonlama"`), tekrarlayan aylık müşteri gelirine asla dahil edilmemelidir.
- **FR-04 (Yüksek):** Çoklu Canlı Stres Testi. `normal`, `inflation` (+%15 gider, %20 tahsilat gecikmesi), `usd_plus_25` (+%25 USD/bulut gideri), `lose_top_customer` (ana müşteri kaybı) ve `collection_delay_30d` (tahsilat +30 gün gecikmesi) senaryoları tekli veya kombinasyonel simüle edilebilmelidir.
- **FR-05 (Yüksek):** 180 Günlük Dinamik Nakit Projeksiyonu. Günlük nakit simülasyonu grafiğe dökülmeli ve 0 TL eşik çizgisi gösterilmelidir.
- **FR-06 (Yüksek):** Aciliyet Sıralı Para Haritası (2 Sekmeli Tablo). `runway < 5.5` ay ise `priority_side = "supports"` ile Destekler ve finansman sekmesi önde açılmalı; iç operasyonel kaldıraçlar + `grants.json` doğrulanmış programları maliyet/şart takaslarıyla sunulmalı; gerekçe bandında kurumsal satışın 4–6 ay sürdüğü açıklanmalıdır.
- **FR-07 (Yüksek):** Aksiyon Çekmeceleri. Destek başvuru paketi çekmecesinde canlı metriklerle üretilen metin ve Banka Köprü Kredisi için KVKK zorunlu onay kutusu yer almalı; Kurumsal satış mesajı çekmecesinde açık veri sinyalleri, prototip uyarısı ve düzenlenebilir e-posta taslağı sunulmalıdır.
- **FR-08 (Orta):** Kurumsal Vitrin, HMAC Doğrulama & Yatırımcı Özeti. Kurumsal vitrinde kesin runway ve açık gizlenerek iki eksenli finansal hijyen rozeti sunulmalı, `HMAC-SHA256` ile imzalanan `#showcase` / `.pist.json` paketleri Kurumsal Değerlendirme ekranında (`POST /api/showcase/verify`) doğrulanabilmeli; doğrulama yüzeylerinde imzanın yalnızca bütünlüğü ve 14 günlük tazeliği garanti ettiği (kaynak CSV doğruluğunu kanıtlamadığı — K8) açıkça belirtilmeli; Yatırımcı Özetinde ise tam metrikler ve 3 VC çetin sorusu yer almalıdır.
- **FR-09 (Faz A — `DEC-12`):** Sıfır-Ham-Veri Opt-in Startup Dizini & Yetki Katmanı. Bellek içi `GET /api/directory` üyeliksiz gezilebilmeli, `DirectoryProfile` (`extra="forbid"`) ham finansal metrikleri ve seviye geçmişini asla taşımamalı, `Seviye C` varsayılan gizli olmalı ve süresi dolan kayıtlar otomatik kalkmalıdır. Opt-in yayın (`POST /api/directory/publish`) ve kurumsal iletişim talebi (`POST /api/directory/{profile_id}/contact-request`) sunucu taraflı `403/200` yetki kapısıyla korunmalı (`PIST_PILOT_FREE_CORPORATE_ACCESS` istisnası hariç); Para Haritası destek sıralaması plandan %100 bağımsız (K9) ve mevcut destek başvuru paketleri ücretsiz kalmalıdır.

## 4. Fonksiyonel Olmayan Gereksinimler (Non-Functional Requirements)
- **NFR-01 (Güvenlik & Gizlilik):** Sıfır Veritabanı, Sıfır Auth. Tüm analiz bellek içi (in-memory) yapılmalı, ham CSV/bordro içeriği hata loglarına sızmamalı, oturum kapanınca veri uçmalıdır.
- **NFR-02 (Performans):** Ekstre yükleme ve deterministik analiz yanıt süresi < 500 ms (opsiyonel LLM çağrıları en fazla 5 sn timeout + anında fallback) olmalıdır.
- **NFR-03 (Doğruluk):** Finansal hesaplamalar deterministik olmalı, ondalık yuvarlamalar 2 basamak (`round(x, 2)`) hassasiyetle korunmalıdır.
- **NFR-04 (Tasarım Standartları):** Açık nötr Trueform ürün estetiği ([ui-design/DESIGN.md](file:///c:/Users/htgzl/PC/OneDrive/Masaüstü/Pist/ui-design/DESIGN.md)), `tabular-nums` rakamlar, WCAG AA ≥ 4.5:1 kontrast.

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
