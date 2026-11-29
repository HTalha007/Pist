"""
KVKK — LLM'e giden metinde kişisel tanımlayıcı maskeleme testleri.

Kapsam:
1. mask_pii: IBAN, TCKN, VKN, kart no, e-posta, telefon ve havale/EFT/maaş satırlarındaki kişi adları maskelenir.
2. Aşırı maskeleme koruması: demo ekstredeki tedarikçi/kurum açıklamaları değişmeden kalır.
3. classify_transactions: LLM'e giden prompt'ta kişisel veri yoktur; LLM yanıtı orijinal satırlara geri eşlenir
   ve kullanıcıya dönen açıklama orijinal haliyle kalır.
4. _call_llm_json savunma katmanı: hangi fonksiyon çağırırsa çağırsın dışarı giden payload'da IBAN/TCKN/e-posta yoktur.
"""

import asyncio
import csv
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))

import httpx

import ai_service
from pii_mask import mask_pii

DATA_DIR = Path(__file__).resolve().parent / "data"

IBAN = "TR12 0006 4000 0011 2345 6789 01"
IBAN_COMPACT = "TR120006400000112345678901"
TCKN = "10000000146"
CARD = "4111 1111 1111 1111"
EMAIL = "ahmet.yilmaz@ornek.com"
PHONE = "0532 123 45 67"

PII_STRINGS = [IBAN, IBAN_COMPACT, TCKN, CARD, EMAIL, PHONE, "AHMET", "YILMAZ", "AYSE", "DEMIR", "MEHMET", "KAYA"]


def _assert_clean(text: str, label: str) -> None:
    upper = text.upper()
    for s in PII_STRINGS:
        assert s.upper() not in upper, f"{label}: '{s}' maskelenmemiş -> {text!r}"


def test_structured_identifiers():
    print("\n[TEST 1] Yapısal tanımlayıcılar (IBAN, TCKN, VKN, kart, e-posta, telefon) maskeleniyor mu?")
    cases = {
        f"EFT GELEN {IBAN} FATURA": "[IBAN]",
        f"HAVALE {IBAN_COMPACT}": "[IBAN]",
        f"SGK BORC TCKN {TCKN}": "[TCKN]",
        "VERGI NO 1234567890 KDV": "[VKN]",
        f"KART {CARD} IADE": "[KART]",
        f"FATURA {EMAIL}": "[E-POSTA]",
        f"IADE TEL {PHONE}": "[TELEFON]",
        "IADE TEL +90 532 123 45 67": "[TELEFON]",
    }
    for raw, token in cases.items():
        masked = mask_pii(raw)
        assert token in masked, f"{token} bekleniyordu: {raw!r} -> {masked!r}"
        _assert_clean(masked, "yapısal")
    # Tutar, tarih ve kısa sayılar korunur
    keep = "OPENAI API *USAGE 2026-11-03 TUTAR 12500"
    assert mask_pii(keep) == keep, f"Tarih/tutar bozulmamalı: {mask_pii(keep)!r}"
    print("  -> Tüm yapısal tanımlayıcılar maskelendi, tarih/tutar korundu.")


def test_person_names():
    print("\n[TEST 2] Havale/EFT/maaş satırlarındaki kişi adları maskeleniyor mu?")
    cases = [
        "EFT - AHMET YILMAZ - KIRA",
        "HAVALE AYSE DEMIR",
        "FAST GONDEREN: MEHMET KAYA",
        "AHMET YILMAZ KASIM MAASI",
        "MAAS ODEMESI - AYSE DEMIR",
        "EFT YILMAZ",
    ]
    for raw in cases:
        masked = mask_pii(raw)
        assert "[KİŞİ]" in masked, f"İsim maskelenmedi: {raw!r} -> {masked!r}"
        _assert_clean(masked, "isim")
    # Sınıflandırma için gereken anahtar kelimeler kalır
    m = mask_pii("AHMET YILMAZ KASIM MAASI")
    assert "KASIM" in m and "MAASI" in m, f"Bağlam kelimeleri korunmalı: {m!r}"
    m2 = mask_pii("EFT - AHMET YILMAZ - KIRA")
    assert m2.startswith("EFT") and m2.endswith("KIRA"), f"Bağlam kelimeleri korunmalı: {m2!r}"
    # Şirket unvanı kişi adı sayılmaz
    m3 = mask_pii("EFT - NOVA PERAKENDE A.S. FATURA TAHSILAT")
    assert "NOVA PERAKENDE" in m3, f"Şirket unvanı maskelenmemeli: {m3!r}"
    print("  -> Kişi adları maskelendi; bağlam kelimeleri ve şirket unvanları korundu.")


def test_demo_descriptions_unchanged():
    print("\n[TEST 3] Demo ekstre açıklamaları aşırı maskelenmiyor mu?")
    with open(DATA_DIR / "demo_ekstre.csv", encoding="utf-8") as f:
        descs = {row["aciklama"] for row in csv.DictReader(f)}
    for d in descs:
        assert mask_pii(d) == d, f"Tedarikçi açıklaması değişmemeli: {d!r} -> {mask_pii(d)!r}"
    print(f"  -> {len(descs)} benzersiz demo açıklaması değişmeden kaldı.")


async def test_classify_egress_and_mapping():
    print("\n[TEST 4] classify_transactions: LLM'e kişisel veri gidiyor mu, yanıt geri eşleniyor mu?")
    csv_text = (
        "id,tarih,aciklama,tutar,bakiye\n"
        f"t1,2026-11-01,EFT - AHMET YILMAZ - KIRA {IBAN},-25000,100000\n"
        "t2,2026-11-02,HAVALE AYSE DEMIR,-15000,85000\n"
        f"t3,2026-11-03,MUSTERI ODEMESI {EMAIL},40000,125000\n"
        "t4,2026-11-04,AWS EMEA SARL CLOUD,-9000,116000\n"
    )
    captured = []

    async def fake_llm(system_prompt, user_prompt):
        captured.append(user_prompt)
        items = json.loads(user_prompt.rsplit("\n", 1)[-1])
        return {"items": [
            {**it, "category": "diger", "currency_exposure": "TRY", "is_recurring": False,
             "vendor_group": "LLM_ESLESTI"} for it in items
        ]}

    original_call = ai_service._call_llm_json
    old_key = os.environ.get("GEMINI_API_KEY")
    old_disable = os.environ.get("PIST_DISABLE_LLM")
    os.environ["GEMINI_API_KEY"] = "test-key"
    os.environ.pop("PIST_DISABLE_LLM", None)
    try:
        ai_service._call_llm_json = fake_llm
        rows = await ai_service.classify_transactions(csv_text)
    finally:
        ai_service._call_llm_json = original_call
        if old_key is None:
            os.environ.pop("GEMINI_API_KEY", None)
        else:
            os.environ["GEMINI_API_KEY"] = old_key
        if old_disable is not None:
            os.environ["PIST_DISABLE_LLM"] = old_disable

    assert captured, "LLM yolu çağrılmadı!"
    _assert_clean(captured[0], "LLM prompt")
    assert "AWS EMEA SARL CLOUD" in captured[0], "Tedarikçi açıklaması LLM'e gitmeli (sınıflandırma için)."

    by_id = {r["id"]: r for r in rows}
    assert by_id["t1"]["description"].startswith("EFT - AHMET YILMAZ"), "Kullanıcıya orijinal açıklama dönmeli!"
    for rid in ("t1", "t2", "t3", "t4"):
        assert by_id[rid]["vendor_group"] == "LLM_ESLESTI", f"{rid}: maskeli LLM yanıtı orijinal satıra eşlenmedi!"
    print("  -> Prompt temiz; LLM yanıtı orijinal satırlara eşlendi, kullanıcı orijinal açıklamayı görüyor.")


async def test_call_llm_json_defense():
    print("\n[TEST 5] _call_llm_json: dışarı giden HTTP payload'ında IBAN/TCKN/e-posta var mı?")
    sent = []

    class FakeResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {"candidates": [{"content": {"parts": [{"text": "{\"ok\": true}"}]}}]}

    async def fake_post(self, url, headers=None, json=None, **kwargs):
        sent.append(json)
        return FakeResp()

    original_post = httpx.AsyncClient.post
    old_key = os.environ.get("GEMINI_API_KEY")
    old_disable = os.environ.get("PIST_DISABLE_LLM")
    os.environ["GEMINI_API_KEY"] = "test-key"
    os.environ.pop("PIST_DISABLE_LLM", None)
    try:
        httpx.AsyncClient.post = fake_post
        res = await ai_service._call_llm_json(
            "sistem", f"Ödeme bilgisi: {IBAN}, TCKN {TCKN}, iletişim {EMAIL}, tel {PHONE}"
        )
    finally:
        httpx.AsyncClient.post = original_post
        if old_key is None:
            os.environ.pop("GEMINI_API_KEY", None)
        else:
            os.environ["GEMINI_API_KEY"] = old_key
        if old_disable is not None:
            os.environ["PIST_DISABLE_LLM"] = old_disable

    assert sent, "HTTP çağrısı yapılmadı!"
    _assert_clean(json.dumps(sent[0], ensure_ascii=False), "HTTP payload")
    assert res == {"ok": True}, f"Yanıt işlenmeli: {res!r}"
    print("  -> Dışarı giden payload temiz.")


async def main():
    test_structured_identifiers()
    test_person_names()
    test_demo_descriptions_unchanged()
    await test_classify_egress_and_mapping()
    await test_call_llm_json_defense()
    print("\n[PII MASKELEME TESTLERİ: YEŞİL]")


if __name__ == "__main__":
    asyncio.run(main())
