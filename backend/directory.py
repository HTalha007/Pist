"""
Pist — Bellek İçi (RAM) Sıfır-Ham-Veri Opt-in Startup Dizini (Faz A).

Kurallar (DEC-12):
- Hiçbir ham CSV, işlem satırı, runway_months, cash_gap_amount, net_burn veya kasa bakiyesi tutulmaz.
- Yalnızca doğrulanmış (HMAC-SHA256) ve süresi dolmamış CorporateShowcase paketlerinden türetilmiş
  DirectoryProfile kayıtları saklanır.
- Varsayılan dizin görünümünde Seviye C gizlidir (yalnızca kurucu açık opt-in + filtre ile görünür).
- Süresi dolmuş (expires_at < now) profiller dizinden otomatik gizlenir.
- Seviye geçmişi asla tutulmaz ve gösterilmez.
- Örnek başlangıç kayıtları açıkça is_sample=True ("ÖRNEK VERİ") olarak işaretlenir.
"""

from __future__ import annotations

import datetime
import uuid
from typing import List, Optional, Tuple

from schemas import CorporateShowcase, DirectoryListResponse, DirectoryProfile
from engine import sign_showcase_payload, verify_showcase_package

# Bellek içi (RAM) dizinde tutulabilecek en fazla canlı (kurucu yayını) profil sayısı.
# Örnek kayıtlar bu sınıra dahil değildir. Sınır dolduğunda yeni yayınlar 429 ile reddedilir;
# mevcut kayıtların güncellenmesi ve süresi dolan kayıtların temizlenmesi serbesttir.
MAX_LIVE_PROFILES = 200


class DirectoryCapacityError(Exception):
    """Bellek içi dizin canlı profil kapasitesi doldu."""


def _build_signed_sample_showcase(
    company_title: str,
    tax_id_vkn: str,
    hygiene_tier: str,
    hygiene_badge: str,
    tier_criteria: List[str],
    distinct_sgk_months: int,
    distinct_customer_count: int,
    data_period_days: int,
    regular_sgk_tax: bool,
    late_sgk_payment_detected: bool,
    revenue_trend_label: str,
    operational_continuity_note: str,
    days_until_expiry: int,
) -> CorporateShowcase:
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    if days_until_expiry >= 0:
        gen_dt = now_utc - datetime.timedelta(days=max(0, 14 - days_until_expiry))
        exp_dt = now_utc + datetime.timedelta(days=days_until_expiry)
    else:
        gen_dt = now_utc - datetime.timedelta(days=14 + abs(days_until_expiry))
        exp_dt = now_utc + datetime.timedelta(days=days_until_expiry)

    draft = CorporateShowcase(
        company_title=company_title,
        tax_id_vkn=tax_id_vkn or None,
        identity_verification_note="ÖRNEK VERİ — Kurgusal kurucu beyanı",
        hygiene_tier=hygiene_tier,  # type: ignore[arg-type]
        hygiene_badge=hygiene_badge,
        tier_criteria=tier_criteria,
        late_sgk_payment_detected=late_sgk_payment_detected,
        distinct_sgk_months=distinct_sgk_months,
        distinct_customer_count=distinct_customer_count,
        data_period_days=data_period_days,
        regular_sgk_tax=regular_sgk_tax,
        revenue_trend_label=revenue_trend_label,
        operational_continuity_note=operational_continuity_note,
        verification_level="Seviye 1: Kurucu Beyanı (CSV)",
        optional_runway_band=None,
        generated_at=gen_dt.isoformat(),
        expires_at=exp_dt.isoformat(),
        signature="",
    )
    sig = sign_showcase_payload(draft.model_dump())
    return CorporateShowcase(**{**draft.model_dump(), "signature": sig})


def _seed_sample_profiles() -> List[DirectoryProfile]:
    """Kurgusal, gerçek HMAC imzalı başlangıç örnek profillerini üretir."""
    specs = [
        (
            "dir_sample_veriakisi",
            "VeriAkış AI Teknoloji A.Ş. (Örnek)",
            "B2B AI SaaS",
            "Kurumsal çağrı merkezi ve doküman akışlarını Türkçe LLM ile otomatize eden SaaS platformu.",
            "Seviye A",
            "Seviye A — Yüksek Veri Yeterliliği",
            ["≥ 60 günlük ekstre dönemi (90 gün)", "En az 2 farklı ayda düzenli SGK/vergi (3 ay)", "En az 2 farklı B2B müşteri tahsilatı (4 müşteri)"],
            3, 4, 90, True, False,
            "Düzenli aylık B2B abonelik tahsilatı",
            "SGK, vergi ve bulut ödemeleri zamanında yürütülüyor.",
            12,
            True,
        ),
        (
            "dir_sample_kasanet",
            "KasaNet Otomasyon A.Ş. (Örnek)",
            "FinOps & Otomasyon",
            "Çok şubeli perakende ağları için fatura mutabakatı ve tedarikçi ödeme takibi yazılımı.",
            "Seviye A",
            "Seviye A — Yüksek Veri Yeterliliği",
            ["≥ 60 günlük ekstre dönemi (88 gün)", "En az 2 farklı ayda düzenli SGK/vergi (3 ay)", "En az 2 farklı kurumsal müşteri (3 müşteri)"],
            3, 3, 88, True, False,
            "Tekrarlayan kurumsal lisans tahsilatları",
            "Bordro ve vergi yükümlülüklerinde gecikme tespit edilmedi.",
            10,
            True,
        ),
        (
            "dir_sample_sahasensor",
            "SahaSensör Endüstriyel IoT A.Ş. (Örnek)",
            "Endüstriyel IoT",
            "Üretim hatlarında kestirimci bakım ve enerji anomalisi tespiti sağlayan uç cihaz + analitik paketi.",
            "Seviye B",
            "Seviye B — Orta Veri Yeterliliği",
            ["45 günlük ekstre dönemi (< 60 gün)", "2 farklı ayda düzenli SGK/vergi ödemesi", "2 kurumsal pilot tahsilatı"],
            2, 2, 45, True, False,
            "Pilot proje bazlı tahsilat akışı",
            "Operasyonel ödemeler düzenli; 60+ günlük veri birikimi devam ediyor.",
            9,
            True,
        ),
        (
            "dir_sample_tier_c",
            "ErkenAdım Yazılım Ltd. (Örnek)",
            "B2B AI SaaS",
            "KOBİ destek ekipleri için e-posta sınıflandırma ve yanıt taslağı aracı.",
            "Seviye C",
            "Seviye C — Kısıtlı Veri Yeterliliği",
            ["22 günlük kısa ekstre dönemi", "Tek ay SGK/vergi kaydı", "1 erken aşama müşteri tahsilatı"],
            1, 1, 22, False, False,
            "Erken aşama tek müşteri tahsilatı",
            "Veri aralığı kısa; ön eleme için ek dönem ekstresi önerilir.",
            11,
            True,  # Opt-in var ama varsayılan dizinde Seviye C yine de gizli tutulur
        ),
        (
            "dir_sample_expired",
            "EskiRapor Analitik A.Ş. (Örnek — Süresi Dolmuş)",
            "Veri Analitiği",
            "Süresi dolmuş raporun dizinden otomatik gizlendiğini kanıtlayan kontrol kaydı.",
            "Seviye A",
            "Seviye A — Yüksek Veri Yeterliliği",
            ["90 günlük ekstre", "3 ay SGK/vergi", "3 müşteri"],
            3, 3, 90, True, False,
            "Düzenli tahsilat",
            "14 günlük geçerlilik süresi dolduğu için dizinde listelenmez.",
            -2,  # 2 gün önce süresi dolmuş -> otomatik gizlenir
            True,
        ),
    ]

    profiles: List[DirectoryProfile] = []
    for idx, spec in enumerate(specs, start=1):
        (
            pid, title, sector, one_liner, tier, badge, criteria,
            sgk_m, cust_c, days, reg_sgk, late_sgk, rev_lbl, cont_note,
            exp_days, opt_in,
        ) = spec
        showcase = _build_signed_sample_showcase(
            company_title=title,
            # Herkese açık dizindeki örnek kayıtlar VKN taşımaz (kişisel veri minimizasyonu)
            tax_id_vkn=None,
            hygiene_tier=tier,
            hygiene_badge=badge,
            tier_criteria=criteria,
            distinct_sgk_months=sgk_m,
            distinct_customer_count=cust_c,
            data_period_days=days,
            regular_sgk_tax=reg_sgk,
            late_sgk_payment_detected=late_sgk,
            revenue_trend_label=rev_lbl,
            operational_continuity_note=cont_note,
            days_until_expiry=exp_days,
        )
        profiles.append(
            DirectoryProfile(
                id=pid,
                company_title=title,
                sector=sector,
                product_one_liner=one_liner,
                hygiene_tier=showcase.hygiene_tier,
                verification_level=showcase.verification_level,
                generated_at=showcase.generated_at,
                expires_at=showcase.expires_at,
                signature=showcase.signature,
                is_sample=True,
                visibility_opt_in=opt_in,
                showcase=showcase,
            )
        )
    return profiles


_DIRECTORY_STORE: List[DirectoryProfile] = _seed_sample_profiles()


def _is_expired(expires_at_str: str) -> bool:
    try:
        exp_dt = datetime.datetime.fromisoformat(expires_at_str.replace("Z", "+00:00"))
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=datetime.timezone.utc)
        return datetime.datetime.now(datetime.timezone.utc) > exp_dt
    except Exception:
        return True


def list_directory_profiles(
    sector: Optional[str] = None,
    hygiene_tier: Optional[str] = None,
    verification_level: Optional[str] = None,
    include_tier_c: bool = False,
) -> DirectoryListResponse:
    """
    Bellek içi dizin kayıtlarını gizlilik ve tazelik kurallarına göre filtreler:
    - Süresi dolan kayıtlar ASLA dönmez.
    - Seviye C kayıtları varsayılan olarak gizlidir (include_tier_c=True + opt-in gerekir).
    - Seviye geçmişi tutulmaz ve dönmez.
    """
    visible: List[DirectoryProfile] = []
    sectors = set()
    hidden_expired_count = 0
    hidden_tier_c_count = 0

    for profile in _DIRECTORY_STORE:
        if _is_expired(profile.expires_at):
            hidden_expired_count += 1
            continue

        if not profile.visibility_opt_in:
            continue

        if profile.hygiene_tier == "Seviye C" and not include_tier_c:
            hidden_tier_c_count += 1
            continue

        sectors.add(profile.sector)

        if sector and profile.sector.lower() != sector.strip().lower():
            continue
        if hygiene_tier and profile.hygiene_tier.lower() != hygiene_tier.strip().lower():
            continue
        if verification_level and verification_level.strip().lower() not in profile.verification_level.lower():
            continue

        visible.append(profile)

    # Önce kurucu yayınları (canlı oturum), sonra Seviye A -> B -> C sırası
    tier_rank = {"Seviye A": 0, "Seviye B": 1, "Seviye C": 2}
    visible.sort(key=lambda p: (1 if p.is_sample else 0, tier_rank.get(p.hygiene_tier, 9), p.company_title))

    return DirectoryListResponse(
        profiles=visible,
        available_sectors=sorted(sectors),
        hidden_tier_c_count=hidden_tier_c_count,
        hidden_expired_count=hidden_expired_count,
    )


def _purge_expired_live_profiles() -> None:
    """Süresi dolmuş kurucu yayınlarını bellekten tamamen siler (örnek kayıtlar korunur)."""
    _DIRECTORY_STORE[:] = [
        p for p in _DIRECTORY_STORE if p.is_sample or not _is_expired(p.expires_at)
    ]


def publish_directory_profile(
    showcase: CorporateShowcase,
    sector: str,
    product_one_liner: str,
    allow_tier_c_visibility: bool = False,
    share_vkn_in_directory: bool = False,
) -> Tuple[Optional[DirectoryProfile], Optional[str]]:
    """
    Geçerli HMAC-SHA256 imzalı ve süresi dolmamış bir Kurumsal Vitrin paketini
    bellek içi dizine opt-in yayınlar.

    Kapasite dolduysa DirectoryCapacityError fırlatır (yeni kayıt için; güncelleme serbesttir).
    """
    verify_res = verify_showcase_package(showcase)
    if not verify_res.is_valid:
        return None, verify_res.status_label

    if showcase.hygiene_tier == "Seviye C" and not allow_tier_c_visibility:
        return (
            None,
            "Seviye C profiller varsayılan olarak dizinde gizlidir; yayınlamak için açık görünürlük onayını (allow_tier_c_visibility) işaretleyin.",
        )

    # VKN kişisel veri olabilir (şahıs şirketlerinde TCKN); herkese açık dizine yalnızca açık onayla girer.
    # İmzalı paketten VKN silinemez (HMAC bozulur), bu yüzden onay yoksa yayın reddedilir.
    if (showcase.tax_id_vkn or "").strip() and not share_vkn_in_directory:
        return (
            None,
            "Vitrininiz VKN içeriyor ve Startup Dizini herkese açıktır. VKN'nin dizinde görünmesine açıkça onay verin "
            "(share_vkn_in_directory) veya VKN alanını boş bırakarak yeni bir vitrin üretip onu yayınlayın.",
        )

    _purge_expired_live_profiles()

    existing_idx = next(
        (
            idx
            for idx, existing in enumerate(_DIRECTORY_STORE)
            if not existing.is_sample and existing.signature == showcase.signature
        ),
        None,
    )

    if existing_idx is None:
        live_count = sum(1 for p in _DIRECTORY_STORE if not p.is_sample)
        if live_count >= MAX_LIVE_PROFILES:
            raise DirectoryCapacityError(
                "Startup Dizini demo kapasitesi doldu; lütfen daha sonra tekrar deneyin."
            )
        profile_id = f"dir_live_{uuid.uuid4().hex[:8]}"
    else:
        # Aynı imza daha önce yayınlandıysa id korunur; paylaşılan bağlantılar ve iletişim talepleri kırılmaz.
        profile_id = _DIRECTORY_STORE[existing_idx].id

    company_title = (showcase.company_title or "İsimsiz Girişim (Kurucu Beyanı)").strip()

    # Seviye geçmişi tutulmaz — yalnızca son anlık durum saklanır
    profile = DirectoryProfile(
        id=profile_id,
        company_title=company_title,
        sector=sector.strip() or "B2B AI SaaS",
        product_one_liner=product_one_liner.strip(),
        hygiene_tier=showcase.hygiene_tier,
        verification_level=showcase.verification_level,
        generated_at=showcase.generated_at,
        expires_at=showcase.expires_at,
        signature=showcase.signature,
        is_sample=False,
        visibility_opt_in=True,
        showcase=showcase,
    )

    if existing_idx is not None:
        _DIRECTORY_STORE[existing_idx] = profile
    else:
        _DIRECTORY_STORE.append(profile)
    return profile, None


def get_directory_profile_by_id(profile_id: str) -> Optional[DirectoryProfile]:
    for profile in _DIRECTORY_STORE:
        if profile.id == profile_id and not _is_expired(profile.expires_at):
            return profile
    return None
