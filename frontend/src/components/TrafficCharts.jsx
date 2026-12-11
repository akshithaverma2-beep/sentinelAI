import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { BarChart3, PieChart } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

export default function TrafficCharts({ events, stats }) {
  const ordered = [...events].slice(0, 25).reverse();

  const labels = ordered.map((ev) =>
    ev.timestamp ? ev.timestamp.slice(11, 19) : `#${ev.id}`
  );

  const lineData = {
    labels,
    datasets: [
      {
        label: 'Request Frequency (req/10s)',
        data: ordered.map((ev) => ev.request_frequency),
        borderColor: '#22d3ee',
        backgroundColor: 'rgba(34, 211, 238, 0.12)',
        fill: true,
        tension: 0.32,
        pointRadius: ordered.map((ev) => (ev.is_anomaly ? 5 : 2.5)),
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
    plugins: {
      legend: {
        labels: { color: '#cbd5e1', font: { size: 11 } },
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', maxTicksLimit: 8, font: { size: 10 } },
        grid: { color: 'rgba(148, 163, 184, 0.08)' },
      },
      y: {
        ticks: { color: '#64748b', font: { size: 10 } },
        grid: { color: 'rgba(148, 163, 184, 0.08)' },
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
          'rgba(34, 211, 238, 0.78)',
          'rgba(251, 191, 36, 0.85)',
          'rgba(239, 68, 68, 0.85)',
        ],
        borderColor: ['#060b14', '#060b14', '#060b14'],
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#cbd5e1', font: { size: 11 }, padding: 12 },
      },
    },
  };

  return (
    <section className="charts-grid">
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <BarChart3 size={17} color="#22d3ee" />
            Live Request Rate &amp; Anomaly Points
          </h2>
          <span className="panel-subtitle">
            Red = Confirmed Attack · Amber = Unconfirmed Anomaly
          </span>
        </div>
        <div className="chart-container">
          <Line data={lineData} options={lineOptions} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <PieChart size={17} color="#22d3ee" />
            Traffic Classification
          </h2>
          <span className="panel-subtitle">Anomaly vs Attack</span>
        </div>
        <div className="chart-container">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>
    </section>
  );
}
