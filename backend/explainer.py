"""Local, zero-external-API Explainable AI Security Explainer for SENTINELAI."""

from typing import Any, Dict, List, Tuple


def explain_event(
    event: Dict[str, Any], attack_indicators: List[str]
) -> Tuple[str, List[str]]:
    """Generate a plain-English security explanation and safe defensive recommendations."""
    classification = event["classification"]
    risk_level = event["risk_level"]
    endpoint = event["endpoint"]
    method = event["method"]
    status = int(event["status_code"])
    freq = float(event["request_frequency"])
    latency = float(event["response_time_ms"])
    size = int(event["request_size_bytes"])
    err_pct = float(event["error_rate"]) * 100
    score = float(event["anomaly_score"])
    reasons: List[str] = event.get("flagged_reasons", [])

    if classification == "Normal":
        explanation = (
            f"Normal traffic observed on {method} {endpoint} (HTTP {status}). "
            f"The Isolation Forest model scored this request at {score:.3f} (within the normal baseline), "
            f"with {freq:.1f} req/10s, {latency:.0f} ms latency, {size} B payload, and {err_pct:.1f}% error rate."
        )
        recommendations = [
            "No action required. Continue passive baseline monitoring.",
            "Keep logging enabled to maintain accurate Isolation Forest baseline drift tracking.",
        ]
        return explanation, recommendations

    reason_text = "; ".join(reasons[:3]) if reasons else "unusual multivariate feature combination"

    if classification == "Confirmed Attack":
        explanation = (
            f"CONFIRMED ATTACK ({risk_level} Risk) on {method} {endpoint} (HTTP {status}). "
            f"Both the Isolation Forest model (anomaly score {score:.3f}) and explicit threat indicators "
            f"flagged this activity: {reason_text}. "
            f"Unlike a benign traffic spike, this pattern matches known hostile behavior and requires defensive review."
        )
        recommendations = _build_attack_recommendations(endpoint, attack_indicators, freq, size)
        return explanation, recommendations

    # Anomaly (Unconfirmed)
    explanation = (
        f"UNCONFIRMED ANOMALY ({risk_level} Risk) on {method} {endpoint} (HTTP {status}). "
        f"The Isolation Forest model flagged a statistical deviation (score {score:.3f}) due to: {reason_text}. "
        f"No explicit attack signature was matched, so this may be a legitimate traffic burst, slow backend query, or early reconnaissance."
    )
    recommendations = [
        f"Inspect recent logs for source IP {event['source_ip']} and endpoint {endpoint} before applying blocks.",
        "Verify whether a scheduled batch job, large file upload, or upstream latency caused the deviation.",
        "Apply temporary rate-limiting in monitor-only mode if elevated request frequency persists.",
    ]
    return explanation, recommendations


def _build_attack_recommendations(
    endpoint: str,
    attack_indicators: List[str],
    freq: float,
    size: int,
) -> List[str]:
    """Return safe, non-destructive defensive recommendations tailored to the attack type."""
    recs: List[str] = []
    joined = " ".join(attack_indicators).lower()

    if "brute-force" in joined or "login" in endpoint.lower():
        recs.append("Enable progressive rate-limiting and temporary account lockout on authentication endpoints.")
        recs.append("Require MFA or CAPTCHA challenge after repeated failed login attempts.")
    if "probe" in joined or "injection" in joined:
        recs.append("Review WAF rules to block path traversal, SQL injection, and sensitive file probes.")
        recs.append("Ensure strict server-side input validation and parameterized database queries.")
    if "volumetric" in joined or freq >= 40:
        recs.append("Apply per-IP burst rate limiting at the reverse proxy or API gateway.")
    if size >= 9000:
        recs.append("Enforce strict maximum request body size limits (e.g., 413 Payload Too Large) at the edge.")

    if not recs:
        recs.append("Isolate and audit the source IP activity in your web server access logs.")
    recs.append("Verify affected endpoint health and confirm no unauthorized state changes occurred.")
    return recs
