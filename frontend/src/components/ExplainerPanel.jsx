import React from 'react';
import { BrainCircuit, ShieldCheck } from 'lucide-react';

export default function ExplainerPanel({ event }) {
  if (!event) {
    return (
      <div className="panel">
        <h2 className="panel-title">
          <BrainCircuit size={17} color="#22d3ee" />
          AI Security Explainer
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.84rem', margin: 0 }}>
          Select any traffic event or alert to view its Isolation Forest score, feature deviations, plain-English explanation, and defensive recommendations.
        </p>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <BrainCircuit size={17} color="#22d3ee" />
          AI Security Explainer
        </h2>
        <span className="badge badge-normal mono">Event #{event.id}</span>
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
        <div className="section-label">Plain-English AI Explanation</div>
        <div className="explainer-box">{event.explanation}</div>
      </div>

      {event.flagged_reasons && event.flagged_reasons.length > 0 && (
        <div>
          <div className="section-label">Why It Was Flagged</div>
          <ul className="reason-list">
            {event.flagged_reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} />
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
