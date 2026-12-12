import React from 'react';
import { BellRing } from 'lucide-react';

function riskBorderClass(risk) {
  const val = (risk || '').toLowerCase();
  if (val === 'high') return 'risk-high';
  if (val === 'low') return 'risk-low';
  return '';
}

export default function AlertsPanel({ events, selectedId, onSelect }) {
  const alerts = events.filter((ev) => ev.is_anomaly).slice(0, 10);

  return (
    <div className="glass-panel panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            <BellRing size={17} color="#fbbf24" />
            Recent Security Alerts
          </h2>
          <span className="panel-subtitle">Click an alert to inspect AI explanation</span>
        </div>
        <span className="badge badge-anomaly mono">{alerts.length} flagged</span>
      </div>

      <div className="alerts-list">
        {alerts.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.82rem', padding: '14px 0' }}>
            No anomalies or attacks detected yet.
          </div>
        ) : (
          alerts.map((ev) => (
            <div
              key={ev.id}
              className={`alert-card ${riskBorderClass(ev.risk_level)} ${
                ev.id === selectedId ? 'selected' : ''
              }`}
              onClick={() => onSelect(ev)}
            >
              <div className="alert-top">
                <span
                  className="mono"
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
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
                <strong style={{ color: '#e2e8f0' }}>{ev.classification}:</strong>{' '}
                {ev.flagged_reasons?.[0] || 'Isolation Forest outlier'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
