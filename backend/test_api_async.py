import os
import sys
import copy
import asyncio
import logging
import datetime
import httpx

sys.path.insert(0, os.path.dirname(__file__))

from main import app
from engine import sign_showcase_payload


class MemoryLogHandler(logging.Handler):
    def __init__(self):
        super().__init__()
        self.records = []

    def emit(self, record):
        self.records.append(self.format(record))


async def main():
    print("=== ASYNC HTTPX FASTAPI TESTLERI BASLIYOR (PARTI 1) ===")
    log_handler = MemoryLogHandler()
    root_logger = logging.getLogger()
    root_logger.addHandler(log_handler)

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
        assert "Trendyol" not in demo_data["csv_text"], "Demo CSV'de gercek musteri adi olmamali"

        # 3. POST /api/analyze (Şirket Kimliği + Log Sızıntı Testi için hassas satır)
        sensitive_marker = "GIZLI_BORDRO_AHMET_YILMAZ_999111"
        header = demo_data["csv_text"].splitlines()[0].lower()
        extra_row = (
            f"\ntxn_99,2026-11-29,{sensitive_marker},-1000,463250"
            if header.startswith("id,")
            else f"\n2026-11-29,{sensitive_marker},-1000,463250"
        )
        csv_with_sensitive = demo_data["csv_text"] + extra_row
        req_body = {
            "csv_text": csv_with_sensitive,
            "product_description": demo_data["product_description"],
            "expected_receivable_amount": 0.0,
            "expected_receivable_date": None,
            "extra_cash": 0.0,
            "company_title": "Test Teknoloji A.Ş.",
            "tax_id_vkn": "9876543210",
            "include_runway_band": False,
        }
        res_analyze = await client.post("/api/analyze", json=req_body)
        print("[TEST 3] POST /api/analyze ->", res_analyze.status_code)
        assert res_analyze.status_code == 200
        analyze_data = res_analyze.json()
        showcase = analyze_data["corporate_showcase"]
        assert "runway_months" not in showcase, "Kurumsal vitrinde runway_months olamaz!"
        assert "cash_gap_amount" not in showcase, "Kurumsal vitrinde cash_gap_amount olamaz!"
        assert showcase["company_title"] == "Test Teknoloji A.Ş."
        assert showcase["signature"]

        # 4. POST /api/showcase/verify (Geçerli, Kurcalanmış, Süresi Dolmuş)
        res_verify = await client.post("/api/showcase/verify", json={"showcase": showcase})
        print("[TEST 4a] POST /api/showcase/verify (Geçerli) ->", res_verify.status_code)
        assert res_verify.status_code == 200
        v_ok = res_verify.json()
        assert v_ok["is_valid"] is True and v_ok["is_expired"] is False
        assert v_ok["status_label"] == "Pist tarafından üretildiği ve sonradan değiştirilmediği doğrulandı; içerik kurucu beyanıdır."

        # 4b. Kurcalanmış paket
        tampered = copy.deepcopy(showcase)
        tampered["hygiene_tier"] = "Seviye A" if tampered["hygiene_tier"] != "Seviye A" else "Seviye C"
        res_tamper = await client.post("/api/showcase/verify", json={"showcase": tampered})
        print("[TEST 4b] POST /api/showcase/verify (Kurcalanmış) ->", res_tamper.status_code)
        assert res_tamper.status_code == 200
        assert res_tamper.json()["is_valid"] is False

        # 4c. Süresi dolmuş paket
        expired = copy.deepcopy(showcase)
        expired["expires_at"] = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=2)).isoformat()
        exp_payload = copy.deepcopy(expired)
        exp_payload.pop("signature", None)
        expired["signature"] = sign_showcase_payload(exp_payload)
        res_exp = await client.post("/api/showcase/verify", json={"showcase": expired})
        print("[TEST 4c] POST /api/showcase/verify (Süresi Dolmuş) ->", res_exp.status_code)
        assert res_exp.status_code == 200
        assert res_exp.json()["is_expired"] is True and res_exp.json()["is_valid"] is False

        # 5. POST /api/simulate (scenario hem tekil string hem liste kabul etmeli)
        sim_body_list = {
            "transactions": analyze_data["transactions"],
            "current_balance": analyze_data["metrics"]["current_balance"],
            "expected_receivable_amount": 0.0,
            "expected_receivable_date": None,
            "extra_cash": 0.0,
            "scenario": ["usd_plus_25"],
        }
        res_sim_list = await client.post("/api/simulate", json=sim_body_list)
        print("[TEST 5a] POST /api/simulate (list) ->", res_sim_list.status_code)
        assert res_sim_list.status_code == 200
        assert res_sim_list.json()["metrics"]["runway_months"] < analyze_data["metrics"]["runway_months"]

        sim_body_str = copy.deepcopy(sim_body_list)
        sim_body_str["scenario"] = "usd_plus_25"
        res_sim_str = await client.post("/api/simulate", json=sim_body_str)
        print("[TEST 5b] POST /api/simulate (string coercion) ->", res_sim_str.status_code)
        assert res_sim_str.status_code == 200
        assert res_sim_str.json()["metrics"]["runway_months"] == res_sim_list.json()["metrics"]["runway_months"]

        sim_body_combo = copy.deepcopy(sim_body_list)
        sim_body_combo["scenario"] = ["usd_plus_25", "lose_top_customer"]
        res_sim_combo = await client.post("/api/simulate", json=sim_body_combo)
        print("[TEST 5c] POST /api/simulate (multi-scenario combo) ->", res_sim_combo.status_code)
        assert res_sim_combo.status_code == 200
        assert res_sim_combo.json()["metrics"]["runway_months"] < res_sim_list.json()["metrics"]["runway_months"]

        # 6. POST /api/action/sales-message (Kişi adı olmamalı, gerçek kurum adı korunmalı)
        msg_body = {
            "corporate_id": "corp_garanti",
            "product_description": "B2B müşteri hizmetleri yapay zeka asistanı",
        }
        res_msg = await client.post("/api/action/sales-message", json=msg_body)
        print("[TEST 6] POST /api/action/sales-message ->", res_msg.status_code)
        assert res_msg.status_code == 200
        msg_data = res_msg.json()
        assert "Garanti BBVA" in msg_data["subject"]

        # 7. POST /api/action/application-package (KVKK Aydınlatma + BDDK/SPK çekincesi)
        pkg_body = {
            "support_id": "supp_bank_bridge",
            "product_description": "B2B müşteri hizmetleri yapay zeka asistanı",
        }
        res_pkg = await client.post("/api/action/application-package", json=pkg_body)
        print("[TEST 7] POST /api/action/application-package ->", res_pkg.status_code)
        assert res_pkg.status_code == 200
        pkg_data = res_pkg.json()
        assert pkg_data["requires_kvkk_consent"] is True
        assert "kvkk_notice" in pkg_data and "hukuk" in pkg_data["kvkk_notice"].lower()

        # 8. LOG SIZINTI TESTİ (Hata durumunda dahi ham CSV loglara yazılmamalı!)
        bad_req = {"csv_text": f"   \n{sensitive_marker}   "}
        await client.post("/api/analyze", json=bad_req)
        all_logs = "\n".join(log_handler.records)
        assert sensitive_marker not in all_logs, "KVKK İHLALİ: Ham CSV/bordro içeriği sunucu loglarına sızdı!"
        print("[TEST 8] LOG SIZINTI TESTİ (KVKK) -> BAŞARILI (0 sızıntı)")

    root_logger.removeHandler(log_handler)
    print("\n=== TÜM PARTİ 1 FASTAPI API TESTLERİ %100 BAŞARIYLA TAMAMLANDI! ===")


if __name__ == "__main__":
    asyncio.run(main())
