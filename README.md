# SENTINELAI

**Explainable AI-Powered Web Application Threat Intelligence Platform**

SENTINELAI is a hackathon MVP that combines a **Python Flask** backend, **Scikit-learn Isolation Forest** anomaly detection, **SQLite** event persistence, a local zero-API **AI Security Explainer**, and a **React + Chart.js** cybersecurity dashboard.

---

## Key Features

- **Dark Navy SOC Dashboard**: Real-time metrics, Chart.js traffic & classification visualizations, and responsive alert inspection.
- **Controlled Traffic Monitoring**: Simulated web request stream with timestamps, HTTP methods, endpoints, status codes, Start/Stop Monitoring controls, and dynamic stats.
- **Genuine Isolation Forest ML**: Trained on a normal traffic baseline using 4 features (`request_frequency`, `response_time_ms`, `request_size_bytes`, `error_rate`).
- **Threat Classification**: Classifies events into `Low`, `Medium`, or `High` risk and clearly separates **Anomalies (Unconfirmed)** from **Confirmed Attacks**.
- **Local AI Security Explainer**: Translates ML anomaly scores and feature deviations into plain-English explanations and safe defensive recommendations without external APIs.
- **SQLite & CSV Reports**: Persists all events in `backend/sentinelai.db`, displays recent alerts, and exports full reports to CSV.
- **Offline Demo Mode**: Reproducible baseline and attack scenarios (`Normal`, `Latency & Payload Anomaly`, `Brute-Force Burst`, `Injection / Path Probe`) ready to demonstrate with no internet connection.

---

## Project Structure

```text
sentinelAI/
├── backend/
│   ├── app.py              # Flask API server & monitoring loop
│   ├── database.py         # SQLite schema and query helpers
│   ├── ml_engine.py        # Scikit-learn Isolation Forest detector
│   ├── explainer.py        # Local plain-English AI security explainer
│   ├── simulator.py        # Reproducible simulated traffic generator
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js      # Proxies /api to http://127.0.0.1:5000
│   └── src/
│       ├── api.js
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       └── components/
│           ├── AlertsPanel.jsx
│           ├── ExplainerPanel.jsx
│           ├── Header.jsx
│           ├── StatsGrid.jsx
│           ├── TrafficCharts.jsx
│           └── TrafficTable.jsx
└── README.md
```

---

## Installation & Run Instructions

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 1. Start the Backend (Flask + Isolation Forest + SQLite)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The Flask API will start at `http://127.0.0.1:5000` and automatically initialize `backend/sentinelai.db` with a reproducible 14-event demo batch.

### 2. Start the Frontend (React + Vite + Chart.js)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser to `http://localhost:5173`.

---

## API Endpoints

- `GET /api/health` — Service & Isolation Forest readiness check
- `GET /api/monitor/status` — Current live monitoring status
- `POST /api/monitor/start` — Start simulated traffic monitoring (`{"scenario": "auto"}`)
- `POST /api/monitor/stop` — Stop simulated traffic monitoring
- `GET /api/events` — List recent events (`?limit=100&risk=high&anomalies_only=true`) and aggregate stats
- `GET /api/events/<id>` — Get single event details
- `POST /api/events/analyze` — Score a custom JSON request event with Isolation Forest
- `POST /api/demo/trigger` — Inject a demo scenario (`normal`, `anomaly_latency`, `brute_force`, `injection_probe`, `batch`)
- `POST /api/demo/reset` — Reset SQLite database to the reproducible baseline demo batch
- `GET /api/reports/export` — Download all stored events as `sentinelai_threat_report.csv`
