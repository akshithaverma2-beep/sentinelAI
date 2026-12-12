import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { Activity, PieChart, ShieldAlert } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const DARK_TOOLTIP = {
  backgroundColor: 'rgba(7, 13, 26, 0.94)',
  titleColor: '#f8fafc',
  bodyColor: '#cbd5e1',
  borderColor: 'rgba(34, 211, 238, 0.35)',
  borderWidth: 1,
  padding: 10,
  cornerRadius: 8,
};

export default function TrafficCharts({ events, stats }) {
  const ordered = [...events].slice(0, 25).reverse();

  const labels = ordered.map((ev) =>
    ev.timestamp ? ev.timestamp.slice(11, 19) : `#${ev.id}`
  );

  const lineData = {
    labels,
    datasets: [
      {
        label: 'Request Rate (req/10s)',
        data: ordered.map((ev) => ev.request_frequency),
        borderColor: '#22d3ee',
        backgroundColor: (context) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return 'rgba(34, 211, 238, 0.14)';
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
          gradient.addColorStop(0.6, 'rgba(59, 130, 246, 0.08)');
          gradient.addColorStop(1, 'rgba(4, 7, 15, 0)');
          return gradient;
        },
        borderWidth: 2.2,
        fill: true,
        tension: 0.35,
        pointRadius: ordered.map((ev) => (ev.is_anomaly ? 5.5 : 2.5)),
        pointHoverRadius: 7,
        pointBorderColor: '#04070f',
        pointBorderWidth: 1.5,
        pointBackgroundColor: ordered.map((ev) =>
          ev.classification === 'Confirmed Attack'
            ? '#ef4444'
            : ev.is_anomaly
              ? '#fbbf24'
              : '#22d3ee'
        ),
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        labels: { color: '#cbd5e1', font: { size: 11, family: 'Inter, sans-serif' } },
      },
      tooltip: DARK_TOOLTIP,
    },
    scales: {
      x: {
        ticks: { color: '#64748b', maxTicksLimit: 8, font: { size: 10 } },
        grid: { color: 'rgba(56, 189, 248, 0.06)' },
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#64748b', font: { size: 10 } },
        grid: { color: 'rgba(56, 189, 248, 0.06)' },
      },
    },
  };

  const normalCount = Math.max(
    0,
    (stats.total_requests ?? 0) - (stats.anomalies_detected ?? 0)
  );
  const unconfirmedCount = stats.unconfirmed_anomalies ?? 0;
  const confirmedCount = stats.confirmed_attacks ?? 0;

  const doughnutData = {
    labels: ['Normal Traffic', 'Unconfirmed Anomaly', 'Confirmed Attack'],
    datasets: [
      {
        data: [normalCount, unconfirmedCount, confirmedCount],
        backgroundColor: [
          'rgba(34, 211, 238, 0.82)',
          'rgba(251, 191, 36, 0.86)',
          'rgba(239, 68, 68, 0.88)',
        ],
        borderColor: ['#04070f', '#04070f', '#04070f'],
        borderWidth: 2.5,
        hoverOffset: 4,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#cbd5e1',
          font: { size: 11, family: 'Inter, sans-serif' },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8,
        },
      },
      tooltip: DARK_TOOLTIP,
    },
  };

  const lowRisk = stats.low_risk_count ?? 0;
  const mediumRisk = stats.medium_risk_count ?? 0;
  const highRisk = stats.high_risk_count ?? 0;

  const riskBarData = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    datasets: [
      {
        label: 'Events',
        data: [lowRisk, mediumRisk, highRisk],
        backgroundColor: [
          'rgba(52, 211, 153, 0.78)',
          'rgba(251, 191, 36, 0.82)',
          'rgba(239, 68, 68, 0.86)',
        ],
        borderColor: ['#34d399', '#fbbf24', '#ef4444'],
        borderWidth: 1,
        borderRadius: 7,
        barThickness: 34,
      },
    ],
  };

  const riskBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: DARK_TOOLTIP,
    },
    scales: {
      x: {
        ticks: { color: '#cbd5e1', font: { size: 11, family: 'Inter, sans-serif' } },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#64748b', precision: 0, font: { size: 10 } },
        grid: { color: 'rgba(56, 189, 248, 0.06)' },
      },
    },
  };

  return (
    <section className="charts-grid" aria-label="Traffic and Risk Visualizations">
      <div className="glass-panel panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Activity size={17} color="#22d3ee" />
              Normal vs Anomalous Traffic
            </h2>
            <span className="panel-subtitle">
              Red = Confirmed Attack · Amber = Unconfirmed Anomaly · Cyan = Baseline
            </span>
          </div>
        </div>
        <div className="chart-container">
          <Line data={lineData} options={lineOptions} />
        </div>
      </div>

      <div className="glass-panel panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <PieChart size={17} color="#a78bfa" />
              Traffic Classification
            </h2>
            <span className="panel-subtitle">Normal vs Anomaly vs Attack</span>
          </div>
        </div>
        <div className="chart-container">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>

      <div className="glass-panel panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <ShieldAlert size={17} color="#60a5fa" />
              Risk Distribution
            </h2>
            <span className="panel-subtitle">Severity breakdown across stored events</span>
          </div>
        </div>
        <div className="chart-container">
          <Bar data={riskBarData} options={riskBarOptions} />
        </div>
      </div>
    </section>
  );
}
