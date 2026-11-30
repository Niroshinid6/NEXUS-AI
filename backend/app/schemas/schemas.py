import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str
    database_connected: bool
    ml_model_loaded: bool
    active_dataset_records: int

class MachineSchema(BaseModel):
    id: str
    name: str
    machine_type: str
    location: str
    criticality: str
    baseline_temp: float
    baseline_vibration: float
    baseline_power: float
    baseline_rpm: float
    status: str
    last_risk_score: float
    last_updated: Optional[datetime.datetime] = None

class MachineDetailSchema(MachineSchema):
    latest_reading: Optional[Dict[str, Any]] = None
    recent_readings_count: int = 0
    anomaly_count: int = 0
    active_alerts_count: int = 0

class SensorReadingSchema(BaseModel):
    id: Optional[int] = None
    machine_id: str
    timestamp: datetime.datetime
    temperature: float
    vibration: float
    power_kw: float
    rpm: float
    current_a: float
    production_load_pct: float
    operating_hours: float
    machine_state: str
    is_anomaly_ground_truth: Optional[bool] = False
    ground_truth_anomaly_type: Optional[str] = None
    ground_truth_severity: Optional[str] = None

class AnomalyEventSchema(BaseModel):
    id: str
    machine_id: str
    reading_id: Optional[int] = None
    timestamp: datetime.datetime
    anomaly_score: float
    raw_score: float
    severity: str
    anomaly_type: str
    detection_method: str
    supporting_evidence: Optional[Dict[str, Any]] = None
    observed_readings: Optional[Dict[str, Any]] = None
    status: str

class RecommendationUpdateSchema(BaseModel):
    status: str = Field(..., description="Pending review, Approved, Rejected, In progress, Completed")
    comment: Optional[str] = None
    reviewed_by: Optional[str] = "Operator (Demo)"

class AlertUpdateSchema(BaseModel):
    status: str = Field(..., description="ACTIVE, ACKNOWLEDGED, RESOLVED")

class InvestigationCreateSchema(BaseModel):
    machine_id: str
    reading_id: Optional[int] = None
    reading_data: Optional[Dict[str, Any]] = None
    trigger_mode: Optional[str] = "MANUAL"

class InvestigationQASchema(BaseModel):
    question: str

class DatasetGenerateSchema(BaseModel):
    num_machines: int = 8
    records_per_machine: int = 150
    anomaly_rate: float = 0.08
    seed: int = 42

class SimulationScenarioSchema(BaseModel):
    machine_id: str
    scenario_type: str # "temperature_increase", "vibration_increase", "energy_spike", "combined_anomaly", "rpm_variation", "gradual_deterioration"
    magnitude_multiplier: float = 1.5
    auto_investigate: bool = True

class ModelTrainSchema(BaseModel):
    contamination: float = 0.08
    n_estimators: int = 150
    random_state: int = 42

class ModelEvaluateSchema(BaseModel):
    contamination: float = 0.08
    n_estimators: int = 150
    test_ratio: float = 0.25
    time_aware: bool = True
