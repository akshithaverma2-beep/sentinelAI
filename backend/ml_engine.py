"""Scikit-learn Isolation Forest anomaly detection engine for SENTINELAI."""

from typing import Any, Dict, List, Tuple
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

FEATURE_NAMES = [
    "request_frequency",
    "response_time_ms",
    "request_size_bytes",
    "error_rate",
]

FEATURE_LABELS = {
    "request_frequency": "Request Frequency",
    "response_time_ms": "Response Time",
    "request_size_bytes": "Request Size",
    "error_rate": "Error Rate",
}

SUSPICIOUS_ENDPOINT_MARKERS = (
    "../",
    "/.env",
    "/wp-admin",
    "' OR",
    "<script",
    "union+select",
    "/admin/config",
)


class AnomalyDetector:
    """Trains and runs a Scikit-learn Isolation Forest on web traffic features."""

    def __init__(self, random_state: int = 42) -> None:
        self.random_state = random_state
        self.scaler = StandardScaler()
        self.model = IsolationForest(
            n_estimators=150,
            contamination=0.03,
            random_state=self.random_state,
        )
        self.baseline_mean: np.ndarray = np.zeros(len(FEATURE_NAMES))
        self.baseline_std: np.ndarray = np.ones(len(FEATURE_NAMES))
        self._train_baseline()

    def _generate_normal_baseline(self, n_samples: int = 400) -> np.ndarray:
        """Generate reproducible normal web traffic feature vectors for baseline training."""
        rng = np.random.default_rng(self.random_state)

        request_frequency = np.clip(rng.normal(loc=6.0, scale=2.2, size=n_samples), 1.0, 14.0)
        response_time_ms = np.clip(rng.normal(loc=135.0, scale=40.0, size=n_samples), 35.0, 290.0)
        request_size_bytes = np.clip(rng.normal(loc=1250.0, scale=450.0, size=n_samples), 250.0, 3200.0)
        error_rate = np.clip(rng.normal(loc=0.015, scale=0.012, size=n_samples), 0.0, 0.06)

        return np.column_stack(
            [request_frequency, response_time_ms, request_size_bytes, error_rate]
        )

    def _train_baseline(self) -> None:
        """Fit StandardScaler and IsolationForest on normal baseline traffic."""
        X_train = self._generate_normal_baseline()
        self.baseline_mean = X_train.mean(axis=0)
        self.baseline_std = np.where(X_train.std(axis=0) > 1e-6, X_train.std(axis=0), 1.0)
        X_scaled = self.scaler.fit_transform(X_train)
        self.model.fit(X_scaled)

    def _extract_vector(self, event: Dict[str, Any]) -> np.ndarray:
        return np.array(
            [
                [
                    float(event["request_frequency"]),
                    float(event["response_time_ms"]),
                    float(event["request_size_bytes"]),
                    float(event["error_rate"]),
                ]
            ],
            dtype=float,
        )

    def _detect_attack_indicators(self, event: Dict[str, Any]) -> List[str]:
        """Identify explicit attack signatures distinct from generic statistical anomalies."""
        indicators: List[str] = []
        endpoint = str(event.get("endpoint", "")).lower()
        freq = float(event["request_frequency"])
        err = float(event["error_rate"])
        size = int(event["request_size_bytes"])
        status = int(event["status_code"])

        if any(marker.lower() in endpoint for marker in SUSPICIOUS_ENDPOINT_MARKERS):
            indicators.append("Suspicious probe or injection pattern in endpoint URI")

        if endpoint in {"/api/login", "/api/auth/token", "/login"} and freq >= 22 and err >= 0.35:
            indicators.append("High-rate authentication failures indicative of brute-force or credential stuffing")

        if freq >= 40 and err >= 0.45:
            indicators.append("Sustained volumetric request burst paired with elevated error rate")

        if size >= 9000 and status in {400, 403, 413, 500}:
            indicators.append("Oversized payload rejected by application or server error")

        return indicators

    def _compute_feature_reasons(self, vector: np.ndarray) -> List[Dict[str, Any]]:
        """Measure per-feature deviation from the trained normal baseline."""
        values = vector[0]
        reasons: List[Dict[str, Any]] = []
        for idx, name in enumerate(FEATURE_NAMES):
            val = float(values[idx])
            mean = float(self.baseline_mean[idx])
            std = float(self.baseline_std[idx])
            z_score = (val - mean) / std
            if abs(z_score) >= 2.2:
                direction = "above" if z_score > 0 else "below"
                reasons.append(
                    {
                        "feature": name,
                        "label": FEATURE_LABELS[name],
                        "value": round(val, 3),
                        "baseline_mean": round(mean, 3),
                        "z_score": round(z_score, 2),
                        "summary": f"{FEATURE_LABELS[name]} ({self._format_value(name, val)}) is {abs(z_score):.1f}σ {direction} normal baseline ({self._format_value(name, mean)})",
                    }
                )
        reasons.sort(key=lambda r: abs(r["z_score"]), reverse=True)
        return reasons

    @staticmethod
    def _format_value(name: str, val: float) -> str:
        if name == "request_frequency":
            return f"{val:.1f} req/10s"
        if name == "response_time_ms":
            return f"{val:.0f} ms"
        if name == "request_size_bytes":
            return f"{int(round(val))} B"
        if name == "error_rate":
            return f"{val * 100:.1f}%"
        return str(val)

    def analyze(self, event: Dict[str, Any]) -> Tuple[Dict[str, Any], List[str]]:
        """Run Isolation Forest scoring and classify risk and anomaly vs confirmed attack."""
        vector = self._extract_vector(event)
        scaled = self.scaler.transform(vector)

        prediction = int(self.model.predict(scaled)[0])  # -1 anomaly, 1 normal
        raw_score = float(self.model.decision_function(scaled)[0])
        is_anomaly = prediction == -1

        feature_reasons = self._compute_feature_reasons(vector)
        attack_indicators = self._detect_attack_indicators(event)

        if attack_indicators and (is_anomaly or raw_score < 0.05):
            classification = "Confirmed Attack"
            is_anomaly = True
            risk_level = "High"
        elif is_anomaly:
            classification = "Anomaly (Unconfirmed)"
            if raw_score <= -0.15 or len(feature_reasons) >= 3:
                risk_level = "High"
            elif raw_score <= -0.03 or len(feature_reasons) >= 1:
                risk_level = "Medium"
            else:
                risk_level = "Low"
        else:
            classification = "Normal"
            risk_level = "Low"

        flagged_reasons = [r["summary"] for r in feature_reasons] + attack_indicators
        if is_anomaly and not flagged_reasons:
            flagged_reasons.append(
                f"Multivariate Isolation Forest outlier (decision score {raw_score:.3f})"
            )

        enriched = {
            **event,
            "anomaly_score": round(raw_score, 4),
            "is_anomaly": is_anomaly,
            "classification": classification,
            "risk_level": risk_level,
            "flagged_reasons": flagged_reasons,
        }
        return enriched, attack_indicators
