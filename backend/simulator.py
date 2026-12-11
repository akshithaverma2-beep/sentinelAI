"""Controlled, reproducible simulated web traffic generator for SENTINELAI Demo Mode."""

from datetime import datetime, timezone
import random
from typing import Any, Dict, List

NORMAL_ENDPOINTS = [
    ("GET", "/api/health", 200),
    ("GET", "/api/products", 200),
    ("GET", "/api/dashboard/summary", 200),
    ("POST", "/api/cart/items", 201),
    ("GET", "/api/user/profile", 200),
    ("PUT", "/api/user/preferences", 200),
    ("GET", "/api/orders/recent", 200),
]

NORMAL_IPS = [
    "10.0.14.22",
    "10.0.14.45",
    "192.168.10.18",
    "192.168.10.74",
    "172.16.4.19",
]

THREAT_IPS = [
    "203.0.113.42",
    "198.51.100.77",
    "192.0.2.155",
]


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def generate_event(scenario: str = "auto", rng: random.Random | None = None) -> Dict[str, Any]:
    """Generate a single simulated web request event for the given scenario."""
    r = rng or random

    if scenario == "auto":
        roll = r.random()
        if roll < 0.72:
            scenario = "normal"
        elif roll < 0.84:
            scenario = "anomaly_latency"
        elif roll < 0.93:
            scenario = "brute_force"
        else:
            scenario = "injection_probe"

    if scenario == "brute_force":
        return {
            "timestamp": _utc_now_iso(),
            "source_ip": r.choice(THREAT_IPS),
            "method": "POST",
            "endpoint": r.choice(["/api/login", "/api/auth/token"]),
            "status_code": 401,
            "request_frequency": round(r.uniform(32.0, 56.0), 1),
            "response_time_ms": round(r.uniform(95.0, 240.0), 1),
            "request_size_bytes": r.randint(420, 950),
            "error_rate": round(r.uniform(0.62, 0.92), 3),
            "scenario_label": "Simulated: Brute-Force Burst",
            "is_simulated": True,
        }

    if scenario == "injection_probe":
        probe_endpoint, status = r.choice(
            [
                ("/api/users?id=1' OR '1'='1", 400),
                ("/../../.env", 403),
                ("/api/admin/config", 403),
                ("/api/search?q=<script>alert(1)</script>", 400),
            ]
        )
        return {
            "timestamp": _utc_now_iso(),
            "source_ip": r.choice(THREAT_IPS),
            "method": r.choice(["GET", "POST"]),
            "endpoint": probe_endpoint,
            "status_code": status,
            "request_frequency": round(r.uniform(14.0, 28.0), 1),
            "response_time_ms": round(r.uniform(220.0, 680.0), 1),
            "request_size_bytes": r.randint(9500, 19500),
            "error_rate": round(r.uniform(0.45, 0.85), 3),
            "scenario_label": "Simulated: Injection / Path Probe",
            "is_simulated": True,
        }

    if scenario == "anomaly_latency":
        return {
            "timestamp": _utc_now_iso(),
            "source_ip": r.choice(NORMAL_IPS),
            "method": r.choice(["GET", "POST"]),
            "endpoint": r.choice(["/api/reports/archive", "/api/analytics/export"]),
            "status_code": 200,
            "request_frequency": round(r.uniform(16.0, 24.0), 1),
            "response_time_ms": round(r.uniform(980.0, 1850.0), 1),
            "request_size_bytes": r.randint(5200, 8200),
            "error_rate": round(r.uniform(0.01, 0.05), 3),
            "scenario_label": "Simulated: Latency & Payload Anomaly",
            "is_simulated": True,
        }

    # Default: normal baseline traffic
    method, endpoint, status = r.choice(NORMAL_ENDPOINTS)
    return {
        "timestamp": _utc_now_iso(),
        "source_ip": r.choice(NORMAL_IPS),
        "method": method,
        "endpoint": endpoint,
        "status_code": status,
        "request_frequency": round(r.uniform(2.5, 10.5), 1),
        "response_time_ms": round(r.uniform(55.0, 210.0), 1),
        "request_size_bytes": r.randint(400, 2400),
        "error_rate": round(r.uniform(0.0, 0.035), 3),
        "scenario_label": "Simulated: Normal Baseline",
        "is_simulated": True,
    }


def generate_reproducible_demo_batch(seed: int = 2026) -> List[Dict[str, Any]]:
    """Generate a reproducible offline demo sequence of normal, anomalous, and attack events."""
    rng = random.Random(seed)
    sequence = [
        "normal",
        "normal",
        "normal",
        "anomaly_latency",
        "normal",
        "brute_force",
        "normal",
        "normal",
        "injection_probe",
        "normal",
        "anomaly_latency",
        "normal",
        "brute_force",
        "normal",
    ]
    return [generate_event(scenario=sc, rng=rng) for sc in sequence]
