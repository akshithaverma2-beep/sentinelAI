"""API and ML integration tests for SENTINELAI Flask backend."""

import csv
import io
from app import app


def run_tests() -> None:
    client = app.test_client()

    # 1. Health check
    res = client.get("/api/health")
    assert res.status_code == 200, f"Health check failed: {res.status_code}"
    health = res.get_json()
    assert health["status"] == "ok"
    assert health["model"] == "Scikit-learn IsolationForest"
    assert health["demo_mode"] is True

    # 2. Reset demo data to reproducible baseline
    res = client.post("/api/demo/reset")
    assert res.status_code == 200
    reset_data = res.get_json()
    assert reset_data["seeded"] == 14

    # 3. List events & stats
    res = client.get("/api/events?limit=50")
    assert res.status_code == 200
    data = res.get_json()
    assert len(data["events"]) == 14
    assert data["stats"]["total_requests"] == 14
    assert data["stats"]["anomalies_detected"] >= 3
    assert data["stats"]["confirmed_attacks"] >= 2

    # 4. Filter by anomalies_only and risk=high
    res_anom = client.get("/api/events?anomalies_only=true")
    assert res_anom.status_code == 200
    assert all(ev["is_anomaly"] for ev in res_anom.get_json()["events"])

    res_high = client.get("/api/events?risk=high")
    assert res_high.status_code == 200
    assert all(ev["risk_level"] == "High" for ev in res_high.get_json()["events"])

    # 5. Event detail
    first_id = data["events"][0]["id"]
    res_detail = client.get(f"/api/events/{first_id}")
    assert res_detail.status_code == 200
    assert res_detail.get_json()["event"]["id"] == first_id

    res_missing = client.get("/api/events/999999")
    assert res_missing.status_code == 404

    # 6. Analyze custom normal vs attack events
    res_norm = client.post(
        "/api/events/analyze",
        json={
            "method": "GET",
            "endpoint": "/api/products",
            "status_code": 200,
            "request_frequency": 5.5,
            "response_time_ms": 120.0,
            "request_size_bytes": 1100,
            "error_rate": 0.01,
        },
    )
    assert res_norm.status_code == 201
    norm_ev = res_norm.get_json()["event"]
    assert norm_ev["classification"] == "Normal"
    assert norm_ev["risk_level"] == "Low"

    res_atk = client.post(
        "/api/events/analyze",
        json={
            "method": "POST",
            "endpoint": "/api/login",
            "status_code": 401,
            "request_frequency": 48.0,
            "response_time_ms": 180.0,
            "request_size_bytes": 620,
            "error_rate": 0.85,
        },
    )
    assert res_atk.status_code == 201
    atk_ev = res_atk.get_json()["event"]
    assert atk_ev["is_anomaly"] is True
    assert atk_ev["classification"] == "Confirmed Attack"
    assert atk_ev["risk_level"] == "High"
    assert len(atk_ev["flagged_reasons"]) >= 1
    assert len(atk_ev["recommendations"]) >= 1

    # 7. Error handling on invalid payload
    res_bad = client.post("/api/events/analyze", json={"method": "GET"})
    assert res_bad.status_code == 400

    # 8. Trigger demo scenario
    res_trig = client.post("/api/demo/trigger", json={"scenario": "anomaly_latency"})
    assert res_trig.status_code == 201
    trig_ev = res_trig.get_json()["event"]
    assert trig_ev["is_anomaly"] is True
    assert trig_ev["classification"] == "Anomaly (Unconfirmed)"

    # 9. Monitor start / status / stop
    res_start = client.post("/api/monitor/start", json={"scenario": "normal"})
    assert res_start.status_code == 200
    assert res_start.get_json()["running"] is True

    res_status = client.get("/api/monitor/status")
    assert res_status.status_code == 200
    assert res_status.get_json()["running"] is True

    res_stop = client.post("/api/monitor/stop")
    assert res_stop.status_code == 200
    assert res_stop.get_json()["running"] is False

    # 10. CSV report export
    res_csv = client.get("/api/reports/export")
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.content_type
    rows = list(csv.reader(io.StringIO(res_csv.get_data(as_text=True))))
    assert len(rows) >= 16  # header + >=15 events
    assert rows[0][0] == "ID"
    assert "AI Security Explanation" in rows[0]

    print("ALL API & ML TESTS PASSED!")


if __name__ == "__main__":
    run_tests()
