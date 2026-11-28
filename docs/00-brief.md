# 00: Web Araştırma → IDE Brief (Pist / Para Haritası)

## 1. Fikir ve Problem Özeti
Erken aşama teknoloji ve yapay zekâ girişimlerinin en büyük ölüm sebebi, nakitlerinin ne zaman tükeneceğini (runway ve nakit açığı) son ana kadar görememeleri ve açığı kapatmak için yanlış zamanda yanlış kapıyı çalmalarıdır. Kurumsal B2B satış ortalama 4–6 ay sürerken; 3–4 ay ömrü kalmış bir girişimin yalnızca kurumsal satışa odaklanması şirketi iflasa götürmektedir.

**Pist**, erken aşama startup'ın ne kadar paraya ne zamana kadar ihtiyacı olduğunu banka hesap ekstresinden (CSV) saniyeler içinde deterministik olarak hesaplar; ardından o açığı kapatacak hibe/kredi desteklerini ve açık veri sinyalli kurumsal müşterileri startup'ın kalan runway süresine göre dinamik sıralayıp aksiyona hazır hâle getirir.

## 2. Ana Tez ("Neden Tek Ürün?")
> **Hangi kaynağa önce gideceğiniz, paranızın ne zaman bittiğine bağlıdır.**
> Kurumsal satış 4–6 ay sürer. 4 ay ömrü kalan girişim önce 2 haftalık köprü kredisini ve 2–3 aylık destekleri devreye sokmalı, kurumsal satışı ise bugünden paralel başlatmalıdır.

## 3. Hedef Kitle ve Kullanım Senaryosu
- **Hedef Kitle:** Türkiye'deki tohum öncesi (pre-seed) ve tohum (seed) aşamasındaki teknoloji ve AI girişimcileri (özellikle TL gelir elde edip USD bazlı GPU/bulut/API gideri olanlar).
- **Gerçek Senaryo:** Kurucu Burak, banka ekstresi CSV dosyasını sürükleyip bırakır. Tek satırda "B2B AI Doküman Analizi yapıyoruz" yazar. Sistem anında 4,1 ay runway'i olduğunu, 1 Nisan'da SGK ve bulut faturası çakışmasıyla 90.317 TL nakit açığı çıkacağını gösterir. Para Haritası sol kolonda 2 haftada sonuçlanan banka köprü kredisi ve KOSGEB desteğini öncelikli gösterirken, sağ kolonda açık veri sinyalleriyle eşleşen 4 kurumsal müşteriyi ve hazır satış mesajlarını sunar.

## 4. Kısıtlar ve Mimari Kırmızı Çizgiler
1. **Sıfır Veritabanı, Sıfır Auth:** Tüm analiz tarayıcı ve bellek içi (in-memory) gerçekleşir. Kullanıcının finansal verisi diske kaydedilmez.
2. **Sıfır-AI Deterministik Finans Motoru:** Nakit akışı, runway ve nakit açığı hesabı saf Python ile matematiksel formüllerle yapılır; LLM'e asla matematik yaptırılmaz.
3. **Teknoloji Yığını:** Python 3.11+ / FastAPI, React + Vite + TypeScript + Tailwind CSS + Recharts.
4. **Hukuki / İletişim Sınırı:** Hiçbir banka veya kurumla "resmi ortaklık" iddiası yapılamaz. Banka köprü kredisi başvurusunda açık rıza ve KVKK onay kutusu zorunludur.
