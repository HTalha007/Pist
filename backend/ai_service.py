"""
Pist (Para Haritası) — AI Pipeline ve Aksiyon Servisleri (Kişi 2).

Mimari kural:
- Rakamları deterministik motor (engine.py) hesaplar; yapay zekâ anlar, sınıflandırır ve metin yazar.
- GEMINI_API_KEY veya OPENAI_API_KEY (.env içinden) varsa 5 saniye timeout ile çağrılır.
- Anahtar yoksa, timeout olursa veya herhangi bir hata oluşursa deterministik keyword/şablon
  fallback'ine düşer (ASLA 500 hatası fırlatmaz).
- Hukuki kırmızı çizgiler:
  * Yatırım / sermaye / fonlama / hibe girişleri asla "musteri_geliri" olmaz ("yatirim_fonlama", is_recurring=False).
  * Destek / banka metinlerinde asla belirli bir banka adı veya "anlaşmalı partner" ifadesi geçmez.
  * SPK sınırı gereği yatırım ürünü veya al-sat tavsiyesi verilmez.
  * Satış mesajlarında kurucunun ham runway ve nakit açığı tutarı paylaşılmaz.
"""

from __future__ import annotations

import asyncio
import csv
import io
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
from dotenv import load_dotenv

from pii_mask import mask_pii, mask_structured

# .env yükle (hem proje kökü hem backend dizini desteklenir)
_BACKEND_DIR = Path(__file__).resolve().parent
_ROOT_DIR = _BACKEND_DIR.parent
load_dotenv(_ROOT_DIR / ".env")
load_dotenv(_BACKEND_DIR / ".env")

_DATA_DIR = _BACKEND_DIR / "data"
_LLM_TIMEOUT_SECONDS = 5.0

VALID_CATEGORIES = {
    "maas",
    "sgk_vergi",
    "bulut_ai",
    "abonelik",
    "kira_ofis",
    "musteri_geliri",
    "yatirim_fonlama",
    "diger",
}

# Yatırım / sermaye / fonlama girişlerini kesin ayıran anahtar kelimeler (ASCII normalize)
# Yatırım / sermaye / fonlama girişlerini kesin ayıran anahtar kelimeler (ASCII normalize).
# Kelimenin İÇİNDE değil, kelime BAŞINDA ya da TAM kelime olarak aranır; böylece
# "EVCIL" (VC), "ORTAKOY" (ORTAK), "TELEFON" (FON) gibi müşteri adları yatırım sayılmaz.
_INVESTMENT_PREFIXES = (
    "YATIRIM",   # YATIRIM, YATIRIMCI
    "SERMAYE",
    "FONLAMA",
    "HIBE",
    "MELEK",
    "ANGEL",
    "TOHUM",
    "SEED",
    "HISSE",     # HISSE, HISSEDAR
    "KREDI",     # kredi kullandırımı da müşteri geliri değildir
)
_INVESTMENT_EXACT = {"FON", "FONU", "VC", "ORTAK", "ORTAGI", "ORTAKLIK", "ORTAKTAN"}
_INVESTMENT_PHRASES = ("BORC VERME", "SERMAYE ARTIRIM")

# Döviz (USD) maruziyeti olan gider sağlayıcıları (ASCII normalize)
_USD_KEYWORDS = (
    "AWS",
    "AMAZON WEB",
    "OPENAI",
    "VERCEL",
    "FIGMA",
    "NOTION",
    "LINEAR",
    "GOOGLE CLOUD",
    "GCP",
    "STRIPE",
    "GITHUB",
    "ANTHROPIC",
    "CLAUDE",
    "CLOUDFLARE",
    "SLACK",
    "ZOOM",
    "HUBSPOT",
    "JIRA",
    "ATLASSIAN",
    "SENTRY",
    "HUGGING",
    "DATADOG",
    "TWILIO",
    "RESEND",
    "SUPABASE",
)

# Destek/banka metinlerinde kesinlikle yasaklı belirli banka isimleri ve ifadeler
_FORBIDDEN_BANK_PATTERNS = (
    r"\bteb\b",
    r"\bgaranti\b",
    r"\biş\s+bankası\b",
    r"\bis\s+bankasi\b",
    r"\bakbank\b",
    r"\byapı\s+kredi\b",
    r"\byapi\s+kredi\b",
    r"\bqnb\b",
    r"\bfinansbank\b",
    r"\bziraat\b",
    r"\bvakıfbank\b",
    r"\bvakifbank\b",
    r"\bhalkbank\b",
    r"\bdenizbank\b",
    r"\benpara\b",
    r"\bing\s+bank\b",
    r"\bhsbc\b",
    r"anlaşmalı\s+partner",
    r"anlasmali\s+partner",
    r"resmi\s+partner",
    r"resmi\s+ortak",
    r"\bforex\b",
    r"al-sat\s+tavsiyesi",
    r"hisse\s+senedi\s+al",
)

_DEFAULT_DISCLAIMER = (
    "Program kriterlerine göre ön uygunluk eşleşmesidir; kesin onay veya kurum partnerliği taahhüdü değildir."
)

# Kalibre demo_ekstre.csv varsayılan finansal özeti (metrics boş geldiğinde kullanılır)
_DEFAULT_DEMO_METRICS: Dict[str, Any] = {
    "current_balance": 464250.0,
    "monthly_revenue": 188527.0,
    "monthly_burn": 302825.0,
    "net_monthly_burn": 114298.0,
    "usd_expense_ratio": 0.406,
    "runway_months": 4.1,
    "cash_gap_date": "2027-03-12",
    "cash_gap_amount": 89199.0,
    # regular_sgk_tax bilerek yok: motor bu bilgiyi göndermedikçe "doğrulandı" iddia edilmez.
}

# Yerleşik yedek destek ve kurumsal listeleri (JSON dosyaları yoksa dahi çalışır)
_BUILTIN_CORPORATES: List[Dict[str, Any]] = [
    {
        "id": "corp_garanti",
        "company_name": "Garanti BBVA",
        "industry": "Dijital Bankacılık ve Müşteri Operasyonları",
        "signal_type": "İş İlanı Sinyali (Kariyer & Faaliyet Raporu)",
        "signal_summary": "Çağrı merkezi otomasyonu, sesli yapay zekâ asistanı ve dijital müşteri iletişimi çözümleri için yeni mühendislik ve ürün kadroları açıldı.",
        "signal_source": "Kamuya Açık Kariyer İlanları & 2026 Stratejik Faaliyet Raporu (Elle Derlenen Açık Veri)",
        "sales_cycle_estimate": "~4–6 ay",
        "decision_maker_role": "Müşteri Deneyimi & Dijital Dönüşüm Direktörü",
        "contact_role_target": "Müşteri Deneyimi & Dijital Dönüşüm Direktörü",
        "keywords": ["çağrı", "müşteri", "sesli", "yazılı", "asistan", "yapay zeka", "ai", "otomasyon", "destek", "b2b"],
    },
    {
        "id": "corp_turkcell",
        "company_name": "Turkcell",
        "industry": "Telekomünikasyon & Dijital Müşteri Deneyimi",
        "signal_type": "Faaliyet Raporu Sinyali",
        "signal_summary": "2026 dönem faaliyet raporunda çok kanallı (omni-channel) yapay zekâ müşteri asistanı ve çağrı yükü azaltma projelerine ayrılan teknoloji bütçesi öne çıkarıldı.",
        "signal_source": "Kamuya Açık Faaliyet Raporu & Yatırımcı Sunumu (Elle Derlenen Açık Veri)",
        "sales_cycle_estimate": "~4–5 ay",
        "decision_maker_role": "Dijital Kanallar ve Süreç İnovasyonu Bölüm Başkanı",
        "contact_role_target": "Dijital Kanallar ve Süreç İnovasyonu Bölüm Başkanı",
        "keywords": ["telekom", "müşteri", "omni-channel", "sesli", "asistan", "yapay zeka", "ai", "destek", "çağrı", "otomasyon"],
    },
    {
        "id": "corp_hepsiburada",
        "company_name": "D-Market Hepsiburada",
        "industry": "E-Ticaret & Pazaryeri Operasyonları",
        "signal_type": "KAP & Büyüme Sinyali",
        "signal_summary": "Pazaryeri satıcı panelinde sipariş takibi, iade yönetimi ve satıcı sorularını otomatik yanıtlayan LLM tabanlı destek entegrasyonu odağı paylaşıldı.",
        "signal_source": "Kamuya Açık KAP Bildirimi & Teknoloji Kariyer İlanları (Elle Derlenen Açık Veri)",
        "sales_cycle_estimate": "~3–5 ay",
        "decision_maker_role": "Satıcı Operasyonları & B2B Destek Direktörü",
        "contact_role_target": "Satıcı Operasyonları & B2B Destek Direktörü",
        "keywords": ["e-ticaret", "pazaryeri", "perakende", "sipariş", "satıcı", "müşteri", "llm", "yapay zeka", "asistan", "b2b"],
    },
    {
        "id": "corp_trendyol",
        "company_name": "Trendyol",
        "industry": "E-Ticaret & Perakende Ekosistemi",
        "signal_type": "İş İlanı Sinyali",
        "signal_summary": "Müşteri hizmetleri ve sipariş sonrası destek süreçlerinde conversational AI ve self-service çözüm deneyimini ölçeklendirmek için ürün ve mühendislik ilanları yayınlandı.",
        "signal_source": "Kamuya Açık Kariyer Portalı & Mühendislik Bloğu (Elle Derlenen Açık Veri)",
        "sales_cycle_estimate": "~4–6 ay",
        "decision_maker_role": "Müşteri Hizmetleri Teknolojileri Lideri",
        "contact_role_target": "Müşteri Hizmetleri Teknolojileri Lideri",
        "keywords": ["e-ticaret", "perakende", "sipariş", "müşteri", "destek", "conversational", "sesli", "yazılı", "yapay zeka", "asistan"],
    },
]


# ---------------------------------------------------------------------------
# YARDIMCI FONKSİYONLAR
# ---------------------------------------------------------------------------
def _normalize_tr(text: str) -> str:
    """Türkçe karakterleri ASCII karşılıklarına indirger ve büyük harfe çevirir."""
    if not text:
        return ""
    tr_map = str.maketrans(
        "çÇğĞıİöÖşŞüÜâÂîÎûÛ",
        "cCgGiIoOsSuUaAiIuU",
    )
    return text.translate(tr_map).upper()


def _format_currency_tr(val: float) -> str:
    """Türkçe para birimi formatı (örn: 89.199 TL)."""
    return f"{val:,.0f} TL".replace(",", ".")


def _format_decimal_tr(val: float, digits: int = 1) -> str:
    """Türkçe ondalık formatı (örn: 4,1)."""
    return f"{val:.{digits}f}".replace(".", ",")


def _parse_amount(raw: Any) -> Optional[float]:
    """Hem standart (1250.50 / -50000) hem Türkçe (1.250,50 / -50.000 TL) sayıları güvenli ayrıştırır."""
    if raw is None:
        return None
    s = str(raw).strip()
    if not s:
        return None
    s = (
        s.replace("TL", "")
        .replace("TRY", "")
        .replace("₺", "")
        .replace(" ", "")
        .strip()
    )
    if not s:
        return None

    has_dot = "." in s
    has_comma = "," in s

    if has_dot and has_comma:
        if s.rfind(",") > s.rfind("."):
            # Türkçe format: 1.250,50
            s = s.replace(".", "").replace(",", ".")
        else:
            # İngilizce format: 1,250.50
            s = s.replace(",", "")
    elif has_comma:
        parts = s.split(",")
        if len(parts) == 2 and len(parts[1]) <= 2:
            s = s.replace(",", ".")
        else:
            s = s.replace(",", "")
    elif has_dot:
        parts = s.split(".")
        # 1.250.000 veya -116.000 gibi binlik ayırıcı kontrolü
        if len(parts) > 2 or (len(parts) == 2 and len(parts[1]) == 3 and len(parts[0].lstrip("+-")) >= 1):
            s = s.replace(".", "")

    try:
        return float(s)
    except ValueError:
        return None


def _load_json_data(filename: str, fallback: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """backend/data/<filename> dosyasını güvenli okur; yoksa veya bozuksa fallback döner."""
    path = _DATA_DIR / filename
    if not path.exists():
        return [dict(item) for item in fallback]
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list) and data:
            return data
        if isinstance(data, dict):
            # Kişi 1 corporates.json'u {"corporates": [...]} şeklinde verirse onu da destekle
            for key in ("corporates", "grants", "supports", "items", "data"):
                if isinstance(data.get(key), list) and data[key]:
                    return data[key]
    except Exception:
        pass
    return [dict(item) for item in fallback]


def _get_grants() -> List[Dict[str, Any]]:
    fallback_grants = [
        {
            "id": "supp_bank_bridge",
            "name": "Girişimci Köprü Kredisi (Banka Finansmanı)",
            "type": "kredi",
            "provider": "Girişimci Bankacılığı Programları",
            "estimated_amount": 500000,
            "max_amount_label": "Nakit açığına göre limit",
            "estimated_timeline_label": "Yaklaşık 2 hafta",
            "estimated_timeline_months": 0.5,
            "requires_kvkk_consent": True,
            "description": "Düzenli müşteri tahsilatı ve SGK/vergi hijyeni bulunan girişimler için kısa vadeli köprü finansmanı.",
            "keywords": ["köprü", "kredi", "nakit", "b2b", "saas", "yazılım"],
            "required_documents": [
                "Son 3 aylık banka hesap ekstresi ve nakit akışı özeti",
                "Güncel onaylı mizan ve gelir tablosu",
                "Ticaret Sicil Gazetesi ve imza sirküleri",
                "SGK ve Vergi Borcu Yoktur Belgesi",
            ],
            "disclaimer": _DEFAULT_DISCLAIMER,
        },
        {
            "id": "supp_kosgeb_adv",
            "name": "KOSGEB Girişimci Destek Programı – İş Geliştirme Desteği",
            "type": "geri_odemeli_destek",
            "provider": "KOSGEB",
            "estimated_amount": 2250000,
            "max_amount_label": "2.250.000 TL'ye kadar, %80 oranında, faizsiz geri ödemeli",
            "estimated_timeline_label": "Yaklaşık 3–4 ay (sonraki çağrı Ocak 2027 öngörülüyor, tahmini)",
            "estimated_timeline_months": 3.5,
            "requires_kvkk_consent": False,
            "description": "Yazılım ve Ar-Ge işletmelerinin personel, yazılım ve hizmet alımı giderleri için faizsiz, geri ödemeli destek.",
            "keywords": ["yazılım", "yapay zeka", "girişim", "ar-ge", "saas"],
            "required_documents": [
                "İleri Girişimcilik Eğitimi belgesi",
                "İş geliştirme planı ve harcama bütçesi",
                "Personel bordro dökümleri ve proforma faturalar",
                "SGK ve Vergi Borcu Yoktur Belgesi",
            ],
            "disclaimer": _DEFAULT_DISCLAIMER,
        },
        {
            "id": "supp_tubitak_1507",
            "name": "TÜBİTAK 1507 – KOBİ Ar-Ge Başlangıç Destek Programı",
            "type": "hibe",
            "provider": "TÜBİTAK TEYDEB",
            "estimated_amount": 0,
            "max_amount_label": "Ar-Ge proje giderlerine %75 hibe (bütçe üst sınırı çağrı dokümanına göre)",
            "estimated_timeline_label": "Yaklaşık 6–7 ay (yılda iki çağrı: Ocak ve Temmuz; tahmini)",
            "estimated_timeline_months": 6.5,
            "requires_kvkk_consent": False,
            "description": "Ar-Ge personel ve teknik bulut altyapısı harcamaları için geri ödemesiz hibe programı.",
            "keywords": ["yapay zeka", "ar-ge", "algoritma", "yazılım", "bulut"],
            "required_documents": [
                "TEYDEB PRODİS Proje Başvuru Formu",
                "Teknik Ar-Ge Yenilikçilik Dokümanı",
                "Ar-Ge personel özgeçmişleri ve SGK dökümleri",
            ],
            "disclaimer": _DEFAULT_DISCLAIMER,
        },
    ]
    return _load_json_data("grants.json", fallback_grants)


def _get_corporates() -> List[Dict[str, Any]]:
    return _load_json_data("corporates.json", _BUILTIN_CORPORATES)


def _contains_forbidden_support_terms(text: str) -> bool:
    """Destek / banka metinlerinde yasaklı banka adı veya partnerlik/SPK ifadesi tarar."""
    low = (text or "").lower()
    return any(re.search(pattern, low) for pattern in _FORBIDDEN_BANK_PATTERNS)


# LLM çıktısı denetimi: motorun vermediği rakamlar ve doğrulanamayan iddialar reddedilir
_NUMBER_RE = re.compile(r"\d+(?:[.,]\d+)*")
_UNVERIFIED_CLAIM_RE = re.compile(
    r"(imzala|anlaşma yap|anlaşmamız|anlaşmalı|iş birliği yaptı|iş birliğimiz|müşterimiz oldu|"
    r"birlikte çalışıyoruz|garanti ed|garanti veriyor|kesin onay|onaylandı|partner)",
    re.IGNORECASE,
)


def _numbers_in(text: str) -> set:
    return {n.strip(".,") for n in _NUMBER_RE.findall(text or "")}


def _llm_text_is_safe(text: str, allowed_numbers: Optional[set] = None) -> bool:
    """LLM metni yalnızca izin verilen rakamları içeriyorsa ve doğrulanamayan iddia yoksa güvenlidir."""
    if not text:
        return False
    if _UNVERIFIED_CLAIM_RE.search(text):
        return False
    return _numbers_in(text) <= (allowed_numbers or set())


def _extract_json_block(text: str) -> Optional[Any]:
    """LLM çıktısından temiz JSON bloğunu çıkarır."""
    if not text:
        return None
    cleaned = text.strip()
    # Markdown code fence temizle
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    try:
        return json.loads(cleaned)
    except Exception:
        # İlk { veya [ ile son } veya ] arasını dene
        for start_ch, end_ch in (("{", "}"), ("[", "]")):
            s_idx = cleaned.find(start_ch)
            e_idx = cleaned.rfind(end_ch)
            if s_idx != -1 and e_idx > s_idx:
                try:
                    return json.loads(cleaned[s_idx : e_idx + 1])
                except Exception:
                    continue
    return None


def _llm_enabled() -> bool:
    """PIST_DISABLE_LLM=1 ise LLM çağrısını tamamen kapatır; aksi halde API anahtarı varlığını kontrol eder."""
    if (os.getenv("PIST_DISABLE_LLM") or "").strip().lower() in ("1", "true", "yes"):
        return False
    return bool((os.getenv("GEMINI_API_KEY") or "").strip() or (os.getenv("OPENAI_API_KEY") or "").strip())


async def _call_llm_json(system_prompt: str, user_prompt: str) -> Optional[Any]:
    """
    .env içindeki GEMINI_API_KEY veya OPENAI_API_KEY ile 5 saniye timeout'lu JSON yanıtı ister.
    PIST_DISABLE_LLM=1 ise, anahtar yoksa, timeout olursa veya hata çıkarsa None döner (çağıran fallback'e geçer).
    """
    if not _llm_enabled():
        return None

    # KVKK savunma katmanı: hangi çağrı gelirse gelsin, dışarı çıkan metinde IBAN/TCKN/VKN/kart/e-posta/telefon olmaz.
    system_prompt = mask_structured(system_prompt)
    user_prompt = mask_structured(user_prompt)

    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    openai_key = (os.getenv("OPENAI_API_KEY") or "").strip()

    timeout = httpx.Timeout(_LLM_TIMEOUT_SECONDS, connect=3.0)

    async def _invoke() -> Optional[Any]:
        async with httpx.AsyncClient(timeout=timeout) as client:
            if gemini_key:
                model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
                payload = {
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                    "generationConfig": {
                        "temperature": 0.2,
                        "responseMimeType": "application/json",
                    },
                }
                resp = await client.post(url, headers={"x-goog-api-key": gemini_key}, json=payload)
                resp.raise_for_status()
                body = resp.json()
                candidates = body.get("candidates") or []
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts") or []
                    if parts and "text" in parts[0]:
                        return _extract_json_block(parts[0]["text"])
                return None

            if openai_key:
                model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
                url = "https://api.openai.com/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {openai_key}",
                    "Content-Type": "application/json",
                }
                payload = {
                    "model": model,
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                }
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                body = resp.json()
                choices = body.get("choices") or []
                if choices:
                    content = choices[0].get("message", {}).get("content", "")
                    return _extract_json_block(content)
                return None
        return None

    try:
        return await asyncio.wait_for(_invoke(), timeout=_LLM_TIMEOUT_SECONDS)
    except Exception:
        return None


# ---------------------------------------------------------------------------
# 1. İŞLEM SINIFLANDIRICI: classify_transactions
# ---------------------------------------------------------------------------
def _detect_currency_exposure(desc_norm: str) -> str:
    """Döviz maruziyetini kesin kural setiyle belirler."""
    if any(kw in desc_norm for kw in _USD_KEYWORDS):
        return "USD"
    return "TRY"


def _is_investment_inflow(desc_norm: str) -> bool:
    """Pozitif satırın yatırım / sermaye / fonlama / hibe / ortak / kredi girişi olup olmadığını kontrol eder.

    Kelime bazlı çalışır: "EVCIL", "ORTAKOY", "TELEFON" gibi kelimeler yanlışlıkla yakalanmaz.
    """
    tokens = re.findall(r"[A-Z0-9]+", desc_norm)
    if any(t in _INVESTMENT_EXACT for t in tokens):
        return True
    if any(t.startswith(p) for t in tokens for p in _INVESTMENT_PREFIXES):
        return True
    return any(ph in desc_norm for ph in _INVESTMENT_PHRASES)


def _deterministic_classify_single(
    desc: str,
    direction: str,
) -> Tuple[str, str, bool, str]:
    """
    Tek bir işlem açıklaması için deterministik:
    (category, currency_exposure, is_recurring, vendor_group) döner.
    """
    desc_norm = _normalize_tr(desc)
    currency = _detect_currency_exposure(desc_norm)

    if direction == "in":
        # KRİTİK KURAL: Yatırım / sermaye / fonlama / hibe / ortak girişleri ASLA musteri_geliri olmaz!
        if _is_investment_inflow(desc_norm):
            return ("yatirim_fonlama", "TRY", False, "Yatırım / Sermaye Fonlaması")

        # Müşteri geliri tedarikçi/müşteri grubu tespiti
        if "NOVA PERAKENDE" in desc_norm:
            vendor = "Nova Perakende A.Ş."
        elif "MODA EXPRESS" in desc_norm:
            vendor = "Moda Express E-Ticaret"
        elif "ATLAS LOJISTIK" in desc_norm:
            vendor = "Atlas Lojistik"
        elif "TRENDYOL" in desc_norm:
            vendor = "Trendyol Marketplace"
        elif "HEPSIBURADA" in desc_norm:
            vendor = "D-Market Hepsiburada"
        elif "GETIR" in desc_norm:
            vendor = "Getir Perakende"
        else:
            words = [w for w in desc.strip().split() if len(w) > 1]
            vendor = " ".join(words[:2]) if words else "Müşteri Tahsilatı"

        is_rec = any(
            k in desc_norm
            for k in ("FATURA", "TAHSILAT", "ABONELIK", "SOZLESME", "PERAKENDE", "E-TICARET", "LOJISTIK", "B2B")
        )
        return ("musteri_geliri", "TRY", is_rec, vendor)

    # Gider (out) sınıflandırması
    if any(k in desc_norm for k in ("MAAS", "BORDRO", "UCRET", "HUZUR HAKKI", "PERSONEL ODEME")):
        return ("maas", "TRY", True, "Bordrolu Ekip")

    if any(k in desc_norm for k in ("SGK", "SOSYAL GUVENLIK", "GIB", "MUHTASAR", "KDV", "VERGI", "STOPAJ")):
        vendor = "SGK" if "SGK" in desc_norm else "Gelir İdaresi Başkanlığı"
        return ("sgk_vergi", "TRY", True, vendor)

    if any(
        k in desc_norm
        for k in (
            "AWS",
            "AMAZON WEB",
            "OPENAI",
            "VERCEL",
            "GOOGLE CLOUD",
            "GCP",
            "GITHUB",
            "ANTHROPIC",
            "CLAUDE",
            "CLOUDFLARE",
            "HUGGING",
            "SUPABASE",
            "DATADOG",
        )
    ):
        if "AWS" in desc_norm or "AMAZON" in desc_norm:
            vendor = "Amazon Web Services"
        elif "OPENAI" in desc_norm:
            vendor = "OpenAI API"
        elif "VERCEL" in desc_norm:
            vendor = "Vercel"
        elif "GITHUB" in desc_norm:
            vendor = "GitHub"
        elif "GOOGLE" in desc_norm or "GCP" in desc_norm:
            vendor = "Google Cloud"
        elif "ANTHROPIC" in desc_norm or "CLAUDE" in desc_norm:
            vendor = "Anthropic"
        else:
            vendor = "Bulut & AI Altyapısı"
        return ("bulut_ai", "USD", True, vendor)

    if any(
        k in desc_norm
        for k in ("FIGMA", "LINEAR", "NOTION", "SLACK", "ZOOM", "HUBSPOT", "JIRA", "ATLASSIAN", "SENTRY", "STRIPE", "SAAS")
    ):
        if "FIGMA" in desc_norm:
            vendor = "Figma"
        elif "LINEAR" in desc_norm:
            vendor = "Linear"
        elif "NOTION" in desc_norm:
            vendor = "Notion"
        elif "SLACK" in desc_norm:
            vendor = "Slack"
        elif "STRIPE" in desc_norm:
            vendor = "Stripe"
        else:
            vendor = "SaaS Abonelik"
        return ("abonelik", currency, True, vendor)

    if any(k in desc_norm for k in ("KIRA", "TEKNOPARK", "TEKNOKENT", "KOLEKTIF", "WORKINTON", "OFIS")):
        return ("kira_ofis", "TRY", True, "Teknopark / Ofis")

    # Diğer giderler
    if "SMMM" in desc_norm or "MUSAVIR" in desc_norm:
        vendor = "Mali Müşavirlik"
        is_rec = True
    elif "TURKCELL" in desc_norm or "INTERNET" in desc_norm or "TELEKOM" in desc_norm:
        vendor = "Kurumsal İletişim"
        is_rec = True
    elif "MULTINET" in desc_norm or "SODEXO" in desc_norm or "YEMEK" in desc_norm:
        vendor = "Ekip Yemek Kartı"
        is_rec = True
    else:
        words = [w for w in desc.strip().split() if len(w) > 1]
        vendor = " ".join(words[:2]) if words else "Diğer Gider"
        is_rec = False

    return ("diger", currency, is_rec, vendor)


def _parse_csv_rows(csv_text: str) -> List[Dict[str, Any]]:
    """CSV metnini satır sözlüklerine dönüştürür (virgül ve noktalı virgül destekli)."""
    cleaned = (csv_text or "").strip().lstrip("\ufeff")
    if not cleaned:
        return []

    first_line = cleaned.splitlines()[0]
    delimiter = ";" if first_line.count(";") > first_line.count(",") else ","

    reader = csv.DictReader(io.StringIO(cleaned), delimiter=delimiter)
    parsed: List[Dict[str, Any]] = []
    idx = 1

    for row in reader:
        if not row:
            continue
        clean_row = {
            _normalize_tr(k).strip().lower(): (v.strip() if isinstance(v, str) else "")
            for k, v in row.items()
            if k is not None
        }
        row_id = clean_row.get("id") or f"txn_{idx:02d}"
        date_str = (clean_row.get("tarih") or clean_row.get("date") or "").strip()
        desc = clean_row.get("aciklama") or clean_row.get("description") or "İşlem"
        raw_amount = _parse_amount(clean_row.get("tutar") or clean_row.get("amount"))
        if not date_str or not re.match(r"^\d{4}-\d{2}-\d{2}", date_str) or raw_amount is None:
            idx += 1
            continue
        balance = _parse_amount(clean_row.get("bakiye") or clean_row.get("balance"))

        direction = "in" if raw_amount > 0 else "out"
        parsed.append(
            {
                "id": row_id,
                "date": date_str[:10],
                "description": desc,
                "amount": abs(raw_amount),
                "balance": balance,
                "direction": direction,
            }
        )
        idx += 1

    return parsed


async def classify_transactions(csv_text: str) -> List[Dict[str, Any]]:
    """
    Banka ekstresi CSV satırlarını sınıflandırır.
    - Kategoriler: maas | sgk_vergi | bulut_ai | abonelik | kira_ofis | musteri_geliri | yatirim_fonlama | diger
    - Yatırım / sermaye / fon / hibe / ortak pozitif satırları KESİNLİKLE yatirim_fonlama (is_recurring=False).
    - AWS, OPENAI, VERCEL, FIGMA, NOTION, LINEAR, GOOGLE CLOUD, STRIPE, GITHUB -> currency_exposure="USD".
    - API anahtarı varsa 5 sn timeout ile benzersiz açıklamaları LLM'e sınıflatır; hata/timeout'ta fallback kullanır.
    """
    raw_rows = _parse_csv_rows(csv_text)
    if not raw_rows:
        return []

    # Benzersiz (direction, description) çiftleri üzerinden opsiyonel LLM zenginleştirmesi
    llm_map: Dict[Tuple[str, str], Dict[str, Any]] = {}
    unique_pairs = list({(r["direction"], r["description"]) for r in raw_rows})

    if unique_pairs and _llm_enabled():
        system_prompt = (
            "Sen bir Türk startup finansal işlem sınıflandırıcısısın. "
            "Sadece geçerli JSON döndür. Asla sayısal hesaplama yapma.\n"
            "Geçerli kategoriler: maas, sgk_vergi, bulut_ai, abonelik, kira_ofis, "
            "musteri_geliri, yatirim_fonlama, diger.\n"
            "KRİTİK KURAL: Yatırım, sermaye, fon, hibe veya ortak girişleri ASLA musteri_geliri olamaz; "
            "her zaman yatirim_fonlama ve is_recurring=false olmalıdır.\n"
            "Döviz kuralı: AWS, OpenAI, Vercel, Figma, Notion, Linear, Google Cloud, Stripe, GitHub "
            "için currency_exposure='USD', diğerleri 'TRY'."
        )
        # KVKK: LLM'e yalnızca maskelenmiş açıklama gider; yanıt orijinal satırlara geri eşlenir.
        masked_to_originals: Dict[Tuple[str, str], List[str]] = {}
        for d, desc in unique_pairs:
            masked_to_originals.setdefault((d, mask_pii(desc)), []).append(desc)
        items_payload = [
            {"direction": d, "description": m} for d, m in list(masked_to_originals)[:40]
        ]
        user_prompt = (
            "Aşağıdaki banka ekstresi açıklamalarını sınıflandır ve "
            '{"items": [{"description": "...", "direction": "in|out", "category": "...", '
            '"currency_exposure": "TRY|USD", "is_recurring": true|false, "vendor_group": "..."}]} '
            f"formatında JSON döndür:\n{json.dumps(items_payload, ensure_ascii=False)}"
        )
        llm_res = await _call_llm_json(system_prompt, user_prompt)
        if isinstance(llm_res, dict) and isinstance(llm_res.get("items"), list):
            for entry in llm_res["items"]:
                if isinstance(entry, dict) and entry.get("description"):
                    key = (str(entry.get("direction", "out")), str(entry["description"]))
                    for original in masked_to_originals.get(key, [key[1]]):
                        llm_map[(key[0], original)] = entry

    classified: List[Dict[str, Any]] = []
    for row in raw_rows:
        desc = row["description"]
        direction = row["direction"]
        desc_norm = _normalize_tr(desc)

        det_cat, det_curr, det_rec, det_vendor = _deterministic_classify_single(desc, direction)
        llm_entry = llm_map.get((direction, desc))

        if llm_entry:
            cat = str(llm_entry.get("category", det_cat)).strip()
            if cat not in VALID_CATEGORIES:
                cat = det_cat
            curr = str(llm_entry.get("currency_exposure", det_curr)).strip().upper()
            if curr not in ("TRY", "USD"):
                curr = det_curr
            is_rec = bool(llm_entry.get("is_recurring", det_rec))
            vendor = str(llm_entry.get("vendor_group") or det_vendor).strip()
        else:
            cat, curr, is_rec, vendor = det_cat, det_curr, det_rec, det_vendor

        # --- SERT DETERMINİSTİK KORUMA KATMANI (LLM HALÜSİNASYONUNA KARŞI) ---
        if direction == "in":
            if _is_investment_inflow(desc_norm):
                cat = "yatirim_fonlama"
                is_rec = False
            elif cat not in ("musteri_geliri", "yatirim_fonlama"):
                cat = "musteri_geliri"
            if cat == "yatirim_fonlama":
                is_rec = False
        else:
            if cat in ("musteri_geliri", "yatirim_fonlama"):
                cat = det_cat
            # SGK / Vergi her zaman doğru yakalansın (Kurumsal Vitrin hijyen rozeti için şart)
            if det_cat in ("sgk_vergi", "maas", "bulut_ai", "kira_ofis"):
                cat = det_cat
                is_rec = True

        # Döviz maruziyeti sert kuralı
        if _detect_currency_exposure(desc_norm) == "USD":
            curr = "USD"
        elif direction == "in":
            curr = "TRY"

        classified.append(
            {
                "id": row["id"],
                "date": row["date"],
                "description": desc,
                "amount": round(float(row["amount"]), 2),
                "balance": round(float(row["balance"]), 2) if row["balance"] is not None else None,
                "direction": direction,
                "category": cat,
                "currency_exposure": curr,
                "is_recurring": is_rec,
                "vendor_group": vendor,
            }
        )

    return classified


# ---------------------------------------------------------------------------
# 2. DESTEK VE KURUMSAL EŞLEŞTİRME: match_radar_and_grants
# ---------------------------------------------------------------------------
def _score_keywords(text_norm: str, keywords: List[str]) -> int:
    score = 0
    for kw in keywords:
        kw_norm = _normalize_tr(kw)
        if kw_norm and kw_norm in text_norm:
            score += 2
    return score


def _build_support_fit_reason(grant: Dict[str, Any], runway_months: float, product_description: str) -> Tuple[str, str, bool]:
    """Runway süresine ve ürün profiline göre 1 cümlelik fit_reason üretir."""
    timeline_m = float(grant.get("estimated_timeline_months", 2.0))
    timeline_lbl = grant.get("estimated_timeline_label", f"~{timeline_m:.1f} ay")
    g_type = grant.get("type", "hibe")
    rw_str = _format_decimal_tr(runway_months, 1)

    if timeline_m <= max(0.75, runway_months * 0.45):
        fits = True
        urgency = "Açığına yetişir"
        if g_type == "kredi":
            reason = (
                f"{timeline_lbl} sonuçlanma süresiyle {rw_str} aylık nakit ömrüne rahatça yetişir "
                f"ve yaklaşan nakit açığını kapatmak için en hızlı köprü finansmanıdır."
            )
        elif g_type == "vergi_istisnasi":
            reason = (
                f"{timeline_lbl} içinde devreye girerek {rw_str} aylık nakit ömrünü "
                f"bordro ve SGK maliyetlerini kalıcı düşürerek doğrudan uzatır."
            )
        else:
            reason = (
                f"{timeline_lbl} süreciyle {rw_str} aylık nakit ömrüne yetişir ve "
                f"ürün geliştirme giderlerine sulandırmasız destek sağlar."
            )
    elif timeline_m <= runway_months:
        fits = True
        urgency = "Sınırda yetişir — paralel başlat"
        reason = (
            f"{timeline_lbl} değerlendirme süresi {rw_str} aylık nakit ömrüne sınırda yetişir; "
            f"hızlı köprü finansmanıyla eş zamanlı başlatılması önerilir."
        )
    else:
        fits = False
        urgency = "Açık sonrası için — orta vadeli"
        reason = (
            f"{timeline_lbl} süresi {rw_str} aylık mevcut nakit ömrünü aşabilir; "
            f"önce köprü nakit çözülüp büyüme aşaması için paralel planlanmalıdır."
        )

    return reason, urgency, fits


def _build_corporate_match_reason(corp: Dict[str, Any], product_description: str) -> str:
    """Ürün tanımını kurumsalın açık veri sinyaline bağlayan gerekçe üretir."""
    prod_clean = (product_description or "").strip()
    company = corp.get("company_name", "Kurumsal alıcı")
    industry = corp.get("industry", "kurumsal operasyonlar")
    signal_type = corp.get("signal_type", "Açık Veri Sinyali")

    if prod_clean:
        short_prod = prod_clean[:110].rstrip(". ")
        return (
            f"'{short_prod}' odaklı çözümünüz, {company} bünyesinde {signal_type.lower()} ile öne çıkan "
            f"{industry.lower()} otomasyon ihtiyacıyla doğrudan örtüşüyor."
        )
    return (
        f"B2B teknoloji çözümünüz, {company} tarafında kamuya açık sinyallerle tespit edilen "
        f"{industry.lower()} dijitalleşme öncelikleriyle yüksek uyum gösteriyor."
    )


async def match_radar_and_grants(
    product_description: str,
    runway_months: float,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    data/grants.json ve data/corporates.json dosyalarını okur.
    Ürün tanımı ve runway_months değerine göre en uygun 3 destek ve en uygun 3–4 kurumsal eşleşmesini döner.
    """
    grants = _get_grants()
    corporates = _get_corporates()
    prod_norm = _normalize_tr(product_description or "")

    # 1. Destekleri skorla (ürün uyumu + runway aciliyeti)
    scored_grants: List[Tuple[float, Dict[str, Any]]] = []
    for g in grants:
        kw_score = _score_keywords(prod_norm, g.get("keywords") or [])
        timeline_m = float(g.get("estimated_timeline_months", 2.5))
        # Runway kısaysa hızlı kapanan desteklere güçlü öncelik ver
        urgency_bonus = 0.0
        if runway_months < 5.5:
            if timeline_m <= 1.0:
                urgency_bonus = 8.0
            elif timeline_m <= 2.6:
                urgency_bonus = 5.0
            elif timeline_m <= 3.6:
                urgency_bonus = 3.5
            else:
                urgency_bonus = 1.0
        else:
            # Konforlu runway'de hibe ve vergi istisnalarına öncelik
            if g.get("type") in ("hibe", "vergi_istisnasi"):
                urgency_bonus = 5.0
            else:
                urgency_bonus = 2.0

        # Çekirdek 3'lü (Köprü Kredisi, KOSGEB, TÜBİTAK) için dengeli taban öncelik
        core_bonus = 1.5 if g.get("id") in ("supp_bank_bridge", "supp_kosgeb_adv", "supp_tubitak_1507") else 0.0
        total_score = kw_score + urgency_bonus + core_bonus
        scored_grants.append((total_score, g))

    scored_grants.sort(key=lambda item: (-item[0], float(item[1].get("estimated_timeline_months", 99.0))))

    # Çeşitlilik dengesi: runway >= 1.5 ay iken 2 ayrı kredi yerine 1 köprü kredisi + 2 hibe/vergi istisnası seç
    top_grants_raw: List[Dict[str, Any]] = []
    credit_count = 0
    for _, g in scored_grants:
        if len(top_grants_raw) >= 3:
            break
        if runway_months >= 1.5 and g.get("type") == "kredi" and credit_count >= 1:
            continue
        top_grants_raw.append(g)
        if g.get("type") == "kredi":
            credit_count += 1
    if len(top_grants_raw) < 3:
        for _, g in scored_grants:
            if g not in top_grants_raw and len(top_grants_raw) < 3:
                top_grants_raw.append(g)

    matched_grants: List[Dict[str, Any]] = []
    for g in top_grants_raw:
        fit_reason, urgency_fit, fits_runway = _build_support_fit_reason(g, runway_months, product_description)
        item = dict(g)
        item["fit_reason"] = fit_reason
        item["urgency_fit"] = urgency_fit
        item["fits_runway"] = fits_runway
        item.setdefault("disclaimer", _DEFAULT_DISCLAIMER)
        matched_grants.append(item)

    # 2. Kurumsalları skorla (ürün uyumu)
    scored_corps: List[Tuple[float, Dict[str, Any]]] = []
    for idx, c in enumerate(corporates):
        kw_score = _score_keywords(prod_norm, c.get("keywords") or [])
        sig_score = _score_keywords(prod_norm, (c.get("signal_summary") or "").split()[:12])
        scored_corps.append((kw_score + sig_score * 0.25 - idx * 0.01, c))

    scored_corps.sort(key=lambda item: -item[0])
    top_corps_raw = [c for _, c in scored_corps[:4]]

    matched_corps: List[Dict[str, Any]] = []
    for c in top_corps_raw:
        item = dict(c)
        item["match_reason"] = _build_corporate_match_reason(c, product_description)
        item["signal_source"] = c.get("signal_source") or c.get("source") or "Kamuya Açık Veri / Elle Derlenen Demo Kaynağı"
        item["decision_maker_role"] = c.get("decision_maker_role") or c.get("contact_role_target") or "Dijital Dönüşüm Direktörü"
        item["contact_role_target"] = item["decision_maker_role"]
        matched_corps.append(item)

    # 3. Opsiyonel LLM ile fit_reason ve match_reason ifadelerini tek çağrıda kişiselleştir (5 sn timeout)
    if _llm_enabled() and (product_description or "").strip():
        system_prompt = (
            "Sen erken aşama startup'lar için B2B kurumsal eşleştirme uzmanısın. "
            "Sadece geçerli JSON döndür. Türkçe, kısa, net ve abartısız yaz.\n"
            "Her kurumsal için ürünün, o şirketin VERİLEN sinyaline neden uyduğunu tek cümleyle yaz.\n"
            "YASAK: Rakam, yüzde, tutar, tarih yazma. Sinyalde olmayan bilgi, anlaşma, pilot veya "
            "iş birliği iddiası uydurma."
        )
        user_prompt = json.dumps(
            {
                "product_description": product_description,
                "corporates": [
                    {
                        "id": c["id"],
                        "company_name": c["company_name"],
                        "signal_summary": c.get("signal_summary"),
                    }
                    for c in matched_corps
                ],
                "expected_output": {
                    "corporate_match_reasons": {"<corp_id>": "1 cümlelik sinyal + ürün uyumu gerekçesi"},
                },
            },
            ensure_ascii=False,
        )
        llm_res = await _call_llm_json(system_prompt, user_prompt)
        # Not: Destek gerekçeleri (fit_reason) bilerek LLM'e yazdırılmaz; süre/runway karşılaştırması
        # deterministik şablonda kalır, böylece metin ile rozet asla çelişmez.
        if isinstance(llm_res, dict):
            c_reasons = llm_res.get("corporate_match_reasons") or {}
            if isinstance(c_reasons, dict):
                for c in matched_corps:
                    candidate = c_reasons.get(c["id"])
                    if isinstance(candidate, str) and len(candidate.strip()) >= 20 and _llm_text_is_safe(candidate):
                        c["match_reason"] = candidate.strip()

    return matched_grants, matched_corps


# ---------------------------------------------------------------------------
# 3. KURUMSAL SATIŞ MESAJI: generate_sales_message (DEMO FİNAL VURUŞU)
# ---------------------------------------------------------------------------
def _resolve_corporate(corporate: Dict[str, Any]) -> Dict[str, Any]:
    """Eksik corporate dict'ini (örn. sadece {'id': 'corp_garanti'}) corporates.json ile zenginleştirir."""
    corps = _get_corporates()
    corp_id = (corporate or {}).get("id")
    company_name = (corporate or {}).get("company_name")

    base: Dict[str, Any] = {}
    if corp_id:
        for c in corps:
            if c.get("id") == corp_id:
                base = dict(c)
                break
    if not base and company_name:
        target_norm = _normalize_tr(company_name)
        for c in corps:
            if _normalize_tr(c.get("company_name", "")) == target_norm:
                base = dict(c)
                break

    merged = dict(base)
    for k, v in (corporate or {}).items():
        if v is not None and v != "":
            merged[k] = v

    merged.setdefault("id", corp_id or "corp_custom")
    merged.setdefault("company_name", "Kurumsal Alıcı")
    merged.setdefault("industry", "Dijital Operasyonlar")
    merged.setdefault("signal_type", "Açık Veri İhtiyaç Sinyali")
    merged.setdefault(
        "signal_summary",
        "Müşteri operasyonları ve destek süreçlerinde yapay zekâ tabanlı otomasyon odağı",
    )
    merged.setdefault("signal_source", "Kamuya Açık Veri / Elle Derlenen Demo Kaynağı")
    role = merged.get("decision_maker_role") or merged.get("contact_role_target") or "Dijital Dönüşüm Direktörü"
    merged["decision_maker_role"] = role
    merged["contact_role_target"] = role
    return merged


def _build_template_sales_message(
    product_description: str,
    corp: Dict[str, Any],
    regular_sgk_tax: Optional[bool] = None,
) -> Dict[str, Any]:
    """Deterministik, profesyonel, 4–5 cümlelik Türkçe B2B satış mesajı üretir."""
    company_name = corp["company_name"]
    signal_summary = corp["signal_summary"]
    signal_source = corp["signal_source"]
    role = corp["decision_maker_role"]

    prod = (product_description or "").strip()
    if not prod:
        prod = "B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ destek asistanı geliştiriyoruz"
    prod_sentence = prod.rstrip(".")

    hygiene_clause = (
        " ve ekstrede görülen düzenli SGK/vergi ödeme disipliniyle kurumsal tedarik değerlendirmesine hazır çalışıyoruz."
        if regular_sgk_tax is True
        else "; talep etmeniz halinde kurumsal tedarik değerlendirmesi için finansal hijyen özetimizi paylaşabiliriz."
    )

    subject = f"{company_name} — {corp.get('industry', 'Operasyon')} Süreçleri İçin Pilot Önerisi"
    message = (
        f"Merhaba,\n\n"
        f"{company_name} bünyesinde kamuya açık kaynaklardan takip ettiğimiz '{signal_summary}' odağınız dikkatimizi çekti. "
        f"Biz de tam bu alanda {prod_sentence}. "
        f"Tekrar eden destek taleplerini hızla çözümleyerek ekip yükünü azaltmayı hedefliyoruz{hygiene_clause} "
        f"Uygun görürseniz {role} ekibinizle 15 dakikalık kısa bir demo görüşmesinde somut bir pilot senaryosunu paylaşmak isteriz.\n\n"
        f"Saygılarımızla,\n"
        f"Kurucu Ekip"
    )

    cta_note = "Onayınız olmadan hiçbir mesaj gönderilmez; kopyalayıp kendi kanalınızdan iletebilirsiniz."

    return {
        "subject": subject,
        "message": message,
        "signal_used": f"{signal_summary} ({signal_source})",
        "decision_maker_role": role,
        "target_role": role,
        "cta_note": cta_note,
        "disclaimer": "Pist mesajı siz onaylamadan otomatik göndermez; prototip taslağıdır ve gerçek satın alma niyeti ifade etmez.",
    }


async def generate_sales_message(
    product_description: str,
    corporate: Dict[str, Any],
    metrics: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Seçilen kurumsalın açık veri sinyaline doğrudan atıf yapan, kısa (4–5 cümle),
    abartısız, profesyonel Türkçe B2B satış mesajı üretir.
    Gizlilik kuralı: Ham runway veya nakit açığı bilgisi ASLA mesaja yazılmaz.
    """
    corp = _resolve_corporate(corporate or {})
    sgk_raw = (metrics or {}).get("regular_sgk_tax") if isinstance(metrics, dict) else None
    regular_sgk_tax = None if sgk_raw is None else bool(sgk_raw)
    fallback_result = _build_template_sales_message(product_description, corp, regular_sgk_tax=regular_sgk_tax)

    if not _llm_enabled():
        return fallback_result

    system_prompt = (
        "Sen deneyimli bir Türk B2B kurumsal satış yazarısın. Sadece geçerli JSON döndür.\n"
        "Kurallar:\n"
        "1. Mesaj tam 4–5 cümle, abartısız, saygılı ve profesyonel Türkçe olsun.\n"
        "2. Seçilen şirketin kamuya açık sinyaline doğrudan ve somut atıf yap.\n"
        "3. Konu satırında şirket adı mutlaka geçsin.\n"
        "4. GİZLİLİK KURALI: Startup'ın nakit ömrünü (runway), nakit açığını veya banka bakiyesini ASLA yazma.\n"
        "5. Anlaşmalı partner veya garanti iddiası yapma.\n"
        "6. Rakam, yüzde, istatistik, müşteri adı veya başarı hikâyesi UYDURMA; yalnızca verilen sinyale dayan. "
        "Tek izinli rakam: '15 dakikalık görüşme'."
    )
    user_prompt = json.dumps(
        {
            "product_description": product_description
            or "B2B şirketler için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ asistanı.",
            "company_name": corp["company_name"],
            "industry": corp["industry"],
            "signal_type": corp["signal_type"],
            "signal_summary": corp["signal_summary"],
            "decision_maker_role": corp["decision_maker_role"],
            "financial_hygiene_verified": regular_sgk_tax is True,
            "output_schema": {
                "subject": "Konu satırı (şirket adını içermeli)",
                "message": "4-5 cümlelik profesyonel Türkçe e-posta / LinkedIn mesajı",
            },
        },
        ensure_ascii=False,
    )

    llm_res = await _call_llm_json(system_prompt, user_prompt)
    if isinstance(llm_res, dict):
        subj = str(llm_res.get("subject") or "").strip()
        msg = str(llm_res.get("message") or "").strip()
        # Gizlilik ve kalite kontrolü: runway / nakit açığı sızıntısını engelle
        leaked_sensitive = any(
            bad in msg.lower() for bad in ("runway", "nakit açığı", "nakit ömrü", "paramız bit", "iflas")
        )
        # Uydurma rakam/iddia denetimi: tek izinli rakam "15 dakikalık görüşme"
        if (
            len(subj) >= 10
            and len(msg) >= 80
            and corp["company_name"].lower() in subj.lower()
            and not leaked_sensitive
            and _llm_text_is_safe(msg, {"15"})
            and _llm_text_is_safe(subj, set())
        ):
            fallback_result["subject"] = subj
            fallback_result["message"] = msg

    return fallback_result


# ---------------------------------------------------------------------------
# 4. BAŞVURU HAZIRLIK DOSYASI: generate_application_package (DESTEK/BANKA AKSİYONU)
# ---------------------------------------------------------------------------
def _resolve_support(support_item: Dict[str, Any]) -> Dict[str, Any]:
    """Eksik support_item dict'ini (örn. sadece {'id': 'supp_bank_bridge'}) grants.json ile zenginleştirir."""
    grants = _get_grants()
    supp_id = (support_item or {}).get("id")
    supp_name = (support_item or {}).get("name")

    base: Dict[str, Any] = {}
    if supp_id:
        for g in grants:
            if g.get("id") == supp_id:
                base = dict(g)
                break
    if not base and supp_name:
        target_norm = _normalize_tr(supp_name)
        for g in grants:
            if _normalize_tr(g.get("name", "")) == target_norm:
                base = dict(g)
                break
    if not base and supp_id == "supp_internal_levers":
        base = {
            "id": "supp_internal_levers",
            "name": "İç Nakit Kaldıraçları (Tahsilat & Gider Dengeleme)",
            "type": "internal",
            "provider": "Şirket İçi Operasyon",
            "estimated_timeline_label": "1–2 hafta",
            "max_amount_label": "Borçsuz / %0 Faiz",
            "requires_kvkk_consent": False,
            "required_documents": [
                "Vadesi yaklaşan B2B faturaların listesi ve erken tahsilat planı",
                "Yıllık peşin ödeme indirimi sunulabilecek mevcut müşteri listesi",
                "Son 90 günde kullanılmayan SaaS/bulut aboneliklerinin gözden geçirilmesi",
            ],
            "disclaimer": "Karar destek amaçlı iç operasyonel kontrol listesidir; finansal tavsiye değildir.",
        }
    # Bilinmeyen id'de sessizce başka bir programa (örn. köprü kredisi) düşülmez.

    merged = dict(base)
    for k, v in (support_item or {}).items():
        if v is not None and v != "":
            merged[k] = v

    merged.setdefault("id", supp_id or "supp_custom")
    merged.setdefault("name", "Seçilen Destek Programı")
    merged.setdefault("type", "hibe")
    merged.setdefault("provider", "Program yürütücüsü")
    merged.setdefault("estimated_timeline_label", "Program takvimine göre")
    merged.setdefault("max_amount_label", "Program kriterlerine göre")
    merged.setdefault("requires_kvkk_consent", merged.get("type") in ("kredi", "credit"))
    merged.setdefault("disclaimer", _DEFAULT_DISCLAIMER)
    return merged


def _build_financial_snapshot(metrics: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Deterministik motor metriklerinden standart finansal özet sözlüğü oluşturur."""
    m = dict(_DEFAULT_DEMO_METRICS)
    if isinstance(metrics, dict) and metrics:
        for key in (
            "current_balance",
            "monthly_revenue",
            "monthly_burn",
            "net_monthly_burn",
            "usd_expense_ratio",
            "runway_months",
            "cash_gap_date",
            "cash_gap_amount",
            "regular_sgk_tax",
        ):
            if metrics.get(key) is not None:
                m[key] = metrics[key]
        if metrics.get("sgk_regular") is not None and m.get("regular_sgk_tax") is None:
            m["regular_sgk_tax"] = metrics["sgk_regular"]

    is_cash_positive = bool(isinstance(metrics, dict) and metrics.get("is_cash_positive"))
    if is_cash_positive and (metrics.get("runway_months") is None):
        runway_str = "Nakit-pozitif (∞)"
    else:
        runway_val = float(m["runway_months"])
        runway_str = f"{_format_decimal_tr(runway_val, 1)} Ay"
    gap_date = (
        "180+ gün güvenli"
        if (isinstance(metrics, dict) and metrics and metrics.get("cash_gap_date") is None)
        else (m.get("cash_gap_date") or "180+ gün güvenli")
    )
    gap_amount = float(m.get("cash_gap_amount") or 0.0)
    monthly_rev = float(m.get("monthly_revenue") or 0.0)
    monthly_burn = float(m.get("monthly_burn") or 0.0)
    net_burn = float(m.get("net_monthly_burn") or 0.0)
    current_bal = float(m.get("current_balance") or 0.0)
    usd_ratio = float(m.get("usd_expense_ratio") or 0.0)
    # True / False / None (bilinmiyor). Bilinmiyorsa iddia yok, belgeyle teyit önerilir.
    sgk_raw = m.get("regular_sgk_tax")
    regular_sgk = None if sgk_raw is None else bool(sgk_raw)

    return {
        "current_balance": _format_currency_tr(current_bal),
        "monthly_revenue": _format_currency_tr(monthly_rev),
        "monthly_burn": _format_currency_tr(monthly_burn),
        "net_monthly_burn": _format_currency_tr(net_burn),
        "usd_expense_ratio": f"%{_format_decimal_tr(usd_ratio * 100, 1)}",
        "runway_months": runway_str,
        "cash_gap_date": str(gap_date),
        "cash_gap_amount": _format_currency_tr(gap_amount),
        "hygiene_badge": (
            "Ekstrede Düzenli SGK & Vergi Ödemesi Görüldü"
            if regular_sgk is True
            else "SGK & Vergi Düzenliliği Belgeyle Teyit Edilecek"
        ),
        "regular_sgk_tax": (
            "Ekstrede düzenli ödeme görüldü (resmi belgeyle teyit edilmeli)"
            if regular_sgk is True
            else ("Düzensizlik var, ek doğrulama önerilir" if regular_sgk is False
                  else "SGK ve Vergi Borcu Yoktur yazısıyla teyit edilecek")
        ),
    }


def _build_template_application_package(
    product_description: str,
    supp: Dict[str, Any],
    snapshot: Dict[str, Any],
    has_metrics: bool = True,
) -> Dict[str, Any]:
    """Deterministik, mevzuata tam uyumlu Başvuru Hazırlık Dosyası üretir."""
    program_name = supp["name"]
    requires_kvkk = bool(supp.get("requires_kvkk_consent", False))
    timeline_lbl = supp.get("estimated_timeline_label") or supp.get("timeline") or "Yaklaşık 2–4 hafta"
    prod_clean = (product_description or "").strip() or (
        "B2B e-ticaret ve perakende şirketleri için yapay zekâ tabanlı otomasyon yazılımı"
    )

    required_docs = list(
        supp.get("required_documents")
        or [
            "Son 3 aylık banka hesap ekstresi ve nakit akışı projeksiyonu",
            "Güncel onaylı mizan ve gelir tablosu",
            "Ticaret Sicil Gazetesi, vergi levhası ve imza sirküleri",
            "SGK ve Vergi Borcu Yoktur Belgesi",
            "Pist Deterministik Finansal Özet Raporu",
        ]
    )

    if has_metrics:
        executive_summary = (
            f"Girişimimiz ({prod_clean.rstrip('.')}), son 3 aylık banka ekstresine göre aylık ortalama "
            f"{snapshot['monthly_revenue']} düzenli müşteri geliri ve {snapshot['net_monthly_burn']} net nakit yakımı ile "
            f"faaliyet göstermektedir. Mevcut {snapshot['current_balance']} kasa bakiyesiyle hesaplanan "
            f"{snapshot['runway_months']} nakit ömrü ve {snapshot['cash_gap_date']} tarihindeki "
            f"{snapshot['cash_gap_amount']} tutarındaki öngörülen nakit açığı dikkate alınarak {program_name} "
            f"({timeline_lbl}) kapsamında ön başvuru hazırlık dosyası oluşturulmuştur. "
            f"SGK ve vergi durumu: {snapshot['regular_sgk_tax']}."
        )
        summary_bullets = [
            f"Düzenli müşteri geliri ({snapshot['monthly_revenue']}/ay) ve net yakım ({snapshot['net_monthly_burn']}/ay) deterministik motorla hesaplandı.",
            f"Mevcut {snapshot['runway_months']} runway ve {snapshot['cash_gap_date']} tarihli {snapshot['cash_gap_amount']} nakit açığı gerekçelendirildi.",
            f"SGK ve vergi durumu: {snapshot['regular_sgk_tax']} (Döviz gider oranı: {snapshot['usd_expense_ratio']}).",
        ]
    else:
        # Metrik gelmediyse rakam yazılmaz; ekrandaki rakamlar motordan gelir, metinle çelişmez.
        executive_summary = (
            f"Girişimimiz ({prod_clean.rstrip('.')}), banka ekstresindeki düzenli müşteri tahsilatları ve "
            f"gider yapısı deterministik motorla analiz edilerek {program_name} ({timeline_lbl}) için "
            f"ön başvuru hazırlık dosyası oluşturulmuştur. Nakit ömrü ve öngörülen açık tarihi yukarıdaki "
            f"finansal özette yer almaktadır."
        )
        summary_bullets = [
            "Aylık müşteri geliri ve net nakit yakımı ekstreden deterministik motorla hesaplandı (yatırım girişleri hariç).",
            "Nakit ömrü ve öngörülen açık tarihi başvuru gerekçesine eklendi.",
            f"SGK ve vergi durumu: {snapshot['regular_sgk_tax']}.",
        ]
    if requires_kvkk:
        summary_bullets.append(
            "Girişimci bankacılığı değerlendirme formatına uygun hazırlandı; yalnızca açık KVKK onayınızla paylaşılır."
        )

    if requires_kvkk:
        next_step_note = (
            "KVKK açık rıza onay kutusunu işaretledikten sonra hazırlık dosyasını kopyalayıp "
            "tercih ettiğiniz girişimci bankacılığı ekibiyle kendi kanalınızdan paylaşabilirsiniz."
        )
        disclaimer = (
            "Girişimci bankacılığı ekipleri için tasarlanmış başvuru hazırlık formatıdır; "
            "herhangi bir kurumla iş birliği, onay garantisi veya yatırım tavsiyesi niteliği taşımaz."
        )
    else:
        next_step_note = (
            f"Gerekli evrak listesini tamamladıktan sonra {program_name} resmi başvuru portalı üzerinden "
            f"bu finansal özeti proje dosyanıza ekleyebilirsiniz."
        )
        disclaimer = supp.get("disclaimer") or _DEFAULT_DISCLAIMER

    return {
        "title": f"{program_name} — Başvuru Hazırlık Dosyası",
        "program_name": program_name,
        "executive_summary": executive_summary,
        "summary_bullets": summary_bullets,
        "financial_snapshot": snapshot,
        "required_documents": required_docs,
        "checklist": required_docs,
        "next_step_note": next_step_note,
        "requires_kvkk_consent": requires_kvkk,
        "disclaimer": disclaimer,
    }


async def generate_application_package(
    product_description: str,
    support_item: Dict[str, Any],
    metrics: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Deterministik motor metrikleriyle Başvuru Hazırlık Dosyası özeti üretir.
    - Kesinlikle belirli bir banka adı veya 'anlaşmalı partner' ifadesi içermez.
    - SPK sınırı gereği yatırım ürünü veya al-sat önerisi içermez.
    - schemas.ApplicationPackageResponse ve prompt şemasıyla %100 uyumludur.
    """
    supp = _resolve_support(support_item or {})
    has_metrics = isinstance(metrics, dict) and (
        metrics.get("runway_months") is not None or bool(metrics.get("is_cash_positive"))
    )
    snapshot = _build_financial_snapshot(metrics)
    fallback_pkg = _build_template_application_package(product_description, supp, snapshot, has_metrics)

    if not _llm_enabled():
        return fallback_pkg

    system_prompt = (
        "Sen Türkiye'deki teknoloji startup'ları için hibe, destek ve girişimci finansmanı başvuru "
        "dosyası hazırlayan bir uzmansın. Sadece geçerli JSON döndür.\n"
        "KESİN KURALLAR:\n"
        "1. Verilen finansal rakamları AYNEN koru; yeni rakam, oran veya tarih uydurma. "
        "Rakam verilmediyse hiç rakam yazma.\n"
        "2. Hiçbir belirli banka adı (TEB, Garanti, İş Bankası, Akbank, Yapı Kredi vb.) yazma.\n"
        "3. 'Anlaşmalı partner', 'resmi ortak', 'kesin onay' ifadelerini ASLA kullanma.\n"
        "4. SPK sınırı gereği hiçbir yatırım ürünü, döviz al-sat veya hedge tavsiyesi verme."
    )
    user_prompt = json.dumps(
        {
            "product_description": product_description
            or "B2B teknoloji ve yapay zekâ yazılım girişimi",
            "program_name": supp["name"],
            "program_type": supp.get("type"),
            "timeline": supp.get("estimated_timeline_label"),
            "requires_kvkk_consent": bool(supp.get("requires_kvkk_consent", False)),
            "financial_snapshot": snapshot if has_metrics else "rakamlar ekranda ayrıca gösteriliyor; metne rakam yazma",
            "output_schema": {
                "executive_summary": "3-4 cümlelik net, profesyonel Türkçe başvuru özeti",
                "summary_bullets": ["3 adet kısa ve net madde"],
                "next_step_note": "1-2 cümlelik somut sonraki adım notu",
            },
        },
        ensure_ascii=False,
    )

    llm_res = await _call_llm_json(system_prompt, user_prompt)
    if isinstance(llm_res, dict):
        exec_sum = str(llm_res.get("executive_summary") or "").strip()
        bullets = llm_res.get("summary_bullets")
        next_step = str(llm_res.get("next_step_note") or "").strip()

        combined_check = " ".join(
            [exec_sum, next_step] + ([str(b) for b in bullets] if isinstance(bullets, list) else [])
        )
        # Rakam denetimi: LLM yalnızca motorun verdiği rakamları tekrar edebilir, yenisini uyduramaz.
        allowed = set()
        if has_metrics:
            allowed |= _numbers_in(" ".join(str(v) for v in snapshot.values()))
        allowed |= _numbers_in(" ".join(str(supp.get(k, "")) for k in ("name", "estimated_timeline_label")))
        allowed |= _numbers_in(product_description or "")
        if not _contains_forbidden_support_terms(combined_check) and _llm_text_is_safe(combined_check, allowed):
            if len(exec_sum) >= 60:
                fallback_pkg["executive_summary"] = exec_sum
            if isinstance(bullets, list) and len(bullets) >= 2 and all(isinstance(b, str) and b.strip() for b in bullets):
                fallback_pkg["summary_bullets"] = [b.strip() for b in bullets[:4]]
            if len(next_step) >= 20:
                fallback_pkg["next_step_note"] = next_step

    return fallback_pkg
