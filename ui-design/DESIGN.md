# DESIGN.md (Tasarım Çıpası — Pist / Trueform Ürün Arayüzü)

Bu doküman, Pist arayüzünün tek gerçek tasarım kaynağıdır. **Sakin, nötr, yoğun ama nefes alan** gerçek bir B2B ürün arayüzü (Trueform referans dili) tanımlar; landing page veya pazarlama estetiği değil, veri odaklı çalışma alanıdır. Çalışma zamanı karşılığı [frontend/src/styles/tokens.css](file:///c:/Users/htgzl/PC/OneDrive/Masaüstü/Pist/frontend/src/styles/tokens.css) dosyasıdır.

---

## 1. Renk Sistemi (Nötr Ürün Paleti — WCAG AA ≥ 4.5:1)

Tüm renkler yalnızca `tokens.css` CSS değişkenlerinden okunur; bileşenlerde sabit hex renk veya eski koyu tema sınıfları (`slate-*`, koyu zemin olmadan `text-white`) kullanılamaz.

| Token | CSS Değişkeni | Değer | Kullanım Alanı |
|---|---|---|---|
| **Sayfa Zemini** | `--bg-page` | `#FAFAFA` | Ana çalışma alanı ve sidebar zemini |
| **Kart Yüzeyi** | `--bg-surface` | `#FFFFFF` | Kartlar, tablolar, aktif sidebar öğesi, breadcrumb barı |
| **İkincil Yüzey** | `--bg-subtle` | `#F4F4F5` | Hover zemini, sayaç rozetleri, input zeminleri |
| **Kenarlık** | `--border-default` | `#E8E8E8` | 1px kart ve tablo yatay hairline çizgileri |
| **Güçlü Kenarlık** | `--border-strong` | `#D4D4D8` | Focus ve ikincil buton kenarlıkları |
| **Birincil Metin** | `--text-primary` | `#111111` | Başlıklar, sayılar, ana satır metinleri (kontrast ~18:1) |
| **İkincil Metin** | `--text-secondary` | `#52525B` | Etiketler, açıklamalar, tablo alt bilgileri (kontrast ~7.5:1) |
| **Soluk Metin** | `--text-muted` | `#71717A` | Grup başlıkları, eksen yazıları, yasal notlar (kontrast ~4.8:1) |
| **Birincil Buton** | `--btn-primary-bg` / `--btn-primary-text` | `#111111` / `#FFFFFF` | Birincil eylem butonları |
| **Pozitif Durum Pill** | `--pill-positive-bg` / `--pill-positive-text` | `#ECFDF3` / `#166534` | Güvenli / sağlıklı / doğrulandı pill |
| **Negatif Durum Pill** | `--pill-negative-bg` / `--pill-negative-text` | `#FEF2F2` / `#991B1B` | Nakit açığı / kritik risk / gecikme pill |
| **Uyarı Durum Pill** | `--pill-warning-bg` / `--pill-warning-text` | `#FFFBEB` / `#92400E` | Orta risk / kısmi veri / dikkat pill |
| **Nötr Durum Pill** | `--pill-neutral-bg` / `--pill-neutral-text` | `#F4F4F5` / `#3F3F46` | Tür, süre, sayaç rozeti |

---

## 2. Tipografi ve Ölçek (Disiplinli Ürün Ölçeği)

- **Ana Font:** `Inter`, `system-ui`, `-apple-system`, `sans-serif`
- **Monospace Kuralı:** `JetBrains Mono` **yalnızca** işlem ID, VKN, HMAC imzası ve formül kodu için. Finansal sayılarda asla monospace kullanılmaz; yalnızca `font-variant-numeric: tabular-nums` uygulanır.
- **Boyut Ölçeği:**
  - Grup başlığı / küçük etiket: `11px–12px` (`text-[11px]` / `text-xs`, orta gri, sentence case)
  - Gövde & tablo hücresi: `13px` (`text-[13px]`)
  - Bölüm başlığı: `16px–18px` (`text-base` / `text-lg`, `font-semibold`, `#111111`)
  - Sağ KPI sayısı: `20px–22px` (`font-semibold`, `tabular-nums`)
  - Ana Kokpit sayısı (Net runway): `28px–32px` (`font-semibold`, `tabular-nums`)

---

## 3. Düzen, Şekil Dili ve Boşluk

- **Yerleşim:** Solda `232px` sabit dar rol bazlı sidebar (`Startup olarak` / `Kurum olarak`, `#FAFAFA`, sağda `1px #E8E8E8`, kayan aktif gösterge), üstte `52px` sticky breadcrumb barı (`#FFFFFF`, altta `1px #E8E8E8`, içerikle çakışmaz). Mobilde (`<1024px`) sidebar kayan çekmeceye dönüşür.
- **Köşe Yuvarlaklığı:** Kartlar `10px` (`--radius-card`), küçük butonlar/inputlar `8px` (`--radius-control`), durum pill'leri tam yuvarlak (`9999px`).
- **Gölgeler:** Yalnızca çok hafif `--shadow-xs` (`0 1px 2px rgba(0,0,0,0.04)`). Neon, glow ve gradyan kesinlikle yasaktır.
- **Kart Aralığı:** `12px–16px` (`gap-3` / `gap-4`).
- **Grafik (`CashProjectionChart.tsx`):** İnce siyah (`#111111`) ana çizgi, dinamik eksen ölçeği, çoklu senaryo çizgi renkleri (`--scenario-normal`, `--scenario-inflation`, `--scenario-usd`, `--scenario-customer`, `--scenario-collection`, `--scenario-combined`) ve renk körlüğü uyumlu çizgi stilleri, kesikli gri (`#EAEAEA`) yatay kılavuzlar ve 0 TL eşik çizgisi.
- **Kart & Tablo Düzeni:** Para Haritası ve Startup Dizini filtrelenebilir kart düzeni kullanır; Kurumsal Değerlendirme karşılaştırması beyaz kart içinde ~`40px` kompakt genişletilebilir satırlar (`Table.tsx`) sunar.
- **Ortak UI Primitifleri (`frontend/src/components/ui/`):** `Card`, `KpiCard`, `Pill`, `Segmented`, `Tabs`, `Table`, `SidebarLayout`, `SideSheet` (sağdan açılan yan panel), `PageHeader`, `LegalNote`, `AnimatedNumber`.
- **Hareket Sistemi (`tokens.css` & `index.css`):** Tüm geçişler `--dur-fast` (`120ms`), `--dur-base` (`200ms`), `--dur-slow` (`360ms`), `--dur-draw` (`600ms`), `--ease-out` / `--ease-in` token'larını kullanır; sayfa geçişleri `html.pist-vt` View Transitions API ile yalnızca içerik alanını hareketlendirir, çekmece/panel kapanışları `useExitTransition` ile pürüzsüz tamamlanır ve `@media (prefers-reduced-motion: reduce)` kuralına saygı duyar.
