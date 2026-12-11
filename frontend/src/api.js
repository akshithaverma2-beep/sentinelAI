const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawBase
  ? rawBase.endsWith('/api')
    ? rawBase
    : `${rawBase}/api`
  : '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errData = await response.json();
      if (errData.error || errData.message) {
        message = errData.error || errData.message;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(message);
  }

  return response.json();
}

export function fetchEvents({ limit = 80, risk = '', anomaliesOnly = false } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (risk) params.set('risk', risk);
  if (anomaliesOnly) params.set('anomalies_only', 'true');
  return request(`/events?${params.toString()}`);
}

export function startMonitoring(scenario = 'auto') {
  return request('/monitor/start', {
    method: 'POST',
    body: JSON.stringify({ scenario }),
  });
}

export function stopMonitoring() {
  return request('/monitor/stop', {
    method: 'POST',
  });
}

export function triggerDemoScenario(scenario) {
  return request('/demo/trigger', {
    method: 'POST',
    body: JSON.stringify({ scenario }),
  });
}

export function resetDemoData() {
  return request('/demo/reset', {
    method: 'POST',
  });
}

export function getExportCsvUrl() {
  return `${API_BASE}/reports/export`;
}
