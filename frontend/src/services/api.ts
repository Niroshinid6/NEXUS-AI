import {
  DashboardSummary,
  Machine,
  AnomalyEvent,
  InvestigationDetail,
  Recommendation,
  Alert
} from '../types';

const BASE_URL = '/api';

export const api = {
  // Health
  getHealth: async () => {
    const res = await fetch(`${BASE_URL}/health`);
    return res.json();
  },

  // Dashboard
  getDashboardSummary: async (params?: { machine_id?: string; severity?: string; anomaly_type?: string }): Promise<DashboardSummary> => {
    const query = new URLSearchParams();
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    if (params?.severity && params.severity !== 'ALL') query.append('severity', params.severity);
    if (params?.anomaly_type && params.anomaly_type !== 'ALL') query.append('anomaly_type', params.anomaly_type);
    const res = await fetch(`${BASE_URL}/dashboard/summary?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch dashboard summary');
    return res.json();
  },

  // Machines
  getMachines: async (): Promise<Machine[]> => {
    const res = await fetch(`${BASE_URL}/machines`);
    if (!res.ok) throw new Error('Failed to fetch machines');
    return res.json();
  },

  getMachineDetail: async (machineId: string) => {
    const res = await fetch(`${BASE_URL}/machines/${machineId}`);
    if (!res.ok) throw new Error('Failed to fetch machine detail');
    return res.json();
  },

  getMachineReadings: async (machineId: string, limit = 100) => {
    const res = await fetch(`${BASE_URL}/machines/${machineId}/readings?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch machine readings');
    return res.json();
  },

  // Anomalies
  getAnomalies: async (params?: { severity?: string; machine_id?: string; limit?: number }): Promise<AnomalyEvent[]> => {
    const query = new URLSearchParams();
    if (params?.severity && params.severity !== 'ALL') query.append('severity', params.severity);
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    if (params?.limit) query.append('limit', params.limit.toString());
    const res = await fetch(`${BASE_URL}/anomalies?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch anomalies');
    return res.json();
  },

  getAnomalyDetail: async (anomalyId: string): Promise<AnomalyEvent> => {
    const res = await fetch(`${BASE_URL}/anomalies/${anomalyId}`);
    if (!res.ok) throw new Error('Failed to fetch anomaly detail');
    return res.json();
  },

  // Investigations
  getInvestigations: async (machineId?: string) => {
    const query = new URLSearchParams();
    if (machineId && machineId !== 'ALL') query.append('machine_id', machineId);
    const res = await fetch(`${BASE_URL}/investigations?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch investigations');
    return res.json();
  },

  getInvestigationDetail: async (investigationId: string): Promise<InvestigationDetail> => {
    const res = await fetch(`${BASE_URL}/investigations/${investigationId}`);
    if (!res.ok) throw new Error('Failed to fetch investigation detail');
    return res.json();
  },

  triggerInvestigation: async (payload: { machine_id: string; reading_id?: number; reading_data?: any; trigger_mode?: string }) => {
    const res = await fetch(`${BASE_URL}/investigations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to trigger investigation');
    return res.json();
  },

  askInvestigationQA: async (investigationId: string, question: string) => {
    const res = await fetch(`${BASE_URL}/investigations/${investigationId}/qa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    if (!res.ok) throw new Error('Failed to answer question');
    return res.json();
  },

  // Risks
  getRisks: async () => {
    const res = await fetch(`${BASE_URL}/risks`);
    if (!res.ok) throw new Error('Failed to fetch risk assessment data');
    return res.json();
  },

  // Recommendations
  getRecommendations: async (params?: { status?: string; machine_id?: string }): Promise<Recommendation[]> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') query.append('status', params.status);
    if (params?.machine_id && params.machine_id !== 'ALL') query.append('machine_id', params.machine_id);
    const res = await fetch(`${BASE_URL}/recommendations?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch recommendations');
    return res.json();
  },

  updateRecommendation: async (id: string, payload: { status: string; comment?: string; reviewed_by?: string }) => {
    const res = await fetch(`${BASE_URL}/recommendations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to update recommendation');
    return res.json();
  },

  // Alerts
  getAlerts: async (status?: string): Promise<Alert[]> => {
    const query = new URLSearchParams();
    if (status && status !== 'ALL') query.append('status', status);
    const res = await fetch(`${BASE_URL}/alerts?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch alerts');
    return res.json();
  },

  updateAlert: async (id: string, status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED') => {
    const res = await fetch(`${BASE_URL}/alerts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error('Failed to update alert');
    return res.json();
  },

  // Analytics
  getAnalytics: async () => {
    const res = await fetch(`${BASE_URL}/analytics`);
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
  },

  // Dataset & Simulation
  getDatasetSummary: async () => {
    const res = await fetch(`${BASE_URL}/dataset/summary`);
    if (!res.ok) throw new Error('Failed to fetch dataset summary');
    return res.json();
  },

  generateDataset: async (payload: { num_machines: number; records_per_machine: number; anomaly_rate: number; seed: number }) => {
    const res = await fetch(`${BASE_URL}/dataset/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to generate dataset');
    return res.json();
  },

  uploadDataset: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/dataset/upload`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to upload dataset');
    }
    return res.json();
  },

  triggerSimulation: async (payload: { machine_id: string; scenario_type: string; magnitude_multiplier: number; auto_investigate: boolean }) => {
    const res = await fetch(`${BASE_URL}/simulation/trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to trigger simulation scenario');
    return res.json();
  },

  // Model & Benchmarking
  evaluateModel: async (payload: { contamination: number; n_estimators: number; test_ratio: number; time_aware: boolean }) => {
    const res = await fetch(`${BASE_URL}/model/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to evaluate models');
    return res.json();
  },

  trainModel: async (payload: { contamination: number; n_estimators: number; random_state: number }) => {
    const res = await fetch(`${BASE_URL}/model/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to train model');
    return res.json();
  },

  // Reports
  getReport: async (investigationId: string) => {
    const res = await fetch(`${BASE_URL}/reports/${investigationId}`);
    if (!res.ok) throw new Error('Failed to generate report');
    return res.json();
  }
};
