import {
  DashboardSummary,
  Machine,
  AnomalyEvent,
  InvestigationDetail,
  Recommendation,
  Alert
} from '../types';

const configuredApiOrigin = import.meta.env.VITE_API_URL?.trim();
const API_ORIGIN =
  configuredApiOrigin?.replace(/\/+$/, '') || (import.meta.env.DEV ? 'http://localhost:8000' : '');
if (!API_ORIGIN) {
  throw new Error('VITE_API_URL must be configured with the backend origin for production.');
}
const BASE_URL = `${API_ORIGIN}/api`;

async function fetchApi(path: string, options?: RequestInit): Promise<Response> {
  const url = `${BASE_URL}${path}`;
  let response: Response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    const reason = error instanceof Error ? ` ${error.message}` : '';
    throw new Error(
      `Unable to reach the backend at ${API_ORIGIN}.${reason} Check VITE_API_URL and the backend CORS configuration.`
    );
  }

  if (!response.ok) {
    const responseBody = await response.text();
    let message = responseBody;

    if (responseBody) {
      try {
        const parsedBody: unknown = JSON.parse(responseBody);
        if (parsedBody && typeof parsedBody === 'object') {
          const errorBody = parsedBody as { detail?: unknown; message?: unknown };
          if (typeof errorBody.detail === 'string') {
            message = errorBody.detail;
          } else if (errorBody.detail !== undefined) {
            message = JSON.stringify(errorBody.detail);
          } else if (typeof errorBody.message === 'string') {
            message = errorBody.message;
          }
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        message = responseBody;
      }
    }

    throw new Error(
      `Backend request failed (${response.status} ${response.statusText})${message ? `: ${message}` : ''}`
    );
  }

  return response;
}

export const api = {
  // Health
  getHealth: async () => {
    const res = await fetchApi('/health');
    return res.json();
  },

  // Dashboard
  getDashboardSummary: async (params?: { machine_id?: string; severity?: string; anomaly_type?: string }): Promise<DashboardSummary> => {
    const query = new URLSearchParams();
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    if (params?.severity && params.severity !== 'ALL') query.append('severity', params.severity);
    if (params?.anomaly_type && params.anomaly_type !== 'ALL') query.append('anomaly_type', params.anomaly_type);
    const res = await fetchApi(`/dashboard/summary?${query.toString()}`);
    return res.json();
  },

  // Machines
  getMachines: async (): Promise<Machine[]> => {
    const res = await fetchApi('/machines');
    return res.json();
  },

  getMachineDetail: async (machineId: string) => {
    const res = await fetchApi(`/machines/${machineId}`);
    return res.json();
  },

  getMachineReadings: async (machineId: string, limit = 100) => {
    const res = await fetchApi(`/machines/${machineId}/readings?limit=${limit}`);
    return res.json();
  },

  // Anomalies
  getAnomalies: async (params?: { severity?: string; machine_id?: string; limit?: number }): Promise<AnomalyEvent[]> => {
    const query = new URLSearchParams();
    if (params?.severity && params.severity !== 'ALL') query.append('severity', params.severity);
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    if (params?.limit) query.append('limit', params.limit.toString());
    const res = await fetchApi(`/anomalies?${query.toString()}`);
    return res.json();
  },

  getAnomalyDetail: async (anomalyId: string): Promise<AnomalyEvent> => {
    const res = await fetchApi(`/anomalies/${anomalyId}`);
    return res.json();
  },

  // Investigations
  getInvestigations: async (machineId?: string) => {
    const query = new URLSearchParams();
    if (machineId && machineId !== 'ALL') query.append('machine_id', machineId);
    const res = await fetchApi(`/investigations?${query.toString()}`);
    return res.json();
  },

  getInvestigationDetail: async (investigationId: string): Promise<InvestigationDetail> => {
    const res = await fetchApi(`/investigations/${investigationId}`);
    return res.json();
  },

  triggerInvestigation: async (payload: { machine_id: string; reading_id?: number; reading_data?: any; trigger_mode?: string }) => {
    const res = await fetchApi('/investigations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  askInvestigationQA: async (investigationId: string, question: string) => {
    const res = await fetchApi(`/investigations/${investigationId}/qa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    return res.json();
  },

  // Risks
  getRisks: async () => {
    const res = await fetchApi('/risks');
    return res.json();
  },

  // Recommendations
  getRecommendations: async (params?: { status?: string; machine_id?: string }): Promise<Recommendation[]> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') query.append('status', params.status);
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    const res = await fetchApi(`/recommendations?${query.toString()}`);
    return res.json();
  },

  updateRecommendation: async (id: string, payload: { status: string; comment?: string; reviewed_by?: string }) => {
    const res = await fetchApi(`/recommendations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  // Alerts
  getAlerts: async (status?: string): Promise<Alert[]> => {
    const query = new URLSearchParams();
    if (status && status !== 'ALL') query.append('status', status);
    const res = await fetchApi(`/alerts?${query.toString()}`);
    return res.json();
  },

  updateAlert: async (id: string, status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED') => {
    const res = await fetchApi(`/alerts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    return res.json();
  },

  // Analytics
  getAnalytics: async () => {
    const res = await fetchApi('/analytics');
    return res.json();
  },

  // Dataset & Simulation
  getDatasetSummary: async () => {
    const res = await fetchApi('/dataset/summary');
    return res.json();
  },

  generateDataset: async (payload: { num_machines: number; records_per_machine: number; anomaly_rate: number; seed: number }) => {
    const res = await fetchApi('/dataset/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  uploadDataset: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetchApi('/dataset/upload', {
      method: 'POST',
      body: formData
    });
    return res.json();
  },

  triggerSimulation: async (payload: { machine_id: string; scenario_type: string; magnitude_multiplier: number; auto_investigate: boolean }) => {
    const res = await fetchApi('/simulation/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  // Model & Benchmarking
  evaluateModel: async (payload: { contamination: number; n_estimators: number; test_ratio: number; time_aware: boolean }) => {
    const res = await fetchApi('/model/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  trainModel: async (payload: { contamination: number; n_estimators: number; random_state: number }) => {
    const res = await fetchApi('/model/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  // Reports
  getReport: async (investigationId: string) => {
    const res = await fetchApi(`/reports/${investigationId}`);
    return res.json();
  }
};
