import os
import sys
import asyncio
import httpx

sys.path.insert(0, os.path.dirname(__file__))

from main import app

async def main():
    print("=== ASYNC HTTPX FASTAPI TESTLERI BASLIYOR ===")
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. GET /health
        res = await client.get("/health")
        print("[TEST 1] GET /health ->", res.status_code, res.json())
        assert res.status_code == 200

        # 2. GET /api/demo-csv
        res_demo = await client.get("/api/demo-csv")
        print("[TEST 2] GET /api/demo-csv ->", res_demo.status_code)
        assert res_demo.status_code == 200
        demo_data = res_demo.json()

        # 3. POST /api/analyze
        req_body = {
            "csv_text": demo_data["csv_text"],
            "product_description": demo_data["product_description"],
            "expected_receivable_amount": 0.0,
            "expected_receivable_date": None,
            "extra_cash": 0.0,
        }
        res_analyze = await client.post("/api/analyze", json=req_body)
        print("[TEST 3] POST /api/analyze ->", res_analyze.status_code)
        assert res_analyze.status_code == 200
        analyze_data = res_analyze.json()
        print("  -> Runway:", analyze_data["metrics"]["runway_months"], "Ay")
        print("  -> Açık Tarihi:", analyze_data["metrics"]["cash_gap_date"])
        print("  -> Açık Tutarı:", analyze_data["metrics"]["cash_gap_amount"], "TL")
        print("  -> Para Haritası Öncelikli Kolon:", analyze_data["money_map"]["priority_side"])
        print("  -> Destek Sayısı:", len(analyze_data["money_map"]["supports"]))
        print("  -> Kurumsal Sayısı:", len(analyze_data["money_map"]["corporates"]))
        print("  -> Kurumsal Vitrin Rozet:", analyze_data["corporate_showcase"]["hygiene_badge"])
        assert "runway_months" not in analyze_data["corporate_showcase"], "Kurumsal vitrinde runway olamaz!"

        # 4. POST /api/simulate (Kur Şoku USD +%25)
        sim_body = {
            "transactions": analyze_data["transactions"],
            "current_balance": analyze_data["metrics"]["current_balance"],
            "expected_receivable_amount": 0.0,
            "expected_receivable_date": None,
            "extra_cash": 0.0,
            "fx_scenario": "usd_plus_25",
        }
        res_sim = await client.post("/api/simulate", json=sim_body)
        print("[TEST 4] POST /api/simulate ->", res_sim.status_code)
        assert res_sim.status_code == 200
        sim_data = res_sim.json()
        print("  -> Simüle Runway:", sim_data["metrics"]["runway_months"], "Ay")
        assert sim_data["metrics"]["runway_months"] < analyze_data["metrics"]["runway_months"]

        # 5. POST /api/action/sales-message
        msg_body = {
            "corporate_id": "corp_garanti",
            "product_description": "B2B müşteri hizmetleri yapay zeka asistanı"
        }
        res_msg = await client.post("/api/action/sales-message", json=msg_body)
        print("[TEST 5] POST /api/action/sales-message ->", res_msg.status_code)
        assert res_msg.status_code == 200
        msg_data = res_msg.json()
        print("  -> Satış Mesajı Başlığı:", msg_data["subject"])
        print("  -> Hedef Rol:", msg_data["target_role"])
        assert "Garanti BBVA" in msg_data["subject"]

        # 6. POST /api/action/application-package
        pkg_body = {
            "support_id": "supp_bank_bridge",
            "product_description": "B2B müşteri hizmetleri yapay zeka asistanı"
        }
        res_pkg = await client.post("/api/action/application-package", json=pkg_body)
        print("[TEST 6] POST /api/action/application-package ->", res_pkg.status_code)
        assert res_pkg.status_code == 200
        pkg_data = res_pkg.json()
        print("  -> Başvuru Paketi:", pkg_data["title"])
        print("  -> Zorunlu KVKK Onayı Var mı?:", pkg_data["requires_kvkk_consent"])
        assert pkg_data["requires_kvkk_consent"] == True

    print("\n=== TÜM FINAL FASTAPI API TESTLERİ %100 BAŞARIYLA TAMAMLANDI! ===")

if __name__ == "__main__":
    asyncio.run(main())
