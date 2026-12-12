import React from 'react';
import { BrainCircuit, ShieldCheck, AlertOctagon, Sparkles } from 'lucide-react';

function riskBadgeClass(risk) {
  const val = (risk || '').toLowerCase();
  if (val === 'high') return 'badge-high';
  if (val === 'medium') return 'badge-medium';
  return 'badge-low';
}

export default function ExplainerPanel({ event }) {
  if (!event) {
    return (
      <div className="glass-panel panel explainer-panel">
        <h2 className="panel-title">
          <BrainCircuit size={17} color="#a78bfa" />
          AI Security Explainer
        </h2>
        <p style={{ color: '#94a3b8', fontSize: '0.83rem', margin: 0, lineHeight: 1.55 }}>
          Select any traffic event or security alert to inspect its Isolation Forest anomaly score, feature deviations, plain-English AI explanation, and defensive recommendations.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel panel explainer-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            <BrainCircuit size={17} color="#a78bfa" />
            AI Security Explainer
          </h2>
          <span className="panel-subtitle">
            {event.scenario_label || 'Real-time ML telemetry analysis'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className={`badge ${riskBadgeClass(event.risk_level)}`}>
            {event.risk_level} Risk
          </span>
          <span className="badge badge-ai mono">#{event.id}</span>
        </div>
      </div>

      <div className="meta-grid">
        <div className="meta-item">
          <span>Classification</span>
          <strong>{event.classification}</strong>
        </div>
        <div className="meta-item">
          <span>Isolation Forest Score</span>
          <strong className="mono">{event.anomaly_score}</strong>
        </div>
        <div className="meta-item">
          <span>Freq / Error Rate</span>
          <strong className="mono">
            {event.request_frequency} req/10s · {(event.error_rate * 100).toFixed(1)}%
          </strong>
        </div>
        <div className="meta-item">
          <span>Latency / Payload</span>
          <strong className="mono">
            {Math.round(event.response_time_ms)} ms · {event.request_size_bytes} B
          </strong>
        </div>
      </div>

      <div>
        <div className="section-label">
          <Sparkles size={13} color="#a78bfa" />
          Plain-English AI Explanation
        </div>
        <div className="explainer-box">{event.explanation}</div>
      </div>

      {event.flagged_reasons && event.flagged_reasons.length > 0 && (
        <div>
          <div className="section-label" style={{ color: '#fbbf24' }}>
            <AlertOctagon size={13} color="#fbbf24" />
            Why It Was Flagged
          </div>
          <ul className="reason-list">
            {event.flagged_reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <div className="section-label" style={{ color: '#34d399' }}>
          <ShieldCheck size={13} color="#34d399" />
          Safe Defensive Recommendations
        </div>
        <ul className="rec-list">
          {(event.recommendations || []).map((rec, idx) => (
            <li key={idx}>{rec}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
