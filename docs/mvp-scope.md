# MVP Scope Specification: Pist (Para Haritası)

## 1. Değer Önerisi ve MVP Hedefi
Pist MVP'sinin tek bir amacı vardır: Girişimcinin banka ekstresinden nakit açığı tarihini ve tutarını saniyeler içinde kanıtlamak, ardından kalan runway süresine göre açığı kapatacak iç kaldıraç, doğrulanmış hibe/destek ve kurumsal müşteri aksiyonlarını sıralayıp hazır taslaklarla kurucunun önüne koymak.

## 2. MoSCoW Sınıflandırması

| FR ID | Açıklama | Sınıf | Tek Cümle Gerekçe |
|---|---|---|---|
| FR-01 | CSV Ekstre Yükleme & Demo Veri | **Must** | Veri girişi olmadan analiz yapılamaz. |
| FR-02 | Deterministik Runway & Açık Hesabı | **Must** | Çekirdek değer önerisi ve matematiksel temel. |
| FR-03 | Yatırım Girişlerinin İzolasyonu | **Must** | Yatırımı müşteri geliri saymak sahte runway üretir. |
| FR-04 | Çoklu Stres Testi (5 Senaryo) | **Must** | Türkiye makroekonomik gerçekliği (USD, enflasyon, müşteri kaybı ve tahsilat gecikmesi). |
| FR-05 | 180 Günlük Projeksiyon Grafiği | **Must** | Açık tarihinin ve 0 TL altı bölgenin görsel kanıtı. |
| FR-06 | Aciliyet Sıralı Para Haritası (2 Sekmeli Tablo) | **Must** | Runway'e göre öncelik sırası (Destekler & Finansman vs Kurumsal Müşteriler). |
| FR-07 | Başvuru & Satış Mesaj Çekmeceleri | **Must** | Analizden aksiyona geçiren pratik araç (`ai_service.py` + KVKK kilidi). |
| FR-08 | Kurumsal Vitrin (HMAC Doğrulayıcı) & Yatırımcı Özeti | **Must** | İmzalı güvenli paylaşım (`#showcase` / `.pist.json`) ve yatırımcı hazırlığı. |
| FR-09 | Çoklu Para Birimi (EUR/GBP) | Won't (MVP Dışı) | MVP yalnızca TL ve USD döviz şokuna odaklanır. |
| FR-10 | Kullanıcı Kaydı / Veritabanı | Won't (MVP Dışı) | KVKK riski doğurur, sıfır-kayıt anayasasıyla çelişir. |
| FR-11 | Canlı Muhasebe API Entegrasyonu | Won't (MVP Dışı) | Hackathon süresinde CSV içe aktarımı yeterlidir. |

## 3. MVP Maddeleri (M-xx)
- **M-01: CSV İçe Aktarım & Ayrıştırma:** UTF-8 / Windows-1254 uyumlu, borç/alacak, bakiye ve kategori ayrıştıran sıfır-hata CSV motoru (`ai_service.py` + deterministik fallback).
- **M-02: Deterministik Finans & Audit Trail:** Net burn, runway, nakit açığı, veri kalitesi uyarıları ve her rakam için formül açıklayıcı çekmece.
- **M-03: Çoklu Stres Testi ve 180 Günlük Simülasyon:** `normal`, `inflation`, `usd_plus_25`, `lose_top_customer`, `collection_delay_30d` kombinasyonları ve dinamik Recharts grafiği.
- **M-04: Aciliyet Sıralı Para Haritası & Aksiyon Çekmeceleri:** Öncelik gerekçesi bandı, 2 sekmeli kompakt tablo (iç kaldıraçlar + `grants.json` 6 doğrulanmış destek ve prototip etiketli 4 kurumsal müşteri), KVKK kilitli başvuru paketi ve e-posta taslağı.
- **M-05: Çift Taraflı Profil, HMAC Doğrulama & Yatırımcı Çetin Soruları:** Sunucu imzalı Kurumsal Vitrin (`POST /api/showcase/verify`, 2 eksenli hijyen rozeti, runway gizli) ve Yatırımcı Özeti (tam metrikler + 3 VC sorusu).

## 4. Kapsam Dışı Listesi (Won't Have)
- Kullanıcı hesapları, şifreler, JWT oturumları.
- SQL veya NoSQL veritabanı kurulumu.
- Doğrudan banka API'si veya para transferi entegrasyonu.
- Yapay zekâya finansal hesaplama veya muhasebe toplamı yaptırılması.

> **Faz A / Faz B Notu (`DEC-12` & `docs/business-model.md`):** Yukarıdaki Sıfır-DB ve Sıfır-Auth sınırları korunarak Faz A'da bellek içi (RAM) opt-in Startup Dizini (`backend/directory.py`) ve sunucu taraflı yetki kapısı (`backend/entitlements.py`) eklenmiştir; kalıcı depolama, magic-link hesaplar, kurumsal ilan panosu, gerçek ödeme ve Seviye 2+ Açık Bankacılık doğrulaması **Faz B** kapsamına ertelenmiştir.
