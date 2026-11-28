# DESIGN.md (Tasarım Çıpası — Pist / Para Haritası)

Bu doküman, Pist uygulamasının tüm arayüz bileşenleri için görsel tasarım dili, renk token'ları, tipografi ve durum standartlarını belirleyen tek gerçek tasarım kaynağıdır.

---

## 1. Renk Paleti (Modern Fintech Koyu Tema)

| Token Adı | HEX / Tailwind Değeri | Kullanım Alanı |
|---|---|---|
| **Background Dark** | `#0b0f17` (`slate-950`) | Ana uygulama arka planı |
| **Surface Dark** | `#111827` (`slate-900`) | Kartlar, paneller ve çekmece gövdeleri |
| **Surface Elevated** | `#1e293b` (`slate-800`) | Vurgulu kartlar, input alanları, açılır menüler |
| **Border Subtle** | `#334155` (`slate-700/60`) | Bölücü çizgiler ve kart kenarlıkları |
| **Primary Brand** | `#3b82f6` (`blue-500`) | Logo, birincil aksiyonlar, aktif sekmeler |
| **Accent Glow** | `#60a5fa` (`blue-400`) | Vurgu efektleri ve grafik çizgi gradyanı |
| **Success / Safe** | `#10b981` (`emerald-500`) | Pozitif nakit, güvenli runway rozeti, SGK düzenliliği |
| **Warning / Caution** | `#f59e0b` (`amber-500`) | Yaklaşan nakit açığı uyarısı, kur şoku göstergesi |
| **Danger / Critical** | `#ef4444` (`red-500`) | Kesin nakit açığı, negatif nakit bölgesi eşiği |

---

## 2. Tipografi ve Rakam Standartları

- **Font Ailesi:** `Inter`, `ui-sans-serif`, `system-ui`, `-apple-system`, `sans-serif`
- **Finansal Rakamlar:** Tüm parasal değerler, tarihler ve runway süreleri `tabular-nums tracking-tight` ile hizalanmalıdır.
- **Başlık Hiyerarşisi:**
  - `H1 (Hero):` `text-2xl font-bold tracking-tight text-white`
  - `H2 (Bölüm):` `text-lg font-semibold text-slate-100`
  - `H3 (Kart):` `text-sm font-medium text-slate-300`
  - `Body:` `text-sm text-slate-300 leading-relaxed`
  - `Caption / Badge:` `text-xs font-medium text-slate-400`

---

## 3. Boşluk ve Düzen (Spacing & Layout)

- **8-Nokta Izgara:** Padding ve margin değerleri 4px, 8px, 12px, 16px, 24px, 32px adımlarıyla ilerler.
- **Konteyner:** Tek ekran deneyimi için `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6`.
- **Köşe Yuvarlatma (Border Radius):**
  - Kartlar & Çekmeceler: `rounded-xl` (12px)
  - Butonlar & Inputlar: `rounded-lg` (8px)
  - Rozetler & Haplar (Pills): `rounded-full` (9999px)

---

## 4. Temel Bileşen Standartları

### 4.1 Butonlar
- **Primary:** `bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-md shadow-blue-900/30 transition-all`
- **Secondary / Ghost:** `bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700`
- **Danger / Critical:** `bg-red-950/60 hover:bg-red-900 text-red-200 border border-red-800/80`
- **Disabled:** `opacity-50 cursor-not-allowed pointer-events-none`

### 4.2 Kartlar ve Teşhis Alanları
- Arka plan `bg-slate-900/80 border border-slate-800 rounded-xl p-5 backdrop-blur-sm`.
- Kritik metriklerde hafif neon ışıma: kırmızı durumlar için `border-red-500/30 bg-red-950/10`.

### 4.3 Çekmeceler (Slide-over Drawers)
- Sağdan kayan modal: `fixed inset-y-0 right-0 max-w-lg w-full bg-slate-900 border-l border-slate-800 shadow-2xl z-50`.
- Karartma katmanı (Backdrop): `fixed inset-0 bg-black/60 backdrop-blur-sm z-40`.

---

## 5. Durum Standartları (State Guidelines)

- **Yükleniyor (Loading):** Pulse animasyonlu `animate-pulse bg-slate-800 rounded-md` skeleton kartları.
- **Boş Veri (Empty State):** CSV henüz yüklenmemişken temiz sürükle-bırak dropzone alanı ve tek tıkla "Örnek Ekstreyle Dene" çağrısı.
- **Hata Bildirimi (Error State):** `border-red-500/40 bg-red-950/20 text-red-300 p-4 rounded-lg` uyarı bandı.
- **Yasal & Güvenlik Kilidi:** Banka kredisinde açık rıza checkbox'ı işaretlenmeden kopyalama/indirme yapılamaz (yasal koruma tasarımı).
