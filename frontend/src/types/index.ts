export interface Machine {
  id: string;
  name: string;
  machine_type: string;
  location: string;
  criticality: string;
  baseline_temp: number;
  baseline_vibration: number;
  baseline_power: number;
  baseline_rpm: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'MAINTENANCE';
  last_risk_score: number;
  last_updated?: string;
  current_temp?: number;
  current_vibration?: number;
  current_power?: number;
  current_rpm?: number;
  current_state?: string;
}

export interface SensorReading {
  id?: number;
  machine_id: string;
  timestamp: string;
  temperature: number;
  vibration: number;
  power_kw: number;
  rpm: number;
  current_a: number;
  production_load_pct: number;
  operating_hours: number;
  machine_state: string;
  is_anomaly_ground_truth?: boolean;
  ground_truth_anomaly_type?: string;
}

export interface AnomalyEvent {
  id: string;
  machine_id: string;
  machine_name?: string;
  machine_type?: string;
  timestamp: string;
  anomaly_score: number;
  raw_score: number;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  anomaly_type: string;
  detection_method: string;
  supporting_evidence?: Record<string, any>;
  observed_readings?: Record<string, any>;
  status: string;
}

export interface AgentExecutionLog {
  agent_name: string;
  step_order: number;
  status: string;
  duration_ms: number;
  summary: string;
}

export interface Recommendation {
  id: string;
  investigation_id?: string;
  machine_id: string;
  machine_name?: string;
  priority: string;
  action_title: string;
  reason: string;
  supporting_evidence: string;
  suggested_role: string;
  verification_steps: string[];
  status: 'Pending review' | 'Approved' | 'Rejected' | 'In progress' | 'Completed';
  review_comment?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface Alert {
  id: string;
  machine_id: string;
  machine_name?: string;
  timestamp: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  alert_type: string;
  anomaly_score: number;
  risk_score: number;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  description: string;
  acknowledged_at?: string;
  resolved_at?: string;
}

export interface DashboardSummary {
  metrics: {
    total_machines: number;
    normal_machines: number;
    anomaly_machines: number;
    critical_risk_alerts: number;
    avg_anomaly_score: number;
    avg_power_kw: number;
    total_energy_kwh: number;
  };
  energy_trend: Array<{
    timestamp: string;
    power_kw: number;
    temperature: number;
    vibration: number;
    machine_id: string;
  }>;
  machine_health: Array<{
    id: string;
    name: string;
    machine_type: string;
    location: string;
    status: string;
    criticality: string;
    risk_score: number;
    temperature: number;
    vibration: number;
    power_kw: number;
    rpm: number;
    last_updated: string | null;
  }>;
  recent_alerts: Array<
    Pick<Alert, 'id' | 'machine_id' | 'timestamp' | 'severity' | 'alert_type' | 'status' | 'description' | 'risk_score'>
  >;
  recent_investigations: Array<{
    id: string;
    machine_id: string;
    status: string;
    created_at: string;
    execution_duration_ms: number;
    summary: string;
    processing_mode: string;
  }>;
  recommended_actions: Array<
    Pick<Recommendation, 'id' | 'machine_id' | 'priority' | 'action_title' | 'reason' | 'status' | 'suggested_role' | 'created_at'>
  >;
}

export interface InvestigationDetail {
  id: string;
  machine_id: string;
  machine_name: string;
  machine_type: string;
  status: string;
  trigger_mode: string;
  created_at: string;
  completed_at?: string;
  execution_duration_ms: number;
  orchestrator_log: AgentExecutionLog[];
  monitoring_output: {
    machine_id: string;
    timestamp: string;
    anomaly_detected: boolean;
    anomaly_score: number;
    raw_score: number;
    anomaly_type: string;
    severity_indicator: string;
    observed_readings: Record<string, any>;
    evidence: Record<string, any>;
    detection_method: string;
  };
  investigation_output: {
    machine_id: string;
    investigation_timestamp: string;
    history_data_available: boolean;
    statistical_summary: {
      rolling_mean_temp: number;
      temp_zscore: number;
      rolling_mean_vib: number;
      vib_zscore: number;
      rolling_mean_pwr: number;
      pwr_zscore: number;
    };
    potential_causes: Array<{
      potential_cause: string;
      likelihood: string;
      evidence: string;
    }>;
    empirical_evidence: string[];
    alternative_explanations: string[];
    recommended_verifications: string[];
    findings_summary: string;
  };
  risk_output: {
    machine_id: string;
    risk_score: number;
    risk_level: string;
    urgency: string;
    scoring_breakdown: Record<string, any>;
    explanation: string;
    assessment_timestamp: string;
  };
  planning_output: Recommendation[];
  summary: string;
  llm_used: boolean;
  processing_mode: string;
  recommendations: Recommendation[];
}
