import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchEvents,
  getExportCsvUrl,
  resetDemoData,
  startMonitoring,
  stopMonitoring,
  triggerDemoScenario,
} from './api';
import Header from './components/Header';
import StatsGrid from './components/StatsGrid';
import TrafficCharts from './components/TrafficCharts';
import TrafficTable from './components/TrafficTable';
import AlertsPanel from './components/AlertsPanel';
import ExplainerPanel from './components/ExplainerPanel';

export default function App() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({});
  const [monitoring, setMonitoring] = useState(false);
  const [scenario, setScenario] = useState('auto');
  const [filterMode, setFilterMode] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const params = { limit: 100 };
      if (filterMode === 'anomalies') params.anomaliesOnly = true;
      if (filterMode === 'high') params.risk = 'high';

      const data = await fetchEvents(params);
      setEvents(data.events || []);
      setStats(data.stats || {});
      setMonitoring(Boolean(data.monitoring));
      setError('');

      setSelectedEvent((prev) => {
        if (!data.events || data.events.length === 0) return null;
        if (prev) {
          const match = data.events.find((e) => e.id === prev.id);
          if (match) return match;
        }
        return data.events.find((e) => e.is_anomaly) || data.events[0];
      });
    } catch (err) {
      setError(err.message || 'Failed to connect to SENTINELAI backend API.');
    }
  }, [filterMode]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!monitoring) return undefined;
    const timer = setInterval(loadDashboard, 2000);
    return () => clearInterval(timer);
  }, [monitoring, loadDashboard]);

  const handleStart = async () => {
    setBusy(true);
    try {
      await startMonitoring(scenario);
      setMonitoring(true);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    setBusy(true);
    try {
      await stopMonitoring();
      setMonitoring(false);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTriggerDemo = async (demoScenario) => {
    setBusy(true);
    try {
      const res = await triggerDemoScenario(demoScenario);
      await loadDashboard();
      if (res.event) {
        setSelectedEvent(res.event);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    try {
      await resetDemoData();
      setMonitoring(false);
      setSelectedEvent(null);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="container">
        <Header
          monitoring={monitoring}
          scenario={scenario}
          onScenarioChange={setScenario}
          onStart={handleStart}
          onStop={handleStop}
          onTriggerDemo={handleTriggerDemo}
          onResetDemo={handleResetDemo}
          exportUrl={getExportCsvUrl()}
          busy={busy}
        />

        {error && (
          <div className="error-banner">
            <span>API Connection Error: {error}</span>
            <button className="btn btn-ghost" onClick={loadDashboard}>
              Retry
            </button>
          </div>
        )}

        <StatsGrid stats={stats} />

        <TrafficCharts events={events} stats={stats} />

        <div className="workspace-grid">
          <TrafficTable
            events={events}
            selectedId={selectedEvent?.id}
            onSelect={setSelectedEvent}
            filterMode={filterMode}
            onFilterChange={setFilterMode}
          />

          <div className="right-column">
            <ExplainerPanel event={selectedEvent} />
            <AlertsPanel
              events={events}
              selectedId={selectedEvent?.id}
              onSelect={setSelectedEvent}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
