# Pist — Freemium ve Keşif Gelir Modeli (Sunum & Ürün Özeti)

> **Durum:** Faz A (Yarışma Demosu — fiyatlar yer tutucudur, koda gömülmez). Gerçek ödeme sağlayıcı, kalıcı hesap ve Seviye 2 Açık Bankacılık entegrasyonu **Faz B** kapsamındadır.

---

## 1. Temel İş Modeli Tezi
- **Problem:** Erken aşama startup kurucusunun nakdi sınırlıdır; bilgiyi (kamuya açık hibe/destek listesi) veya temel teşhisi paywall'a almak yanlış bir modeldir. Bütçesi ve tekrarlayan ihtiyacı olan ana müşteri tarafı **büyük firmalardır (satın alma, açık inovasyon, tedarikçi risk ekipleri)**.
- **Çözüm:** Kurucu tarafında temel teşhis, stres testi, Para Haritası ve hazır başvuru paketleri **ücretsiz** tutulur (yüksek kazanım ve vitrin üretimi). Gelir modeli iki bacakta toplanır:
  1. **Kurumsal Keşif & Ön Eleme (Ana Gelir):** Üyeliksiz Startup Dizini gezintisi ve HMAC vitrin doğrulama ücretsiz; kurumsal iletişim/pilot talebi başlatma ve (Faz B'de) ihtiyaç ilanı açma / gelen başvuru yönetimi ücretli.
  2. **Kurucu Büyüme & Doğrulama (İkincil Gelir):** Startup Dizininde opt-in görünürlük, (Faz B'de) vitrin açılma bildirimleri ve **Seviye 2+ resmi doğrulama** (Açık Bankacılık / mali müşavir entegrasyonu).

---

## 2. Plan ve Özellik Matrisi

| Rol | Ücretsiz Katman | Ücretli Katman (`Pro` — Fiyat: *Belirlenecek*) |
|---|---|---|
| **Startup Kurucusu** | • Kasa röntgeni, 180g projeksiyon, Audit Trail, 5'li stres testi<br>• Aciliyet sıralı Para Haritası & doğrulanmış destek eşleşmesi<br>• Hazır destek başvuru paketleri (KVKK kilitli)<br>• 14 günlük imzalı Kurumsal Vitrin paylaşımı (`#showcase` / `.pist.json`)<br>• Yatırımcı Özeti + 3 VC çetin sorusu | • **Startup Dizininde opt-in yayın** *(Faz A'da sunucu `403/200` kapısı aktif)*<br>• Vitrin görüntülenme bildirimi *(Faz B)*<br>• **Seviye 2+ Doğrulama** — Açık Bankacılık / mali müşavir teyidi *(Faz B)*<br>• İlan panosunda sınırsız başvuru *(Faz B)* |
| **Büyük Firma (Kurumsal)** | • **Startup Dizinini üyeliksiz gezme ve filtreleme**<br>• Sınırsız `#showcase` / `.pist.json` **HMAC-SHA256 bütünlük doğrulama** ve toplu ön eleme tablosu | • **Dizindeki startup ile iletişim / pilot talebi başlatma** *(Faz A'da sunucu `403/200` kapısı aktif)*<br>• Kurumsal ihtiyaç ilanı açma ve gelen başvuru kutusu *(Faz B)*<br>• Teknopark / hızlandırıcı toplu portföy doğrulama *(Faz B)* |

---

## 3. Soğuk Başlangıç, Gizlilik ve Tarafsızlık İlkeleri
1. **Pilot Kurumsal Erişim Bayrağı (`PIST_PILOT_FREE_CORPORATE_ACCESS`):** İki taraflı pazar soğuk başlangıcını aşmak için ilk 3–5 pilot kuruma yapılandırma bayrağıyla ücretsiz kurumsal keşif erişimi açılabilir.
2. **Sıfır-Ham-Veri & Dizin Gizliliği (`DEC-12`):** Ham CSV, `runway_months`, `cash_gap_amount`, kasa bakiyesi ve net burn **asla** dizine veya kalıcı depoya girmez. Varsayılan dizinde `Seviye C` gizlidir; süresi dolan profiller otomatik kalkar; seviye geçmişi tutulmaz.
3. **Sıralama Bağımsızlığı (`DEC-12` / K9):** Para Haritasındaki destek ve finansman öncelik sıralaması abonelik planından ve ticari ilişkiden %100 bağımsızdır. Komisyon/yönlendirme modeli ayrı karar kaydı ve açık "sponsorlu" etiketi olmadan uygulanamaz.
4. **Güven Dili Şeffaflığı (`DEC-12` / K8):** `HMAC-SHA256` imzası belgenin üretim sonrası **bütünlüğünü** ve 14 günlük tazeliğini doğrular; kaynak CSV'nin resmi doğruluğunu garanti etmez (`Seviye 1: Kurucu Beyanı` vs Faz B `Seviye 2+`).
