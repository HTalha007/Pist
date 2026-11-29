"""
KVKK — Harici LLM servislerine giden metinlerde kişisel tanımlayıcı maskeleme.

Kural: Ekstre satır açıklamaları yalnızca sınıflandırma için LLM'e gider. Sınıflandırma için kişinin adı,
IBAN'ı veya kimlik numarası gerekmez; bunlar dışarı çıkmadan önce genel etiketlerle değiştirilir.
Kullanıcıya gösterilen ve motorun kullandığı orijinal satırlar DEĞİŞMEZ; maskeleme yalnızca giden kopyaya uygulanır.

- mask_structured(text): biçimi belli tanımlayıcılar (e-posta, IBAN, kart no, telefon, TCKN, VKN).
- mask_pii(text): mask_structured + havale/EFT/maaş/kira bağlamındaki kişi adları (sezgisel).

Sınır: İsim tespiti sezgiseldir; bağlam kelimesi olmayan satırlardaki adları yakalamayabilir.
Dışarıya "yüzde yüz anonim" değil, "kişisel tanımlayıcılar gönderilmeden önce temizlenir" diye anlatılmalıdır.
"""

import re
from typing import List, Optional, Tuple

PERSON = "[KİŞİ]"

_TR_FOLD = str.maketrans({
    "ç": "C", "Ç": "C", "ğ": "G", "Ğ": "G", "ı": "I", "İ": "I", "i": "I",
    "ö": "O", "Ö": "O", "ş": "S", "Ş": "S", "ü": "U", "Ü": "U",
})


def _fold(s: str) -> str:
    return s.translate(_TR_FOLD).upper()


# ---------------------------------------------------------------------------
# 1. Biçimi belli tanımlayıcılar
# ---------------------------------------------------------------------------
_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_IBAN = re.compile(r"\bTR(?:[\s-]?\d){24}(?!\d)", re.IGNORECASE)
_CARD = re.compile(r"(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)")
_PHONE = re.compile(r"(?<![\d+])(?:\+?90[\s-]?)?\(?0?5\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)")
_TCKN = re.compile(r"(?<!\d)[1-9]\d{10}(?!\d)")
_VKN = re.compile(r"(?<!\d)\d{10}(?!\d)")


def _luhn_ok(digits: str) -> bool:
    total, alt = 0, False
    for ch in reversed(digits):
        d = int(ch)
        if alt:
            d *= 2
            if d > 9:
                d -= 9
        total += d
        alt = not alt
    return total % 10 == 0


def _mask_card(match: "re.Match[str]") -> str:
    digits = re.sub(r"\D", "", match.group(0))
    return "[KART]" if 13 <= len(digits) <= 19 and _luhn_ok(digits) else match.group(0)


def mask_structured(text: Optional[str]) -> str:
    """E-posta, IBAN, kart no (Luhn), telefon, TCKN ve VKN'yi etiketle değiştirir."""
    if not text:
        return text or ""
    out = _EMAIL.sub("[E-POSTA]", text)
    out = _IBAN.sub("[IBAN]", out)
    out = _CARD.sub(_mask_card, out)
    out = _PHONE.sub("[TELEFON]", out)
    out = _TCKN.sub("[TCKN]", out)
    out = _VKN.sub("[VKN]", out)
    return out


# ---------------------------------------------------------------------------
# 2. Bağlama dayalı kişi adı maskeleme
# ---------------------------------------------------------------------------
# Kişiden kişiye para hareketini işaret eden kelimeler. Tek kelimelik ad yalnızca bunlardan sonra maskelenir.
_TRANSFER_TRIGGERS = {"EFT", "HAVALE", "FAST", "GONDEREN", "ALICI", "LEHDAR", "ODEYEN", "GONDERICI"}
# Satırda kişi adı geçme olasılığını artıran bağlam kelimeleri.
_TRIGGERS = _TRANSFER_TRIGGERS | {
    "MAAS", "MAASI", "BORDRO", "AVANS", "AVANSI", "KIRA", "KIRASI", "IKRAMIYE", "IKRAMIYESI", "HARCIRAH",
}
# Ad olmayan, ekstrelerde sık geçen kelimeler (katlanmış, büyük harf, ASCII).
_STOP = {
    "OCAK", "SUBAT", "MART", "NISAN", "MAYIS", "HAZIRAN", "TEMMUZ", "AGUSTOS", "EYLUL", "EKIM", "KASIM", "ARALIK",
    "ODEME", "ODEMESI", "ODEMELERI", "TAHSILAT", "TAHSILATI", "FATURA", "FATURASI", "IADE", "IADESI",
    "MUSTERI", "GELEN", "GIDEN", "HESAP", "HESABA", "HESAPTAN", "HESABINDAN", "TRANSFER", "VIRMAN",
    "NO", "NOLU", "REF", "REFERANS", "ACIKLAMA", "ISLEM", "BANKA", "BANKASI", "SUBE", "SUBESI",
    "TL", "TRY", "USD", "EUR", "ILE", "ICIN", "VE", "DE", "DA", "AIT", "KENDI", "KENDINE",
    "OFIS", "AIDAT", "AIDATI", "ELEKTRIK", "SU", "DOGALGAZ", "INTERNET", "YEMEK", "KARTI", "KART",
    "SGK", "PRIM", "PRIMI", "VERGI", "VERGISI", "KDV", "MUHTASAR", "GIB", "STOPAJ",
    "SMMM", "MALI", "MUSAVIR", "MUSAVIRLIK", "HIZMET", "HIZMETI", "BEDEL", "BEDELI", "UCRET", "UCRETI",
    "AYLIK", "DONEM", "DONEMI", "PERSONEL", "CALISAN", "CALISANI", "EKIP", "EKIBI", "YAZILIM", "TEKNOPARK",
    "BONUS", "KREDI", "KREDISI", "TAKSIT", "TAKSITI", "KOMISYON", "MASRAF", "MASRAFI", "POS", "SATIS",
    "DEPOZITO", "STAJ", "STAJYER", "FREELANCE", "DANISMANLIK", "TASARIM", "GELISTIRME", "PROJE",
    "SOZLESME", "KISMI", "KALAN", "PESINAT", "ODENEN", "ODENECEK", "TUTAR", "TUTARI", "TOPLAM",
}
_COMPANY_SUFFIX = {
    "AS", "ANONIM", "SIRKETI", "LTD", "STI", "LIMITED", "INC", "SARL", "LLC", "GMBH", "CO", "CORP",
    "BV", "AG", "PLC", "TIC", "SAN",
}
_PUNCT = "-:,;/|*()[]\"'"


def _core(token: str) -> str:
    return token.strip(_PUNCT)


def _is_candidate(token: str) -> bool:
    if token.startswith("["):
        return False
    core = _core(token)
    if len(core) < 2 or not core.isalpha():
        return False
    f = _fold(core)
    return f not in _STOP and f not in _TRIGGERS and f not in _COMPANY_SUFFIX


def _breaks_after(token: str) -> bool:
    """Token kendi içinde ayırıcıyla bitiyorsa (ör. 'GONDEREN:', 'YILMAZ,') ad dizisi orada biter."""
    return bool(token) and token[-1] in _PUNCT


def mask_person_names(text: Optional[str]) -> str:
    if not text:
        return text or ""
    spans: List[Tuple[int, int, str]] = [(m.start(), m.end(), m.group(0)) for m in re.finditer(r"\S+", text)]
    folded = [_fold(_core(t)) for _, _, t in spans]
    if not any(f in _TRIGGERS for f in folded):
        return text

    replacements: List[Tuple[int, int]] = []
    i, n = 0, len(spans)
    while i < n:
        if not _is_candidate(spans[i][2]):
            i += 1
            continue
        j = i
        while j + 1 < n and _is_candidate(spans[j + 1][2]) and not _breaks_after(spans[j][2]):
            j += 1
        nxt = folded[j + 1].replace(".", "") if j + 1 < n else ""
        prev = folded[i - 1] if i > 0 else ""
        run_len = j - i + 1
        is_company = nxt in _COMPANY_SUFFIX
        if not is_company and (run_len >= 2 or prev in _TRANSFER_TRIGGERS):
            start = spans[i][0]
            last = spans[j][2]
            trailing = len(last) - len(last.rstrip(_PUNCT))
            replacements.append((start, spans[j][1] - trailing))
        i = j + 1

    out = text
    for start, end in reversed(replacements):
        out = out[:start] + PERSON + out[end:]
    return out


def mask_pii(text: Optional[str]) -> str:
    """LLM'e gidecek ekstre açıklaması için tam maskeleme: yapısal tanımlayıcılar + bağlamdaki kişi adları."""
    return mask_person_names(mask_structured(text))
