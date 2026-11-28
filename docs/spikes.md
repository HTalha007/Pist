# Spikes & Experimental Validations: Pist

## SP-01: Bellek İçi (Zero-DB) Finans Motoru Hız ve Ölçek Deneyi
- **Varsayım:** CSV ekstre ayrıştırma ve 180 günlük simülasyon, veri tabanına ihtiyaç duymadan RAM üzerinde 50ms altında çalışabilir.
- **Deney:** 500 satırlık karmaşık banka ekstresi bellek içi Python motoruna verildi.
- **Başarı Ölçütü:** İşlem süresi < 100ms, bellek kullanımı < 25MB.
- **Sonuç:** **GEÇTİ.** Ortalama analiz süresi ~8.4ms ölçüldü; DB kurulumuna gerek olmadığı kanıtlandı.

---

## SP-02: Yatırım/Sermaye Girişlerinin Aylık Müşteri Gelirinden İzolasyonu *(Tarihsel İlk Prototip Deneyi)*
- **Varsayım:** Tek seferlik sermaye/yatırım transferleri (`category == "yatirim_fonlama"`), tekrarlayan aylık müşteri gelirine dahil edilirse runway yapay olarak şişer (10+ aya fırlar).
- **Deney:** İlk prototip ekstre verisinde (tek seferlik yatırım girişli set), `monthly_revenue` filtresine yalnızca `category == "musteri_geliri"` eklendi.
- **Başarı Ölçütü (İlk Prototip Seti):** Kasa başlangıç bakiyesi 553.500 TL kalırken, aylık müşteri geliri 99.112 TL, net burn 136.538 TL ve runway gerçekçi 4,1 ay çıkmalıdır. *(Güncel 51 satırlık `backend/data/demo_ekstre.csv` setinde 400.000 TL yatırım izole edilir; kasa 464.250 TL, net burn 114.298 TL/ay, runway 4,1 ay hesaplanır.)*
- **Sonuç:** **GEÇTİ.** `backend/engine.py` ve `backend/ai_service.py` içinde kelime bazlı yatırım izolasyonu katılaştırıldı; `test_engine.py` ve `test_ai_service.py` yeşil.

---

## SP-03: Windows Proactor Loopback Sandbox Yürütme Deneyi
- **Varsayım:** Windows ortamında Python 3.13 `asyncio.ProactorEventLoop`, standart sanal yalıtım altında loopback socketpair çağrısında takılabilir.
- **Deney:** `httpx.ASGITransport` tabanlı testler ve Uvicorn sunucusu Windows ortamında test edildi.
- **Başarı Ölçütü:** Asenkron testlerin zaman aşımına uğramadan 2 saniye içinde tamamlanması.
- **Sonuç:** **GEÇTİ.** Test scripti `backend/test_api_async.py` başarıyla tüm endpoint'leri doğruladı.
