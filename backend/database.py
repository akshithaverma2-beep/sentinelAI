"""SQLite persistence layer for SENTINELAI threat intelligence events."""

import json
import os
import sqlite3
from contextlib import contextmanager
from typing import Any, Dict, List, Optional

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sentinelai.db")


@contextmanager
def get_connection():
    """Yield a SQLite connection with row factory enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create the events table and indexes if they do not already exist."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                source_ip TEXT NOT NULL,
                method TEXT NOT NULL,
                endpoint TEXT NOT NULL,
                status_code INTEGER NOT NULL,
                request_frequency REAL NOT NULL,
                response_time_ms REAL NOT NULL,
                request_size_bytes INTEGER NOT NULL,
                error_rate REAL NOT NULL,
                anomaly_score REAL NOT NULL,
                is_anomaly INTEGER NOT NULL,
                classification TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                scenario_label TEXT NOT NULL,
                is_simulated INTEGER NOT NULL DEFAULT 1,
                flagged_reasons TEXT NOT NULL,
                explanation TEXT NOT NULL,
                recommendations TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp DESC)"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_events_risk ON events(risk_level)"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_events_anomaly ON events(is_anomaly)"
        )


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    """Convert a SQLite row to a JSON-serializable dictionary."""
    item = dict(row)
    item["is_anomaly"] = bool(item["is_anomaly"])
    item["is_simulated"] = bool(item["is_simulated"])
    item["flagged_reasons"] = json.loads(item["flagged_reasons"])
    item["recommendations"] = json.loads(item["recommendations"])
    return item


def insert_event(event: Dict[str, Any]) -> int:
    """Insert a single analyzed event and return its new row ID."""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO events (
                timestamp, source_ip, method, endpoint, status_code,
                request_frequency, response_time_ms, request_size_bytes, error_rate,
                anomaly_score, is_anomaly, classification, risk_level,
                scenario_label, is_simulated, flagged_reasons, explanation, recommendations
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                event["timestamp"],
                event["source_ip"],
                event["method"],
                event["endpoint"],
                int(event["status_code"]),
                float(event["request_frequency"]),
                float(event["response_time_ms"]),
                int(event["request_size_bytes"]),
                float(event["error_rate"]),
                float(event["anomaly_score"]),
                1 if event["is_anomaly"] else 0,
                event["classification"],
                event["risk_level"],
                event["scenario_label"],
                1 if event.get("is_simulated", True) else 0,
                json.dumps(event["flagged_reasons"]),
                event["explanation"],
                json.dumps(event["recommendations"]),
            ),
        )
        return int(cursor.lastrowid)


def get_events(
    limit: int = 100,
    risk_level: Optional[str] = None,
    only_anomalies: bool = False,
) -> List[Dict[str, Any]]:
    """Fetch recent events ordered newest-first with optional filters."""
    query = "SELECT * FROM events WHERE 1=1"
    params: List[Any] = []

    if risk_level and risk_level.lower() in {"low", "medium", "high"}:
        query += " AND LOWER(risk_level) = ?"
        params.append(risk_level.lower())

    if only_anomalies:
        query += " AND is_anomaly = 1"

    query += " ORDER BY id DESC LIMIT ?"
    params.append(int(limit))

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
    return [_row_to_dict(row) for row in rows]


def get_event_by_id(event_id: int) -> Optional[Dict[str, Any]]:
    """Fetch a single event by its primary key ID."""
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
    return _row_to_dict(row) if row else None


def get_stats() -> Dict[str, Any]:
    """Compute aggregate traffic and threat statistics from SQLite."""
    with get_connection() as conn:
        summary = conn.execute(
            """
            SELECT
                COUNT(*) AS total_requests,
                SUM(CASE WHEN is_anomaly = 1 THEN 1 ELSE 0 END) AS anomalies_detected,
                SUM(CASE WHEN classification = 'Confirmed Attack' THEN 1 ELSE 0 END) AS confirmed_attacks,
                SUM(CASE WHEN risk_level = 'High' THEN 1 ELSE 0 END) AS high_risk_count,
                SUM(CASE WHEN risk_level = 'Medium' THEN 1 ELSE 0 END) AS medium_risk_count,
                SUM(CASE WHEN risk_level = 'Low' THEN 1 ELSE 0 END) AS low_risk_count,
                AVG(response_time_ms) AS avg_response_time_ms,
                AVG(error_rate) AS avg_error_rate
            FROM events
            """
        ).fetchone()

    total = int(summary["total_requests"] or 0)
    anomalies = int(summary["anomalies_detected"] or 0)
    confirmed = int(summary["confirmed_attacks"] or 0)
    return {
        "total_requests": total,
        "anomalies_detected": anomalies,
        "confirmed_attacks": confirmed,
        "unconfirmed_anomalies": max(0, anomalies - confirmed),
        "high_risk_count": int(summary["high_risk_count"] or 0),
        "medium_risk_count": int(summary["medium_risk_count"] or 0),
        "low_risk_count": int(summary["low_risk_count"] or 0),
        "avg_response_time_ms": round(float(summary["avg_response_time_ms"] or 0.0), 1),
        "avg_error_rate": round(float(summary["avg_error_rate"] or 0.0) * 100, 1),
        "anomaly_rate_pct": round((anomalies / total) * 100, 1) if total > 0 else 0.0,
    }


def clear_events() -> int:
    """Delete all stored events and return the number of deleted rows."""
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM events")
        return int(cursor.rowcount)
