import React from 'react';
import { Terminal } from 'lucide-react';

function riskClass(risk) {
  const val = (risk || '').toLowerCase();
  if (val === 'high') return 'badge-high';
  if (val === 'medium') return 'badge-medium';
  return 'badge-low';
}

function classificationClass(classification) {
  if (classification === 'Confirmed Attack') return 'badge-attack';
  if (classification === 'Anomaly (Unconfirmed)') return 'badge-anomaly';
  return 'badge-normal';
}

function statusClass(code) {
  if (code >= 500) return 'status-code-err';
  if (code >= 400) return 'status-code-warn';
  return 'status-code-ok';
}

export default function TrafficTable({
  events,
  selectedId,
  onSelect,
  filterMode,
  onFilterChange,
}) {
  return (
    <div className="glass-panel panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            <Terminal size={17} color="#22d3ee" />
            Traffic Activity Stream
            <span className="badge badge-normal mono">{events.length}</span>
          </h2>
          <span className="panel-subtitle">
            Select any request row to inspect Isolation Forest scoring &amp; AI explanation
          </span>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Traffic filter">
          <button
            className={`tab-btn ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => onFilterChange('all')}
          >
            All
          </button>
          <button
            className={`tab-btn ${filterMode === 'anomalies' ? 'active' : ''}`}
            onClick={() => onFilterChange('anomalies')}
          >
            Anomalies
          </button>
          <button
            className={`tab-btn ${filterMode === 'high' ? 'active' : ''}`}
            onClick={() => onFilterChange('high')}
          >
            High Risk
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time (UTC)</th>
              <th>Source IP</th>
              <th>Method</th>
              <th>Endpoint</th>
              <th>Status</th>
              <th>Latency</th>
              <th>Classification</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: '28px' }}>
                  No events match the current filter.
                </td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr
                  key={ev.id}
                  className={ev.id === selectedId ? 'selected-row' : ''}
                  onClick={() => onSelect(ev)}
                >
                  <td className="mono">{ev.timestamp?.slice(11, 19) || ev.timestamp}</td>
                  <td className="mono" style={{ color: '#94a3b8' }}>
                    {ev.source_ip || '127.0.0.1'}
                  </td>
                  <td>
                    <span className="method-chip mono">{ev.method}</span>
                  </td>
                  <td
                    className="mono"
                    title={ev.endpoint}
                    style={{
                      maxWidth: 190,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ev.endpoint}
                  </td>
                  <td className={`mono ${statusClass(ev.status_code)}`}>{ev.status_code}</td>
                  <td className="mono">{Math.round(ev.response_time_ms)} ms</td>
                  <td>
                    <span className={`badge ${classificationClass(ev.classification)}`}>
                      {ev.classification}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${riskClass(ev.risk_level)}`}>
                      {ev.risk_level}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
