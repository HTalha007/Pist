"""
Pist — Sunucu Taraflı Yetki (Entitlements) ve Plan Kataloğu (Faz A).

Kurallar (DEC-12):
- Yetki kontrolü daima sunucuda yapılır; arayüzdeki kilit yalnızca görseldir.
- Faz A sınırı: plan, istemcinin gönderdiği X-Pist-Plan başlığından okunur (kimlik doğrulama yok);
  bu bir üyelik önizlemesidir, güvenlik sınırı değildir. Kimlik ve abonelik doğrulaması Faz B'dedir.
- Mevcut çalışan kurucu teşhisi, Para Haritası ve KVKK kilitli destek başvuru paketleri
  ücretsiz katmanda kalır.
- Destek/finansman sıralaması abonelik planından ve ticari ilişkiden %100 bağımsızdır (K9).
- Fiyatlar koda sabit gömülmez; yer tutucu (placeholder) etiketleriyle döner.
"""

from __future__ import annotations

import os
from typing import Any, Dict, Literal, Optional, Tuple

PlanId = Literal["founder_free", "founder_pro", "corporate_free", "corporate_pro"]

VALID_PLANS = {"founder_free", "founder_pro", "corporate_free", "corporate_pro"}


def normalize_plan(raw_plan: Optional[str], default_plan: PlanId) -> PlanId:
    if not raw_plan:
        return default_plan
    cleaned = raw_plan.strip().lower()
    if cleaned in VALID_PLANS:
        return cleaned  # type: ignore[return-value]
    return default_plan


def is_pilot_free_corporate_access() -> bool:
    """Soğuk başlangıç pilot bayrağı: açıkken ücretsiz kurumsal hesaplar da iletişim talebi açabilir."""
    return (os.environ.get("PIST_PILOT_FREE_CORPORATE_ACCESS") or "").strip().lower() in (
        "1",
        "true",
        "yes",
    )


def is_ranking_independent_of_plan() -> bool:
    """K9 kuralı: Para Haritası destek/finansman sıralaması plandan ve komisyondan bağımsızdır."""
    return True


def check_entitlement(plan: PlanId, feature: str) -> Tuple[bool, str, bool]:
    """
    Sunucu taraflı yetki denetimi.
    Dönüş: (allowed, reason_message, pilot_access_used)
    """
    if feature == "directory_browse":
        return True, "Startup Dizini üyeliksiz ve ücretsiz gezilebilir.", False

    if feature == "showcase_verify":
        return True, "HMAC-SHA256 vitrin bütünlük doğrulaması herkes için ücretsizdir.", False

    if feature == "support_application_package":
        return True, "Temel teşhis ve KVKK kilitli destek başvuru paketleri kurucular için ücretsizdir.", False

    if feature == "directory_publish":
        if plan == "founder_pro":
            return True, "Kurucu Pro planı ile opt-in vitrin dizin yayını açık.", False
        return (
            False,
            "Startup Dizininde opt-in profil yayını Kurucu Pro planı gerektirir. Temel teşhis, Para Haritası, başvuru paketleri ve #showcase paylaşımı ücretsiz olarak devam eder.",
            False,
        )

    if feature == "directory_contact_request":
        if plan == "corporate_pro":
            return True, "Kurumsal Pro planı ile startup iletişim / pilot talebi açık.", False
        if plan == "corporate_free" and is_pilot_free_corporate_access():
            return True, "Pilot kurumsal erişim bayrağı aktif: ücretsiz erişim tanındı.", True
        return (
            False,
            "Dizindeki bir startup ile doğrudan iletişim / pilot talebi başlatmak Kurumsal Pro planı gerektirir. Dizini gezmek ve #showcase/.pist.json doğrulamak ücretsizdir.",
            False,
        )

    return False, f"Tanımsız özellik anahtarı: {feature}", False


def get_plan_catalog() -> Dict[str, Any]:
    """Fiyatları yer tutucu olarak dönen plan ve yetki matrisi."""
    pilot_active = is_pilot_free_corporate_access()
    return {
        "pricing_is_placeholder": True,
        "pilot_free_corporate_access": pilot_active,
        "ranking_independent_of_plan": is_ranking_independent_of_plan(),
        "phase_note": (
            "Faz A (Yarışma Demosu): Yetki kuralları sunucuda uygulanır, ancak plan istemcinin X-Pist-Plan "
            "başlığıyla seçilen bir üyelik önizlemesidir (kimlik doğrulama yoktur). Hesap girişi, gerçek "
            "abonelik doğrulaması ve ödeme Faz B kapsamındadır."
        ),
        "plans": {
            "founder_free": {
                "id": "founder_free",
                "role": "founder",
                "name": "Kurucu — Ücretsiz",
                "price_label": "0 TL",
                "features": [
                    "Kasa röntgeni, 180g projeksiyon, Audit Trail ve 5'li stres testi",
                    "Plandan bağımsız Para Haritası ve doğrulanmış destek eşleşmesi",
                    "Hazır destek başvuru paketleri (KVKK açık rıza kilitli)",
                    "14 günlük imzalı Kurumsal Vitrin paylaşımı (#showcase / .pist.json)",
                    "Yatırımcı Özeti ve 3 VC çetin sorusu",
                ],
                "locked_features": [
                    "Startup Dizininde opt-in görünürlük (Kurucu Pro)",
                    "Seviye 2+ resmi belge / Açık Bankacılık doğrulaması (Faz B)",
                ],
            },
            "founder_pro": {
                "id": "founder_pro",
                "role": "founder",
                "name": "Kurucu — Pro",
                "price_label": "Belirlenecek (Yer tutucu)",
                "features": [
                    "Ücretsiz plandaki tüm özellikler",
                    "Startup Dizininde opt-in profil yayını (runway & açık gizli)",
                    "Vitrin görüntülenme bildirimleri (Faz B)",
                    "Seviye 2+ resmi belge / Açık Bankacılık doğrulaması (Faz B)",
                ],
                "locked_features": [],
            },
            "corporate_free": {
                "id": "corporate_free",
                "role": "corporate",
                "name": "Kurumsal — Ücretsiz",
                "price_label": "0 TL",
                "features": [
                    "Startup Dizinini üyeliksiz gezme ve filtreleme",
                    "Sınırsız #showcase / .pist.json HMAC-SHA256 bütünlük doğrulaması",
                    "Toplu ön eleme karşılaştırma tablosu ve PDF özeti",
                ],
                "locked_features": [
                    "Dizindeki startup ile doğrudan iletişim / pilot talebi başlatma (Kurumsal Pro)",
                    "Kurumsal ihtiyaç ilanı açma ve gelen başvuru kutusu (Faz B)",
                ],
            },
            "corporate_pro": {
                "id": "corporate_pro",
                "role": "corporate",
                "name": "Kurumsal — Pro",
                "price_label": "Belirlenecek (Yer tutucu)",
                "features": [
                    "Ücretsiz plandaki tüm özellikler",
                    "Dizindeki startup'larla doğrudan iletişim / pilot talebi başlatma",
                    "Kurumsal ihtiyaç ilanı açma ve başvuru kutusu (Faz B)",
                    "Teknopark / hızlandırıcı toplu portföy doğrulama (Faz B)",
                ],
                "locked_features": [],
            },
        },
    }
