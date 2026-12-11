"""Flask API server for SENTINELAI Threat Intelligence Platform."""

import csv
import io
import os
import threading
import time
from typing import Any, Dict

from flask import Flask, Response, jsonify, request
from flask_cors import CORS

import database
from explainer import explain_event
from ml_engine import AnomalyDetector
from simulator import generate_event, generate_reproducible_demo_batch

app = Flask(__name__)
CORS(app)

detector = AnomalyDetector()
database.init_db()

_monitor_lock = threading.Lock()
_monitor_state: Dict[str, Any] = {
    "running": False,
    "interval_seconds": 2.0,
    "scenario": "auto",
}
_monitor_thread: threading.Thread | None = None


def process_and_store_event(raw_event: Dict[str, Any]) -> Dict[str, Any]:
    """Run Isolation Forest detection, explainability, and SQLite persistence."""
    enriched, attack_indicators = detector.analyze(raw_event)
    explanation, recommendations = explain_event(enriched, attack_indicators)
    enriched["explanation"] = explanation
    enriched["recommendations"] = recommendations
    event_id = database.insert_event(enriched)
    enriched["id"] = event_id
    return enriched


def _monitor_loop() -> None:
    """Background loop that generates and analyzes simulated traffic while monitoring is active."""
    while True:
        with _monitor_lock:
            if not _monitor_state["running"]:
                break
            scenario = _monitor_state["scenario"]
            interval = float(_monitor_state["interval_seconds"])

        raw_event = generate_event(scenario=scenario)
        process_and_store_event(raw_event)
        time.sleep(interval)


# Seed initial reproducible demo data if database is empty so the dashboard is immediately useful
if database.get_stats()["total_requests"] == 0:
    for demo_raw in generate_reproducible_demo_batch():
        process_and_store_event(demo_raw)


@app.errorhandler(400)
def handle_bad_request(err):
    return jsonify({"error": "Bad Request", "message": str(err)}), 400


@app.errorhandler(404)
def handle_not_found(err):
    return jsonify({"error": "Not Found", "message": str(err)}), 404


@app.errorhandler(500)
def handle_internal_error(err):
    return jsonify({"error": "Internal Server Error", "message": str(err)}), 500


@app.route("/api/health", methods=["GET"])
def health_check():
    """Health check and ML model readiness endpoint."""
    with _monitor_lock:
        running = _monitor_state["running"]
        scenario = _monitor_state["scenario"]
    return jsonify(
        {
            "status": "ok",
            "service": "SENTINELAI",
            "model": "Scikit-learn IsolationForest",
            "monitoring": running,
            "scenario": scenario,
            "demo_mode": True,
        }
    )


@app.route("/api/monitor/status", methods=["GET"])
def monitor_status():
    """Return current live monitoring state."""
    with _monitor_lock:
        return jsonify(dict(_monitor_state))


@app.route("/api/monitor/start", methods=["POST"])
def start_monitoring():
    """Start controlled simulated traffic monitoring."""
    global _monitor_thread
    payload = request.get_json(silent=True) or {}
    scenario = payload.get("scenario", "auto")
    if scenario not in {"auto", "normal", "anomaly_latency", "brute_force", "injection_probe"}:
        return jsonify({"error": f"Invalid scenario '{scenario}'."}), 400

    with _monitor_lock:
        _monitor_state["scenario"] = scenario
        if not _monitor_state["running"]:
            _monitor_state["running"] = True
            _monitor_thread = threading.Thread(target=_monitor_loop, daemon=True)
            _monitor_thread.start()
        state_copy = dict(_monitor_state)

    return jsonify({"message": "Monitoring started", **state_copy})


@app.route("/api/monitor/stop", methods=["POST"])
def stop_monitoring():
    """Stop simulated traffic monitoring."""
    with _monitor_lock:
        _monitor_state["running"] = False
        state_copy = dict(_monitor_state)
    return jsonify({"message": "Monitoring stopped", **state_copy})


@app.route("/api/events", methods=["GET"])
def list_events():
    """List recent traffic events and aggregate statistics."""
    try:
        limit = min(max(int(request.args.get("limit", 100)), 1), 500)
    except ValueError:
        return jsonify({"error": "Query parameter 'limit' must be an integer."}), 400

    risk = request.args.get("risk")
    only_anomalies = request.args.get("anomalies_only", "false").lower() == "true"

    events = database.get_events(limit=limit, risk_level=risk, only_anomalies=only_anomalies)
    stats = database.get_stats()
    with _monitor_lock:
        monitoring = _monitor_state["running"]

    return jsonify(
        {
            "events": events,
            "stats": stats,
            "monitoring": monitoring,
            "demo_mode": True,
        }
    )


@app.route("/api/events/<int:event_id>", methods=["GET"])
def get_event_detail(event_id: int):
    """Fetch a single event with full AI Security Explainer details."""
    event = database.get_event_by_id(event_id)
    if not event:
        return jsonify({"error": f"Event {event_id} not found."}), 404
    return jsonify({"event": event})


@app.route("/api/events/analyze", methods=["POST"])
def analyze_custom_event():
    """Analyze a submitted web request event using the Isolation Forest model."""
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "JSON body is required."}), 400

    required = [
        "method",
        "endpoint",
        "status_code",
        "request_frequency",
        "response_time_ms",
        "request_size_bytes",
        "error_rate",
    ]
    missing = [field for field in required if field not in payload]
    if missing:
        return jsonify({"error": f"Missing required fields: {', '.join(missing)}"}), 400

    try:
        raw_event = {
            "timestamp": payload.get("timestamp")
            or time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "source_ip": str(payload.get("source_ip", "127.0.0.1")),
            "method": str(payload["method"]).upper(),
            "endpoint": str(payload["endpoint"]),
            "status_code": int(payload["status_code"]),
            "request_frequency": float(payload["request_frequency"]),
            "response_time_ms": float(payload["response_time_ms"]),
            "request_size_bytes": int(payload["request_size_bytes"]),
            "error_rate": float(payload["error_rate"]),
            "scenario_label": str(payload.get("scenario_label", "Simulated: Custom Event")),
            "is_simulated": bool(payload.get("is_simulated", True)),
        }
    except (TypeError, ValueError) as exc:
        return jsonify({"error": f"Invalid field value: {exc}"}), 400

    analyzed = process_and_store_event(raw_event)
    return jsonify({"event": analyzed}), 201


@app.route("/api/demo/trigger", methods=["POST"])
def trigger_demo_scenario():
    """Inject a reproducible demo scenario event or full demo batch."""
    payload = request.get_json(silent=True) or {}
    scenario = payload.get("scenario", "batch")

    if scenario == "batch":
        created = [process_and_store_event(ev) for ev in generate_reproducible_demo_batch()]
        return jsonify({"message": "Loaded reproducible demo batch", "count": len(created)})

    if scenario not in {"normal", "anomaly_latency", "brute_force", "injection_probe"}:
        return jsonify({"error": f"Unknown demo scenario '{scenario}'."}), 400

    created_event = process_and_store_event(generate_event(scenario=scenario))
    return jsonify({"message": f"Triggered {scenario} event", "event": created_event}), 201


@app.route("/api/demo/reset", methods=["POST"])
def reset_demo_data():
    """Clear SQLite events and reload the reproducible baseline demo batch."""
    with _monitor_lock:
        _monitor_state["running"] = False

    deleted = database.clear_events()
    created = [process_and_store_event(ev) for ev in generate_reproducible_demo_batch()]
    return jsonify(
        {
            "message": "Demo data reset to reproducible baseline",
            "deleted": deleted,
            "seeded": len(created),
        }
    )


@app.route("/api/reports/export", methods=["GET"])
def export_csv_report():
    """Export stored threat intelligence events as a downloadable CSV report."""
    events = database.get_events(limit=1000)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "ID",
            "Timestamp",
            "Source IP",
            "Method",
            "Endpoint",
            "Status Code",
            "Request Frequency (req/10s)",
            "Response Time (ms)",
            "Request Size (bytes)",
            "Error Rate",
            "Isolation Forest Score",
            "Is Anomaly",
            "Classification",
            "Risk Level",
            "Scenario Label",
            "Flagged Reasons",
            "AI Security Explanation",
            "Defensive Recommendations",
        ]
    )

    for ev in events:
        writer.writerow(
            [
                ev["id"],
                ev["timestamp"],
                ev["source_ip"],
                ev["method"],
                ev["endpoint"],
                ev["status_code"],
                ev["request_frequency"],
                ev["response_time_ms"],
                ev["request_size_bytes"],
                ev["error_rate"],
                ev["anomaly_score"],
                ev["is_anomaly"],
                ev["classification"],
                ev["risk_level"],
                ev["scenario_label"],
                " | ".join(ev["flagged_reasons"]),
                ev["explanation"],
                " | ".join(ev["recommendations"]),
            ]
        )

    csv_content = output.getvalue()
    output.close()

    return Response(
        csv_content,
        mimetype="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=sentinelai_threat_report.csv"
        },
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
