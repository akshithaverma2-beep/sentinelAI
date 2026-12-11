import React from 'react';
import { BellRing } from 'lucide-react';

export default function AlertsPanel({ events, selectedId, onSelect }) {
  const alerts = events.filter((ev) => ev.is_anomaly).slice(0, 10);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <BellRing size={17} color="#fbbf24" />
          Recent Security Alerts
        </h2>
        <span className="panel-subtitle">{alerts.length} recent flagged</span>
      </div>

      <div className="alerts-list">
        {alerts.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.82rem', padding: '12px 0' }}>
            No anomalies or attacks detected yet.
          </div>
        ) : (
          alerts.map((ev) => (
            <div
              key={ev.id}
              className={`alert-card ${ev.id === selectedId ? 'selected' : ''}`}
              onClick={() => onSelect(ev)}
            >
              <div className="alert-top">
                <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  {ev.method} {ev.endpoint}
                </span>
                <span
                  className={`badge ${
                    ev.risk_level === 'High'
                      ? 'badge-high'
                      : ev.risk_level === 'Medium'
                        ? 'badge-medium'
                        : 'badge-low'
                  }`}
                >
                  {ev.risk_level}
                </span>
              </div>
              <p className="alert-reason">
                <strong>{ev.classification}:</strong>{' '}
                {ev.flagged_reasons?.[0] || 'Isolation Forest outlier'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
