# Tech Stack Specification: Pist (Para Haritası)

## 1. Teknoloji Tercihleri ve Gerekçeleri

| Katman | Teknoloji | Seçim Gerekçesi |
|---|---|---|
| **Backend Runtime** | Python 3.11+ / 3.13 | Finansal veri işleme, temiz tarih/zaman aritmetiği ve Pydantic entegrasyonu. |
| **Web Framework** | FastAPI (ASGI) | Otomatik OpenAPI şeması, ultra hızlı JSON serileştirme ve hafif mimari. |
| **Veri Doğrulama** | Pydantic v2 | Tip güvenliği, katı şema doğrulama ve API sözleşmesi güvencesi. |
| **Frontend Framework** | React 19 + TypeScript | Zengin bileşen ekosistemi, tip güvenliği ve hata önleme. |
| **Build & Bundler** | Vite 6 | Milisaniyeler mertebesinde HMR ve optimize üretim paketi. |
| **Stil ve Tasarım** | Tailwind CSS v3 | Modern fintech estetiği, koyu tema optimizasyonu ve sıfır CSS çöpü. |
| **Grafik Kütüphanesi** | Recharts 2 | Dinamik alan grafikleri, gradient dolgular ve responsive responsive konteyner. |
| **İkonlar** | Lucide React | Modern, minimalist ve fintech arayüzüne uygun ikon seti. |

## 2. Geliştirme Ortamı ve PowerShell Uyumluluğu
Geliştirme ortamı Windows 11 ve PowerShell'dir. Windows Python 3.13 Proactor döngüsü nedeniyle test ve çalıştırma betikleri temiz parametrelerle yapılandırılmıştır.

## 3. Doğrulama Kapısı (VERIFY Komutu)
`dev-workflow` anayasasına uygun olarak tüm katmanları tek seferde doğrulayan tek satırlık PowerShell komutu:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1
```

Bu komut sırasıyla:
1. `backend/test_engine.py` (Deterministik matematik ve senaryo testleri)
2. `backend/test_api_async.py` (FastAPI asenkron endpoint testleri)
3. `npm --prefix frontend run build` (TypeScript tip denetimi ve Vite üretim derlemesi)
adımlarını çalıştırır ve tek bir hata dahi olursa çıkış kodu 1 ile durur.
