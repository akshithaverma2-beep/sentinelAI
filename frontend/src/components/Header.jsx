import React, { useState } from 'react';
import {
  ShieldAlert,
  Play,
  Square,
  Download,
  RotateCcw,
  FlaskConical,
  Zap,
  Cpu,
  CheckCircle2,
  Clock,
  Flame,
  Bug,
  Layers,
} from 'lucide-react';

const SCENARIO_CARDS = [
  {
    id: 'normal',
    title: 'Normal Traffic',
    desc: 'Baseline healthy requests',
    icon: CheckCircle2,
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.14)',
  },
  {
    id: 'anomaly_latency',
    title: 'Unusual Latency',
    desc: 'Latency & payload spike',
    icon: Clock,
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.14)',
  },
  {
    id: 'brute_force',
    title: 'Brute Force',
    desc: 'Auth burst & 401 flood',
    icon: Flame,
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.15)',
  },
  {
    id: 'injection_probe',
    title: 'Injection Probe',
    desc: 'SQLi / path traversal',
    icon: Bug,
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.16)',
  },
  {
    id: 'batch',
    title: 'Batch Simulation',
    desc: 'Full 14-event demo suite',
    icon: Layers,
    color: '#a78bfa',
    bg: 'rgba(139, 92, 246, 0.18)',
    isBatch: true,
  },
];

export default function Header({
  monitoring,
  scenario,
  onScenarioChange,
  onStart,
  onStop,
  onTriggerDemo,
  onResetDemo,
  exportUrl,
  busy,
}) {
  const [demoScenario, setDemoScenario] = useState('brute_force');

  return (
    <>
      <header className="glass-panel top-header">
        <div className="brand-group">
          <div className="brand-icon">
            <ShieldAlert size={24} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">SENTINELAI</h1>
              <span className="demo-pill">Simulated Demo Mode</span>
              <span className="engine-pill">
                <Cpu size={12} />
                Isolation Forest ML
              </span>
            </div>
            <p className="brand-subtitle">
              AI-Powered Cybersecurity Command Center · Real-Time Anomaly &amp; Threat Intelligence
            </p>
          </div>
        </div>

        <div className="header-controls">
          <span className={`status-pill ${monitoring ? 'active' : 'paused'}`}>
            <span className="pulse-dot" />
            {monitoring ? 'Live Monitoring' : 'Standby'}
          </span>

          <select
            aria-label="Monitoring traffic scenario"
            className="select-input"
            value={scenario}
            onChange={(e) => onScenarioChange(e.target.value)}
            disabled={monitoring || busy}
          >
            <option value="auto">Mixed Stream (Auto)</option>
            <option value="normal">Normal Baseline</option>
            <option value="anomaly_latency">Unusual Latency</option>
            <option value="brute_force">Brute-Force Attack</option>
            <option value="injection_probe">Injection / Path Probe</option>
          </select>

          {!monitoring ? (
            <button
              className="btn btn-primary"
              onClick={onStart}
              disabled={busy}
            >
              <Play size={14} />
              Start Monitoring
            </button>
          ) : (
            <button
              className="btn btn-danger"
              onClick={onStop}
              disabled={busy}
            >
              <Square size={14} />
              Stop Monitoring
            </button>
          )}

          <a className="btn btn-ghost" href={exportUrl} download>
            <Download size={14} />
            Export CSV
          </a>
        </div>
      </header>

      <section className="glass-panel sim-center" aria-label="Simulation Center">
        <div className="sim-top">
          <div className="sim-title-group">
            <div className="sim-icon-badge">
              <FlaskConical size={16} />
            </div>
            <div>
              <h2 className="sim-title">
                Simulation Center
                <span className="badge badge-ai">Real-Time ML Scoring</span>
              </h2>
              <p className="sim-subtitle">
                Inject controlled traffic scenarios or a full 14-event batch scored live by Scikit-learn Isolation Forest.
              </p>
            </div>
          </div>

          <div className="sim-custom-run">
            <select
              aria-label="Demo scenario selector"
              className="select-input"
              value={demoScenario}
              onChange={(e) => setDemoScenario(e.target.value)}
              disabled={busy}
            >
              <option value="normal">Normal Traffic</option>
              <option value="anomaly_latency">Unusual Latency</option>
              <option value="brute_force">Brute Force Burst</option>
              <option value="injection_probe">Injection Probe</option>
              <option value="batch">Batch Simulation (14 Events)</option>
            </select>
            <button
              className="btn btn-primary"
              onClick={() => onTriggerDemo(demoScenario)}
              disabled={busy}
            >
              <Zap size={14} />
              Run Scenario
            </button>
            <button
              className="btn btn-ghost"
              onClick={onResetDemo}
              disabled={busy}
            >
              <RotateCcw size={14} />
              Reset Demo
            </button>
          </div>
        </div>

        <div className="sim-scenarios-grid">
          {SCENARIO_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sim-card-btn ${item.isBatch ? 'sim-batch' : ''}`}
                onClick={() => onTriggerDemo(item.id)}
                disabled={busy}
              >
                <span
                  className="sim-card-icon"
                  style={{ background: item.bg, color: item.color }}
                >
                  <Icon size={16} />
                </span>
                <span>
                  <span className="sim-card-title">{item.title}</span>
                  <span className="sim-card-desc">{item.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
