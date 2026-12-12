import React from 'react';
import {
  Activity,
  AlertTriangle,
  ShieldX,
  Clock,
  ServerCrash,
} from 'lucide-react';

export default function StatsGrid({ stats }) {
  const cards = [
    {
      label: 'Total Requests',
      value: stats.total_requests ?? 0,
      sub: 'Persisted in SQLite telemetry',
      accent: '#22d3ee',
      icon: <Activity size={16} color="#22d3ee" />,
    },
    {
      label: 'Anomalies Detected',
      value: stats.anomalies_detected ?? 0,
      sub: `${stats.anomaly_rate_pct ?? 0}% of traffic (${stats.unconfirmed_anomalies ?? 0} unconfirmed)`,
      accent: '#fbbf24',
      icon: <AlertTriangle size={16} color="#fbbf24" />,
    },
    {
      label: 'Confirmed Attacks',
      value: stats.confirmed_attacks ?? 0,
      sub: `${stats.high_risk_count ?? 0} high-risk events flagged`,
      accent: '#fb7185',
      icon: <ShieldX size={16} color="#fb7185" />,
    },
    {
      label: 'Avg Response Time',
      value: `${stats.avg_response_time_ms ?? 0} ms`,
      sub: 'Healthy baseline ~135 ms',
      accent: '#34d399',
      icon: <Clock size={16} color="#34d399" />,
    },
    {
      label: 'Avg Error Rate',
      value: `${stats.avg_error_rate ?? 0}%`,
      sub: 'Rolling HTTP error ratio',
      accent: '#a78bfa',
      icon: <ServerCrash size={16} color="#a78bfa" />,
    },
  ];

  return (
    <section className="stats-grid" aria-label="Key Security Statistics">
      {cards.map((card) => (
        <div
          className="glass-panel stat-card"
          key={card.label}
          style={{ '--accent-color': card.accent }}
        >
          <div className="stat-header">
            <span>{card.label}</span>
            <span className="stat-icon-wrap">{card.icon}</span>
          </div>
          <div className="stat-value mono">{card.value}</div>
          <div className="stat-sub">{card.sub}</div>
        </div>
      ))}
    </section>
  );
}
