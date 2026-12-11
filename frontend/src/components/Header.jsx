import React, { useState } from 'react';
import {
  ShieldAlert,
  Play,
  Square,
  Download,
  RotateCcw,
  FlaskConical,
  Zap,
} from 'lucide-react';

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
      <header className="top-header">
        <div className="brand-group">
          <div className="brand-icon">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h1 className="brand-title">
              SENTINELAI
              <span className="demo-pill">Simulated Demo Mode</span>
            </h1>
            <p className="brand-subtitle">
              Explainable AI-Powered Web Application Threat Intelligence Platform
            </p>
          </div>
        </div>

        <div className="header-controls">
          <span className={`status-pill ${monitoring ? 'active' : 'paused'}`}>
            <span className="pulse-dot" />
            {monitoring ? 'Monitoring Active' : 'Monitoring Paused'}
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
            <option value="anomaly_latency">Latency & Payload Anomaly</option>
            <option value="brute_force">Brute-Force Attack</option>
            <option value="injection_probe">Injection / Path Probe</option>
          </select>

          {!monitoring ? (
            <button
              className="btn btn-primary"
              onClick={onStart}
              disabled={busy}
            >
              <Play size={15} />
              Start Monitoring
            </button>
          ) : (
            <button
              className="btn btn-danger"
              onClick={onStop}
              disabled={busy}
            >
              <Square size={15} />
              Stop Monitoring
            </button>
          )}

          <a className="btn btn-ghost" href={exportUrl} download>
            <Download size={15} />
            Export CSV
          </a>
        </div>
      </header>

      <div className="demo-bar">
        <div className="demo-bar-label">
          <FlaskConical size={16} color="#22d3ee" />
          <span>
            <strong>Offline Demo Controls:</strong> All events are controlled simulated requests scored in real time by Scikit-learn Isolation Forest.
          </span>
        </div>
        <div className="demo-actions">
          <select
            aria-label="Demo scenario selector"
            className="select-input"
            value={demoScenario}
            onChange={(e) => setDemoScenario(e.target.value)}
            disabled={busy}
          >
            <option value="normal">Normal Baseline</option>
            <option value="anomaly_latency">Latency &amp; Payload Anomaly</option>
            <option value="brute_force">Brute-Force Burst</option>
            <option value="injection_probe">Injection / Path Probe</option>
            <option value="batch">Full Demo Batch (14 Events)</option>
          </select>
          <button
            className="btn btn-primary"
            onClick={() => onTriggerDemo(demoScenario)}
            disabled={busy}
          >
            <Zap size={14} />
            Demo Trigger
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onTriggerDemo('normal')}
            disabled={busy}
          >
            + Normal Event
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onTriggerDemo('anomaly_latency')}
            disabled={busy}
          >
            + Latency Anomaly
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onTriggerDemo('brute_force')}
            disabled={busy}
          >
            + Brute-Force Burst
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onTriggerDemo('injection_probe')}
            disabled={busy}
          >
            + Injection Probe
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
    </>
  );
}
