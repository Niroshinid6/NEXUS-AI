import datetime
import json
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from .session import Base

class Machine(Base):
    __tablename__ = "machines"

    id = Column(String(50), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    machine_type = Column(String(50), nullable=False) # e.g. "CNC machine", "Compressor"
    location = Column(String(100), default="Facility Bay 1")
    criticality = Column(String(20), default="High") # Low, Medium, High, Critical
    baseline_temp = Column(Float, default=65.0) # Celsius
    baseline_vibration = Column(Float, default=1.8) # mm/s RMS
    baseline_power = Column(Float, default=14.5) # kW
    baseline_rpm = Column(Float, default=1750.0)
    status = Column(String(20), default="NORMAL") # NORMAL, WARNING, CRITICAL, MAINTENANCE
    last_risk_score = Column(Float, default=0.0)
    last_updated = Column(DateTime, default=datetime.datetime.utcnow)

    readings = relationship("SensorReading", back_populates="machine", cascade="all, delete-orphan")
    anomalies = relationship("AnomalyEvent", back_populates="machine", cascade="all, delete-orphan")
    investigations = relationship("InvestigationRecord", back_populates="machine", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="machine", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="machine", cascade="all, delete-orphan")


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    temperature = Column(Float, nullable=False)
    vibration = Column(Float, nullable=False)
    power_kw = Column(Float, nullable=False)
    rpm = Column(Float, nullable=False)
    current_a = Column(Float, nullable=False)
    production_load_pct = Column(Float, default=75.0)
    operating_hours = Column(Float, default=1200.0)
    machine_state = Column(String(20), default="RUNNING") # RUNNING, IDLE, MAINTENANCE
    is_anomaly_ground_truth = Column(Boolean, default=False)
    ground_truth_anomaly_type = Column(String(100), nullable=True)
    ground_truth_severity = Column(String(20), nullable=True)
    dataset_source = Column(String(50), default="DEMO") # DEMO, UPLOADED, SIMULATION

    machine = relationship("Machine", back_populates="readings")

    __table_args__ = (
        Index("idx_machine_timestamp", "machine_id", "timestamp"),
    )


class AnomalyEvent(Base):
    __tablename__ = "anomaly_events"

    id = Column(String(50), primary_key=True, index=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False, index=True)
    reading_id = Column(Integer, ForeignKey("sensor_readings.id"), nullable=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    anomaly_score = Column(Float, nullable=False) # 0.0 to 1.0 (calibrated / scaled)
    raw_score = Column(Float, nullable=False) # raw decision function
    severity = Column(String(20), nullable=False) # Low, Moderate, High, Critical
    anomaly_type = Column(String(100), nullable=False)
    detection_method = Column(String(50), default="Isolation Forest")
    supporting_evidence = Column(Text, default="{}") # JSON string
    observed_readings = Column(Text, default="{}") # JSON string
    status = Column(String(20), default="NEW") # NEW, INVESTIGATING, RESOLVED, IGNORED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    machine = relationship("Machine", back_populates="anomalies")
    investigations = relationship("InvestigationRecord", back_populates="anomaly_event")


class InvestigationRecord(Base):
    __tablename__ = "investigation_records"

    id = Column(String(50), primary_key=True, index=True)
    anomaly_event_id = Column(String(50), ForeignKey("anomaly_events.id"), nullable=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False, index=True)
    trigger_mode = Column(String(30), default="MANUAL") # MANUAL, AUTOMATIC, SIMULATION
    status = Column(String(30), default="COMPLETED") # PENDING, IN_PROGRESS, COMPLETED, FAILED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    execution_duration_ms = Column(Float, default=0.0)
    
    # Structured outputs from agent workflow
    orchestrator_log = Column(Text, default="[]") # JSON array of step logs
    monitoring_output = Column(Text, default="{}") # JSON
    investigation_output = Column(Text, default="{}") # JSON
    risk_output = Column(Text, default="{}") # JSON
    planning_output = Column(Text, default="{}") # JSON
    summary = Column(Text, default="")
    llm_used = Column(Boolean, default=False)
    processing_mode = Column(String(50), default="Deterministic Rule-Based & Statistical Verification Engine")

    machine = relationship("Machine", back_populates="investigations")
    anomaly_event = relationship("AnomalyEvent", back_populates="investigations")
    risk_assessment = relationship("RiskAssessmentRecord", back_populates="investigation", uselist=False)
    recommendations = relationship("Recommendation", back_populates="investigation")
    qa_interactions = relationship("InvestigationQA", back_populates="investigation")


class AgentExecutionLog(Base):
    __tablename__ = "agent_execution_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    investigation_id = Column(String(50), nullable=False, index=True)
    agent_name = Column(String(50), nullable=False)
    step_order = Column(Integer, nullable=False)
    status = Column(String(20), default="SUCCESS")
    start_time = Column(DateTime, default=datetime.datetime.utcnow)
    end_time = Column(DateTime, default=datetime.datetime.utcnow)
    duration_ms = Column(Float, default=0.0)
    input_payload = Column(Text, default="{}")
    output_payload = Column(Text, default="{}")
    error_message = Column(Text, nullable=True)


class RiskAssessmentRecord(Base):
    __tablename__ = "risk_assessments"

    id = Column(String(50), primary_key=True, index=True)
    investigation_id = Column(String(50), ForeignKey("investigation_records.id"), nullable=False, unique=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False)
    risk_score = Column(Float, nullable=False) # 0 to 100
    risk_level = Column(String(20), nullable=False) # Low, Moderate, High, Critical
    urgency = Column(String(30), default="Prompt") # Standard, Prompt, Urgent, Emergency
    scoring_breakdown = Column(Text, default="{}") # JSON
    explanation = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    investigation = relationship("InvestigationRecord", back_populates="risk_assessment")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(String(50), primary_key=True, index=True)
    investigation_id = Column(String(50), ForeignKey("investigation_records.id"), nullable=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False)
    priority = Column(String(30), default="P2 - High Priority") # P1 - Immediate, P2 - High Priority, etc.
    action_title = Column(String(200), nullable=False)
    reason = Column(Text, nullable=False)
    supporting_evidence = Column(Text, nullable=False)
    suggested_role = Column(String(100), default="Mechanical Maintenance Technician")
    verification_steps = Column(Text, default="[]") # JSON list of strings
    status = Column(String(30), default="Pending review") # Pending review, Approved, Rejected, In progress, Completed
    review_comment = Column(Text, nullable=True)
    reviewed_by = Column(String(100), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    investigation = relationship("InvestigationRecord", back_populates="recommendations")
    machine = relationship("Machine", back_populates="recommendations")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String(50), primary_key=True, index=True)
    machine_id = Column(String(50), ForeignKey("machines.id"), nullable=False, index=True)
    anomaly_event_id = Column(String(50), ForeignKey("anomaly_events.id"), nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    severity = Column(String(20), nullable=False) # Low, Moderate, High, Critical
    alert_type = Column(String(100), nullable=False)
    anomaly_score = Column(Float, default=0.0)
    risk_score = Column(Float, default=0.0)
    status = Column(String(20), default="ACTIVE") # ACTIVE, ACKNOWLEDGED, RESOLVED
    description = Column(Text, nullable=False)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    machine = relationship("Machine", back_populates="alerts")


class DatasetMetadata(Base):
    __tablename__ = "dataset_metadata"

    id = Column(String(50), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    source_type = Column(String(50), default="SYNTHETIC_DEMO") # SYNTHETIC_DEMO, UPLOADED, SIMULATION
    record_count = Column(Integer, default=0)
    machine_count = Column(Integer, default=0)
    anomaly_count = Column(Integer, default=0)
    start_timestamp = Column(DateTime, nullable=True)
    end_timestamp = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    quality_report = Column(Text, default="{}") # JSON
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class InvestigationQA(Base):
    __tablename__ = "investigation_qa"

    id = Column(Integer, primary_key=True, autoincrement=True)
    investigation_id = Column(String(50), ForeignKey("investigation_records.id"), nullable=False)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    context_used = Column(Text, default="{}") # JSON
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    investigation = relationship("InvestigationRecord", back_populates="qa_interactions")
