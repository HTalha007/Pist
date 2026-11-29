# Tech Stack Specification: Pist (Para Haritası)

## 1. Teknoloji Tercihleri ve Gerekçeleri

| Katman | Teknoloji | Seçim Gerekçesi |
|---|---|---|
| **Backend Runtime** | Python 3.11+ / 3.13 | Finansal veri işleme, temiz tarih/zaman aritmetiği, HMAC imzalama ve Pydantic entegrasyonu. |
| **Web Framework** | FastAPI (ASGI) + Uvicorn | Otomatik OpenAPI şeması, ultra hızlı JSON serileştirme ve hafif mimari. |
| **Veri Doğrulama** | Pydantic v2 | Tip güvenliği, katı şema doğrulama ve API sözleşmesi güvencesi. |
| **AI Pipeline & HTTP** | `httpx` + `python-dotenv` (`backend/ai_service.py`) | Opsiyonel Gemini/OpenAI REST çağrıları (5 sn timeout), çıktı denetimi ve anahtarsız deterministik fallback. |
| **Frontend Framework** | React 18 (`^18.3.1`) + TypeScript (`^5.4.5`) | Zengin bileşen ekosistemi, tip güvenliği ve hata önleme. |
| **Build & Bundler** | Vite 5 (`^5.2.11`) | Milisaniyeler mertebesinde HMR ve optimize üretim paketi. |
| **Stil ve Tasarım** | Tailwind CSS v3 + CSS Token (`tokens.css`) | Açık nötr Trueform ürün tasarımı (`ui-design/DESIGN.md`), WCAG AA kontrast ve sıfır CSS çöpü. |
| **Grafik Kütüphanesi** | Recharts 2 (`^2.12.7`) | Responsive konteyner, ince siyah çizgi, hafif alan dolgusu ve 0 TL referans eşiği. |
| **İkonlar** | Lucide React (`^0.344.0`) | Minimalist, kurumsal B2B arayüze uygun ince çizgili ikon seti. |

## 2. Geliştirme Ortamı ve PowerShell Uyumluluğu
Geliştirme ortamı Windows 11 ve PowerShell'dir. Windows Python 3.13 Proactor döngüsü nedeniyle test ve çalıştırma betikleri temiz parametrelerle yapılandırılmıştır.

## 3. Doğrulama Kapısı (VERIFY Komutu)
`dev-workflow` anayasasına uygun olarak çekirdek katmanları tek seferde doğrulayan tek satırlık PowerShell komutu:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1
```

Bu komut sırasıyla (`$env:PIST_PYTHON` tanımlıysa onu, değilse varsayılan Python 3.13 kurulum yolunu, aksi hâlde `PATH` içindeki `python` yorumlayıcısını seçerek):
1. `backend/test_engine.py` (Deterministik matematik, çoklu senaryo, HMAC imza ve hijyen seviyesi testleri — 10/10)
2. `backend/test_api_async.py` (FastAPI asenkron endpoint ve KVKK log sızıntı testleri — 8/8)
3. `backend/test_directory_entitlements.py` (Faz A dizin gizliliği, VKN açık onayı, kapasite sınırı, K9 sıralama bağımsızlığı ve sunucu yetki kapısı testleri — 13/13)
4. `npm --prefix frontend run build` (TypeScript tip denetimi ve Vite üretim derlemesi)
adımlarını çalıştırır ve tek bir hata dahi olursa çıkış kodu 1 ile durur.

Kişi 2 AI Pipeline doğrulama paketi (`demo_ekstre.csv` bütünlüğü, LLM güvenlik duvarları, 5 sn timeout ve `PIST_DISABLE_LLM=1` fallback) ayrıca şu komutla koşulur:

```powershell
python backend/test_ai_service.py
```
