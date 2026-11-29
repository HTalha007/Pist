import os
import sys
import copy
import json
import asyncio
import httpx

sys.path.insert(0, os.path.dirname(__file__))

from main import app, BUILTIN_DEMO_CSV, rule_based_classify_csv
from engine import run_financial_engine


FORBIDDEN_FIELDS = {
    "runway_months",
    "cash_gap_amount",
    "net_burn",
    "current_balance",
    "csv_text",
    "level_history",
    "tier_history",
    "hygiene_history",
}


def _collect_keys(obj, acc=None):
    if acc is None:
        acc = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            acc.add(k)
            _collect_keys(v, acc)
    elif isinstance(obj, list):
        for item in obj:
            _collect_keys(item, acc)
    return acc


async def main():
    print("=== FAZ A: DIZIN, GIZLILIK & YETKI (ENTITLEMENTS) TESTLERI BASLIYOR ===")

    # Test 1: Şema yasaklı alanları reddetmeli (extra="forbid")
    from schemas import DirectoryProfile
    import entitlements

    forbidden_caught = False
    try:
        DirectoryProfile(
            id="dir_bad",
            company_title="Test A.Ş.",
            sector="B2B AI SaaS",
            product_one_liner="Test ürünü",
            hygiene_tier="Seviye A",
            verification_level="Seviye 1: Kurucu Beyanı (CSV)",
            generated_at="2026-11-28T00:00:00Z",
            expires_at="2026-12-12T00:00:00Z",
            signature="abc",
            is_sample=True,
            visibility_opt_in=True,
            showcase={},
            runway_months=4.1,  # YASAKLI ALAN!
        )
    except Exception:
        forbidden_caught = True
    assert forbidden_caught, "DirectoryProfile yasaklı runway_months alanını reddetmeliydi!"
    print("[TEST 1] Şema yasaklı alan reddi (extra=forbid) -> GEÇTİ")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Test 2: GET /api/directory üyeliksiz 200 dönmeli, yasaklı alan ve seviye geçmişi içermemeli
        res_dir = await client.get("/api/directory")
        assert res_dir.status_code == 200, f"GET /api/directory başarısız: {res_dir.status_code}"
        dir_data = res_dir.json()
        all_keys = _collect_keys(dir_data)
        leaked = FORBIDDEN_FIELDS.intersection(all_keys)
        assert not leaked, f"Dizin yanıtında yasaklı alan sızdı: {leaked}"
        assert len(dir_data["profiles"]) >= 2, "Örnek verilerle dolu en az 2 aktif profil dönmeli"
        assert all(p["is_sample"] is True for p in dir_data["profiles"]), "Başlangıç kayıtları ÖRNEK VERİ olmalı"
        print(f"[TEST 2] GET /api/directory üyeliksiz 200 + sıfır yasaklı alan ({len(dir_data['profiles'])} profil) -> GEÇTİ")

        # Test 3: Varsayılan dizin Seviye C'yi döndürmez; süresi dolmuş kayıt hiç dönmez
        tiers = {p["hygiene_tier"] for p in dir_data["profiles"]}
        assert "Seviye C" not in tiers, f"Varsayılan dizin Seviye C döndürmemeli! Gelen: {tiers}"
        assert dir_data["hidden_expired_count"] >= 1, "Süresi dolmuş örnek kaydın otomatik gizlendiği doğrulanmalı"
        assert dir_data["hidden_tier_c_count"] >= 1, "Varsayılan gizli Seviye C kaydı bulunmalı"

        # Süresi dolmuş profil filtrelerle dahi görünmemeli
        res_dir_all = await client.get("/api/directory", params={"include_tier_c": "true"})
        assert res_dir_all.status_code == 200
        all_profiles = res_dir_all.json()["profiles"]
        assert any(p["hygiene_tier"] == "Seviye C" for p in all_profiles), "include_tier_c=true iken opt-in Seviye C görülebilmeli"
        for p in all_profiles:
            assert p["id"] != "dir_sample_expired", "Süresi dolmuş profil hiçbir filtrede görünmemeli!"
        print("[TEST 3] Seviye C varsayılan gizli + süresi dolmuş kayıt otomatik gizli -> GEÇTİ")

        # Test 4: GET /api/plans (yer tutucu fiyatlar, koda sabit fiyat gömülmez)
        res_plans = await client.get("/api/plans")
        assert res_plans.status_code == 200
        plans_data = res_plans.json()
        assert "founder_free" in plans_data["plans"] and "corporate_pro" in plans_data["plans"]
        assert plans_data["pricing_is_placeholder"] is True
        print("[TEST 4] GET /api/plans yer tutucu katalog -> GEÇTİ")

        # Geçerli imzalı vitrin üret
        res_an = await client.post(
            "/api/analyze",
            json={
                "csv_text": BUILTIN_DEMO_CSV,
                "product_description": "B2B AI doküman otomasyonu geliştiriyoruz.",
                "expected_receivable_amount": 0.0,
                "expected_receivable_date": None,
                "extra_cash": 0.0,
                "company_title": "Test Yayın Teknoloji A.Ş.",
                "tax_id_vkn": "1234567890",
            },
        )
        assert res_an.status_code == 200
        valid_showcase = res_an.json()["corporate_showcase"]

        # Test 5: POST /api/directory/publish — founder_free -> 403, founder_pro -> 200, kurcalanmış -> 400
        pub_payload = {
            "showcase": valid_showcase,
            "sector": "B2B AI SaaS",
            "product_one_liner": "Kurumsal doküman akışlarını otomatize eden AI motoru.",
            "allow_tier_c_visibility": False,
            # Vitrin VKN içerdiği için kurucunun açık VKN paylaşım onayı gerekir (bkz. Test 10)
            "share_vkn_in_directory": True,
        }
        res_pub_free = await client.post(
            "/api/directory/publish",
            json=pub_payload,
            headers={"X-Pist-Plan": "founder_free"},
        )
        assert res_pub_free.status_code == 403, f"Ücretsiz kurucu 403 almalıydı, gelen: {res_pub_free.status_code}"

        tampered = copy.deepcopy(valid_showcase)
        tampered["hygiene_tier"] = "Seviye C"
        res_pub_bad = await client.post(
            "/api/directory/publish",
            json={**pub_payload, "showcase": tampered},
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_pub_bad.status_code == 400, f"Kurcalanmış imza 400 dönmeliydi, gelen: {res_pub_bad.status_code}"

        res_pub_pro = await client.post(
            "/api/directory/publish",
            json=pub_payload,
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_pub_pro.status_code == 200, f"Pro kurucu 200 almalıydı, gelen: {res_pub_pro.status_code} {res_pub_pro.text}"
        published_id = res_pub_pro.json()["profile"]["id"]
        assert not FORBIDDEN_FIELDS.intersection(_collect_keys(res_pub_pro.json()))
        print(f"[TEST 5] POST /api/directory/publish (free=403, tampered=400, pro=200, id={published_id}) -> GEÇTİ")

        # Test 6: POST /api/directory/{id}/contact-request — corporate_free=403, corporate_pro=200, pilot bayrağı=200
        old_pilot = os.environ.get("PIST_PILOT_FREE_CORPORATE_ACCESS")
        os.environ["PIST_PILOT_FREE_CORPORATE_ACCESS"] = "0"
        try:
            contact_body = {
                "corporate_name": "Örnek Holding İnovasyon",
                "contact_email": "inovasyon@ornekholding.com.tr",
                "message": "Pilot görüşmesi planlamak istiyoruz.",
            }
            res_c_free = await client.post(
                f"/api/directory/{published_id}/contact-request",
                json=contact_body,
                headers={"X-Pist-Plan": "corporate_free"},
            )
            assert res_c_free.status_code == 403, f"Ücretsiz kurumsal 403 almalıydı, gelen: {res_c_free.status_code}"

            res_c_pro = await client.post(
                f"/api/directory/{published_id}/contact-request",
                json=contact_body,
                headers={"X-Pist-Plan": "corporate_pro"},
            )
            assert res_c_pro.status_code == 200, f"Pro kurumsal 200 almalıydı, gelen: {res_c_pro.status_code}"

            # Pilot bayrağı açıkken ücretsiz kurumsal da erişebilmeli
            os.environ["PIST_PILOT_FREE_CORPORATE_ACCESS"] = "1"
            res_c_pilot = await client.post(
                f"/api/directory/{published_id}/contact-request",
                json=contact_body,
                headers={"X-Pist-Plan": "corporate_free"},
            )
            assert res_c_pilot.status_code == 200, f"Pilot bayrağı açıkken 200 almalıydı, gelen: {res_c_pilot.status_code}"
            assert res_c_pilot.json().get("pilot_access_used") is True
        finally:
            if old_pilot is None:
                os.environ.pop("PIST_PILOT_FREE_CORPORATE_ACCESS", None)
            else:
                os.environ["PIST_PILOT_FREE_CORPORATE_ACCESS"] = old_pilot
        print("[TEST 6] POST /api/directory/{id}/contact-request (free=403, pro=200, pilot=200) -> GEÇTİ")

        # Test 7: K9 Sıralama Bağımsızlığı (Destek sırası plan türünden bağımsızdır)
        analyze_req = {
            "csv_text": BUILTIN_DEMO_CSV,
            "product_description": "B2B AI SaaS",
            "expected_receivable_amount": 0.0,
            "expected_receivable_date": None,
            "extra_cash": 0.0,
        }
        res_rank_free = await client.post("/api/analyze", json=analyze_req, headers={"X-Pist-Plan": "founder_free"})
        res_rank_pro = await client.post("/api/analyze", json=analyze_req, headers={"X-Pist-Plan": "founder_pro"})
        assert res_rank_free.status_code == 200 and res_rank_pro.status_code == 200
        ids_a = [s["id"] for s in res_rank_free.json()["money_map"]["supports"]]
        ids_b = [s["id"] for s in res_rank_pro.json()["money_map"]["supports"]]
        assert ids_a == ids_b and len(ids_a) >= 4
        assert entitlements.is_ranking_independent_of_plan() is True
        print("[TEST 7] K9 Destek/finansman sıralaması plandan bağımsız -> GEÇTİ")

        # Test 8: Regresyon — Ücretsiz kurucu destek başvuru paketine erişmeye devam eder + KVKK kilidi korunur
        res_app = await client.post(
            "/api/action/application-package",
            json={"support_id": "supp_bank_bridge", "product_description": "B2B AI SaaS"},
            headers={"X-Pist-Plan": "founder_free"},
        )
        assert res_app.status_code == 200, "Mevcut başvuru paketi ücretsiz kalmalıydı!"
        assert res_app.json()["requires_kvkk_consent"] is True

        # Dizinden alınan örnek profilin vitrini POST /api/showcase/verify'dan geçerli dönmeli
        sample_showcase = dir_data["profiles"][0]["showcase"]
        res_ver = await client.post("/api/showcase/verify", json={"showcase": sample_showcase})
        assert res_ver.status_code == 200 and res_ver.json()["is_valid"] is True
        print("[TEST 8] Regresyon (başvuru paketi ücretsiz + KVKK kilitli + örnek vitrin HMAC geçerli) -> GEÇTİ")

        import directory as directory_module

        async def _signed_showcase(company_title, vkn=None):
            res = await client.post(
                "/api/analyze",
                json={
                    "csv_text": BUILTIN_DEMO_CSV,
                    "product_description": "B2B AI SaaS",
                    "expected_receivable_amount": 0.0,
                    "expected_receivable_date": None,
                    "extra_cash": 0.0,
                    "company_title": company_title,
                    "tax_id_vkn": vkn,
                },
            )
            assert res.status_code == 200
            return res.json()["corporate_showcase"]

        # Test 9: Aynı vitrin tekrar yayınlandığında profil kimliği korunmalı (paylaşılan id kırılmamalı)
        res_repub = await client.post(
            "/api/directory/publish",
            json={**pub_payload, "product_one_liner": "Güncellenmiş tek satırlık ürün özeti."},
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_repub.status_code == 200, res_repub.text
        assert res_repub.json()["profile"]["id"] == published_id, (
            f"Tekrar yayında id değişmemeli: {published_id} -> {res_repub.json()['profile']['id']}"
        )
        live_same_sig = [
            p for p in (await client.get("/api/directory")).json()["profiles"]
            if p["signature"] == valid_showcase["signature"]
        ]
        assert len(live_same_sig) == 1, "Aynı imza için dizinde tek kayıt olmalı"
        assert live_same_sig[0]["product_one_liner"] == "Güncellenmiş tek satırlık ürün özeti."
        res_old_id = await client.post(
            f"/api/directory/{published_id}/contact-request",
            json={
                "corporate_name": "Örnek Holding İnovasyon",
                "contact_email": "inovasyon@ornekholding.com.tr",
                "message": "Tekrar yayından sonra aynı id ile talep.",
            },
            headers={"X-Pist-Plan": "corporate_pro"},
        )
        assert res_old_id.status_code == 200, f"Paylaşılan id tekrar yayından sonra çalışmalı: {res_old_id.status_code}"
        print("[TEST 9] Tekrar yayında profil kimliği korunuyor -> GEÇTİ")

        # Test 10: VKN herkese açık dizine yalnızca kurucunun açık onayıyla girer
        vkn_showcase = await _signed_showcase("VKN Onay Test A.Ş.", "5554443332")
        res_vkn_no = await client.post(
            "/api/directory/publish",
            json={
                "showcase": vkn_showcase,
                "sector": "B2B AI SaaS",
                "product_one_liner": "VKN onay testi ürünü.",
            },
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_vkn_no.status_code == 400, f"VKN onaysız yayın 400 dönmeliydi, gelen: {res_vkn_no.status_code}"
        listed = (await client.get("/api/directory")).json()["profiles"]
        assert not any(p["showcase"].get("tax_id_vkn") == "5554443332" for p in listed), "Onaysız VKN dizine girmemeli!"

        res_vkn_yes = await client.post(
            "/api/directory/publish",
            json={
                "showcase": vkn_showcase,
                "sector": "B2B AI SaaS",
                "product_one_liner": "VKN onay testi ürünü.",
                "share_vkn_in_directory": True,
            },
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_vkn_yes.status_code == 200, res_vkn_yes.text

        no_vkn_showcase = await _signed_showcase("VKN'siz Test A.Ş.", None)
        res_no_vkn = await client.post(
            "/api/directory/publish",
            json={"showcase": no_vkn_showcase, "sector": "B2B AI SaaS", "product_one_liner": "VKN'siz vitrin ürünü."},
            headers={"X-Pist-Plan": "founder_pro"},
        )
        assert res_no_vkn.status_code == 200, "VKN içermeyen vitrin onay gerektirmeden yayınlanabilmeli"

        samples_with_vkn = [p["id"] for p in listed if p["is_sample"] and p["showcase"].get("tax_id_vkn")]
        assert not samples_with_vkn, f"Örnek profiller VKN taşımamalı: {samples_with_vkn}"
        print("[TEST 10] VKN yalnızca açık onayla dizinde (onaysız=400, onaylı=200, VKN'siz=200, örnekler VKN'siz) -> GEÇTİ")

        # Test 11: İletişim talebinde geçersiz e-posta reddedilmeli
        res_bad_mail = await client.post(
            f"/api/directory/{published_id}/contact-request",
            json={"corporate_name": "Örnek Kurum", "contact_email": "bu-bir-email-degil", "message": "Pilot talebi."},
            headers={"X-Pist-Plan": "corporate_pro"},
        )
        assert res_bad_mail.status_code == 422, f"Geçersiz e-posta 422 dönmeliydi, gelen: {res_bad_mail.status_code}"
        print("[TEST 11] Geçersiz e-posta 422 -> GEÇTİ")

        # Test 12: Bellek içi dizin kapasitesi sınırlı; süresi dolan canlı kayıtlar yayında temizlenir
        assert hasattr(directory_module, "MAX_LIVE_PROFILES"), "directory.MAX_LIVE_PROFILES sınırı tanımlı olmalı"
        old_cap = directory_module.MAX_LIVE_PROFILES
        store = directory_module._DIRECTORY_STORE
        store_backup = list(store)
        try:
            # Süresi dolmuş sahte bir canlı kayıt ekle: yayında temizlenmeli
            expired_live = copy.deepcopy(store[-1])
            expired_live.id = "dir_live_expired_qa"
            expired_live.is_sample = False
            expired_live.signature = "expired-qa-signature"
            expired_live.expires_at = "2000-01-01T00:00:00+00:00"
            store.append(expired_live)

            live_now = sum(1 for p in store if not p.is_sample and not directory_module._is_expired(p.expires_at))
            directory_module.MAX_LIVE_PROFILES = live_now + 1

            cap_a = await _signed_showcase("Kapasite A A.Ş.")
            res_cap_a = await client.post(
                "/api/directory/publish",
                json={"showcase": cap_a, "sector": "B2B AI SaaS", "product_one_liner": "Kapasite testi A."},
                headers={"X-Pist-Plan": "founder_pro"},
            )
            assert res_cap_a.status_code == 200, res_cap_a.text
            assert all(p.id != "dir_live_expired_qa" for p in store), "Süresi dolan canlı kayıt yayında temizlenmeli"

            cap_b = await _signed_showcase("Kapasite B A.Ş.")
            res_cap_b = await client.post(
                "/api/directory/publish",
                json={"showcase": cap_b, "sector": "B2B AI SaaS", "product_one_liner": "Kapasite testi B."},
                headers={"X-Pist-Plan": "founder_pro"},
            )
            assert res_cap_b.status_code == 429, f"Kapasite dolunca 429 dönmeliydi, gelen: {res_cap_b.status_code}"

            # Kapasite doluyken mevcut bir kaydın güncellenmesi engellenmemeli
            res_cap_update = await client.post(
                "/api/directory/publish",
                json={"showcase": cap_a, "sector": "B2B AI SaaS", "product_one_liner": "Kapasite testi A güncel."},
                headers={"X-Pist-Plan": "founder_pro"},
            )
            assert res_cap_update.status_code == 200, "Kapasite doluyken mevcut kayıt güncellenebilmeli"
        finally:
            directory_module.MAX_LIVE_PROFILES = old_cap
            store[:] = store_backup
        print("[TEST 12] Dizin kapasite sınırı (süresi dolan temizlenir, dolu=429, güncelleme serbest) -> GEÇTİ")

        # Test 13: Plan kataloğu Faz A yetki sınırını dürüstçe açıklamalı (kimlik doğrulama Faz B)
        phase_note = (await client.get("/api/plans")).json()["phase_note"]
        assert "gerçektir" not in phase_note, "Faz A'da plan istemci başlığıyla seçildiğinden 'gerçektir' iddiası olmamalı"
        assert "X-Pist-Plan" in phase_note and "Faz B" in phase_note, phase_note
        print("[TEST 13] Plan kataloğu yetki sınırı açıklaması dürüst -> GEÇTİ")

    print("\n=== TÜM FAZ A DİZİN, GİZLİLİK VE YETKİ TESTLERİ %100 GEÇTİ! ===")


if __name__ == "__main__":
    asyncio.run(main())
