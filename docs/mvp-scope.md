# MVP Scope Specification: Pist (Para Haritası)

## 1. Değer Önerisi ve MVP Hedefi
Pist MVP'sinin tek bir amacı vardır: Girişimcinin banka ekstresinden nakit açığı tarihini ve tutarını saniyeler içinde kanıtlamak, ardından kalan runway süresine göre açığı kapatacak hibe/destek ve kurumsal müşteri aksiyonlarını sıralayıp hazır taslaklarla kurucunun önüne koymak.

## 2. MoSCoW Sınıflandırması

| FR ID | Açıklama | Sınıf | Tek Cümle Gerekçe |
|---|---|---|---|
| FR-01 | CSV Ekstre Yükleme & Demo Veri | **Must** | Veri girişi olmadan analiz yapılamaz. |
| FR-02 | Deterministik Runway & Açık Hesabı | **Must** | Çekirdek değer önerisi ve matematiksel temel. |
| FR-03 | Yatırım Girişlerinin İzolasyonu | **Must** | Yatırımı müşteri geliri saymak sahte runway üretir. |
| FR-04 | Kur Şoku Şalteri | **Must** | Türkiye makroekonomik gerçekliği (USD ve enflasyon riski). |
| FR-05 | 180 Günlük Projeksiyon Grafiği | **Must** | Açık tarihinin ve 0 TL altı bölgenin görsel kanıtı. |
| FR-06 | 2 Kolonlu Para Haritası | **Must** | Aciliyete göre aksiyon sıralaması (Destekler vs Müşteriler). |
| FR-07 | Başvuru & Satış Mesaj Çekmeceleri | **Must** | Analizden aksiyona geçiren pratik araç. |
| FR-08 | Kurumsal Vitrin & Yatırımcı Özeti | **Must** | Paylaşılabilir güvenli çıktılar ve arka kapı silahı. |
| FR-09 | Çoklu Para Birimi (EUR/GBP) | Won't (MVP Dışı) | MVP yalnızca TL ve USD döviz şokuna odaklanır. |
| FR-10 | Kullanıcı Kaydı / Veritabanı | Won't (MVP Dışı) | KVKK riski doğurur, sıfır-kayıt anayasasıyla çelişir. |
| FR-11 | Canlı Muhasebe API Entegrasyonu | Won't (MVP Dışı) | Hackathon süresinde CSV içe aktarımı yeterlidir. |

## 3. MVP Maddeleri (M-xx)
- **M-01: CSV İçe Aktarım & Ayrıştırma:** UTF-8 / Windows-1254 uyumlu, borç/alacak ve bakiye ayrıştıran sıfır-hata CSV motoru.
- **M-02: Deterministik Finans & Audit Trail:** Net burn, runway, nakit açığı ve her rakam için formül açıklayıcı çekmece.
- **M-03: Stres Testi ve 180 Günlük Simülasyon:** Normal / Enflasyonist / USD +%25 şalterleri ve dinamik Recharts grafiği.
- **M-04: 2 Kolonlu Para Haritası & Aksiyon Çekmeceleri:** Öncelik gerekçesi bandı, banka kredisi/KOSGEB/TÜBİTAK listesi, kurumsal müşteri sinyalleri, KVKK kilitli başvuru paketi ve e-posta taslağı.
- **M-05: Çift Taraflı Profil & Yatırımcı Çetin Soruları:** Kurumsal Vitrin (runway gizli hijyen rozeti) ve Yatırımcı Özeti (tam metrikler + 3 VC sorusu).

## 4. Kapsam Dışı Listesi (Won't Have)
- Kullanıcı hesapları, şifreler, JWT oturumları.
- SQL veya NoSQL veritabanı kurulumu.
- Doğrudan banka API'si veya para transferi entegrasyonu.
- Yapay zekâya finansal hesaplama veya muhasebe toplamı yaptırılması.
