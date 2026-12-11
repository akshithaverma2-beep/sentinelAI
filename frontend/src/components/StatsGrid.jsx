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
      sub: 'Stored in SQLite',
      icon: <Activity size={16} color="#22d3ee" />,
    },
    {
      label: 'Anomalies Detected',
      value: stats.anomalies_detected ?? 0,
      sub: `${stats.anomaly_rate_pct ?? 0}% of traffic (${stats.unconfirmed_anomalies ?? 0} unconfirmed)`,
      icon: <AlertTriangle size={16} color="#fbbf24" />,
    },
    {
      label: 'Confirmed Attacks',
      value: stats.confirmed_attacks ?? 0,
      sub: `${stats.high_risk_count ?? 0} High-risk events`,
      icon: <ShieldX size={16} color="#fb7185" />,
    },
    {
      label: 'Avg Response Time',
      value: `${stats.avg_response_time_ms ?? 0} ms`,
      sub: 'Baseline ~135 ms',
      icon: <Clock size={16} color="#34d399" />,
    },
    {
      label: 'Avg Error Rate',
      value: `${stats.avg_error_rate ?? 0}%`,
      sub: 'Rolling request error ratio',
      icon: <ServerCrash size={16} color="#94a3b8" />,
    },
  ];

  return (
    <section className="stats-grid">
      {cards.map((card) => (
        <div className="stat-card" key={card.label}>
          <div className="stat-header">
            <span>{card.label}</span>
            {card.icon}
          </div>
          <div className="stat-value mono">{card.value}</div>
          <div className="stat-sub">{card.sub}</div>
        </div>
      ))}
    </section>
  );
}
