import io
import json
import datetime
import pandas as pd
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from ..database.session import get_db
from ..database.models import (
    Machine, SensorReading, AnomalyEvent, InvestigationRecord,
    RiskAssessmentRecord, Recommendation, Alert, DatasetMetadata, InvestigationQA
)
from ..database.repository import MachineRepository, SensorRepository, AnomalyRepository, AlertRepository, RecommendationRepository
from ..data.generator import generate_industrial_dataset, DEFAULT_MACHINES
from ..data.validation import validate_and_parse_csv
from ..ml.detector import IsolationForestDetector
from ..ml.training import get_active_detector, train_and_persist_detector
from ..ml.evaluation import evaluate_models_on_dataset
from ..agents.orchestrator import AgentOrchestrator
from ..schemas.schemas import (
    HealthResponse, MachineSchema, MachineDetailSchema, RecommendationUpdateSchema,
    AlertUpdateSchema, InvestigationCreateSchema, InvestigationQASchema,
    DatasetGenerateSchema, SimulationScenarioSchema, ModelTrainSchema, ModelEvaluateSchema
)

router = APIRouter()
orchestrator = AgentOrchestrator()

# ==========================================
# 1. HEALTH & SYSTEM STATUS
# ==========================================
@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)):
    record_count = db.query(SensorReading).count()
    detector = get_active_detector()
    return HealthResponse(
        status="healthy",
        service="NEXUS AI - Multi-Agent Industrial Operations Intelligence System",
        version="2.0.36",
        timestamp=datetime.datetime.utcnow().isoformat(),
        database_connected=True,
        ml_model_loaded=detector.is_trained,
        active_dataset_records=record_count
    )

# ==========================================
# 2. DASHBOARD SUMMARY
# ==========================================
@router.get("/dashboard/summary")
def get_dashboard_summary(
    machine_id: Optional[str] = None,
    severity: Optional[str] = None,
    anomaly_type: Optional[str] = None,
    limit: int = 150,
    db: Session = Depends(get_db)
):
    machines = db.query(Machine).all()
    total_machines = len(machines)
    
    # Machine status counts
    normal_machines = len([m for m in machines if m.status == "NORMAL"])
    anomaly_machines = total_machines - normal_machines

    # Alerts count
    critical_alerts_count = db.query(Alert).filter(
        Alert.status == "ACTIVE",
        Alert.severity.in_(["Critical", "High"])
    ).count()

    # Query readings for charts & metrics
    readings_query = db.query(SensorReading)
    if machine_id and machine_id != "ALL":
        readings_query = readings_query.filter(SensorReading.machine_id == machine_id)
    readings = readings_query.order_by(desc(SensorReading.timestamp)).limit(limit).all()

    # Average metrics
    avg_power = round(float(sum(r.power_kw for r in readings) / len(readings)), 2) if readings else 0.0
    total_energy_kwh = round(float(sum(r.power_kw * 0.25 for r in readings)), 1) if readings else 0.0

    # Anomalies
    anomalies_query = db.query(AnomalyEvent)
    if machine_id and machine_id != "ALL":
        anomalies_query = anomalies_query.filter(AnomalyEvent.machine_id == machine_id)
    if severity and severity != "ALL":
        anomalies_query = anomalies_query.filter(AnomalyEvent.severity == severity)
    if anomaly_type and anomaly_type != "ALL":
        anomalies_query = anomalies_query.filter(AnomalyEvent.anomaly_type == anomaly_type)
    recent_anomalies = anomalies_query.order_by(desc(AnomalyEvent.timestamp)).limit(20).all()

    avg_anomaly_score = round(
        float(sum(a.anomaly_score for a in recent_anomalies) / max(1, len(recent_anomalies))), 3
    ) if recent_anomalies else 0.0

    # Trend data (chronological)
    chronological_readings = list(reversed(readings[:60]))
    energy_trend = [
        {
            "timestamp": r.timestamp.strftime("%H:%M"),
            "power_kw": r.power_kw,
            "temperature": r.temperature,
            "vibration": r.vibration,
            "machine_id": r.machine_id
        }
        for r in chronological_readings
    ]

    # Machine health list
    machine_health = []
    for m in machines:
        latest = db.query(SensorReading).filter(SensorReading.machine_id == m.id)\
            .order_by(desc(SensorReading.timestamp)).first()
        machine_health.append({
            "id": m.id,
            "name": m.name,
            "machine_type": m.machine_type,
            "location": m.location,
            "status": m.status,
            "criticality": m.criticality,
            "risk_score": m.last_risk_score,
            "temperature": latest.temperature if latest else m.baseline_temp,
            "vibration": latest.vibration if latest else m.baseline_vibration,
            "power_kw": latest.power_kw if latest else m.baseline_power,
            "rpm": latest.rpm if latest else m.baseline_rpm,
            "last_updated": m.last_updated.isoformat() if m.last_updated else None
        })

    # Recent alerts
    recent_alerts = db.query(Alert).order_by(desc(Alert.timestamp)).limit(6).all()
    alerts_data = [
        {
            "id": a.id,
            "machine_id": a.machine_id,
            "timestamp": a.timestamp.strftime("%Y-%m-%d %H:%M"),
            "severity": a.severity,
            "alert_type": a.alert_type,
            "status": a.status,
            "description": a.description,
            "risk_score": a.risk_score
        }
        for a in recent_alerts
    ]

    # Recent investigations
    recent_invs = db.query(InvestigationRecord).order_by(desc(InvestigationRecord.created_at)).limit(5).all()
    invs_data = [
        {
            "id": inv.id,
            "machine_id": inv.machine_id,
            "status": inv.status,
            "created_at": inv.created_at.strftime("%Y-%m-%d %H:%M"),
            "execution_duration_ms": inv.execution_duration_ms,
            "summary": inv.summary,
            "processing_mode": inv.processing_mode
        }
        for inv in recent_invs
    ]

    # Recommended actions
    recs = db.query(Recommendation).order_by(desc(Recommendation.created_at)).limit(6).all()
    recs_data = [
        {
            "id": r.id,
            "machine_id": r.machine_id,
            "priority": r.priority,
            "action_title": r.action_title,
            "reason": r.reason,
            "status": r.status,
            "suggested_role": r.suggested_role,
            "created_at": r.created_at.strftime("%Y-%m-%d %H:%M")
        }
        for r in recs
    ]

    return {
        "metrics": {
            "total_machines": total_machines,
            "normal_machines": normal_machines,
            "anomaly_machines": anomaly_machines,
            "critical_risk_alerts": critical_alerts_count,
            "avg_anomaly_score": avg_anomaly_score,
            "avg_power_kw": avg_power,
            "total_energy_kwh": total_energy_kwh
        },
        "energy_trend": energy_trend,
        "machine_health": machine_health,
        "recent_alerts": alerts_data,
        "recent_investigations": invs_data,
        "recommended_actions": recs_data
    }

# ==========================================
# 3. MACHINES
# ==========================================
@router.get("/machines")
def get_machines(db: Session = Depends(get_db)):
    machines = MachineRepository.get_all(db)
    result = []
    for m in machines:
        latest = SensorRepository.get_latest_reading(db, m.id)
        result.append({
            "id": m.id,
            "name": m.name,
            "machine_type": m.machine_type,
            "location": m.location,
            "criticality": m.criticality,
            "baseline_temp": m.baseline_temp,
            "baseline_vibration": m.baseline_vibration,
            "baseline_power": m.baseline_power,
            "baseline_rpm": m.baseline_rpm,
            "status": m.status,
            "last_risk_score": m.last_risk_score,
            "last_updated": m.last_updated.isoformat() if m.last_updated else None,
            "current_temp": latest.temperature if latest else m.baseline_temp,
            "current_vibration": latest.vibration if latest else m.baseline_vibration,
            "current_power": latest.power_kw if latest else m.baseline_power,
            "current_rpm": latest.rpm if latest else m.baseline_rpm,
            "current_state": latest.machine_state if latest else "RUNNING"
        })
    return result

@router.get("/machines/{machine_id}")
def get_machine_detail(machine_id: str, db: Session = Depends(get_db)):
    m = MachineRepository.get_by_id(db, machine_id)
    if not m:
        raise HTTPException(status_code=404, detail="Machine not found")

    latest = SensorRepository.get_latest_reading(db, machine_id)
    readings = SensorRepository.get_readings_for_machine(db, machine_id, limit=80)
    anomalies = db.query(AnomalyEvent).filter(AnomalyEvent.machine_id == machine_id).order_by(desc(AnomalyEvent.timestamp)).limit(10).all()
    investigations = db.query(InvestigationRecord).filter(InvestigationRecord.machine_id == machine_id).order_by(desc(InvestigationRecord.created_at)).limit(6).all()
    recommendations = db.query(Recommendation).filter(Recommendation.machine_id == machine_id).order_by(desc(Recommendation.created_at)).limit(6).all()
    alerts = db.query(Alert).filter(Alert.machine_id == machine_id).order_by(desc(Alert.timestamp)).limit(6).all()

    # Time series readings for machine charts (reversed for chronological order)
    chronological = list(reversed(readings))
    readings_chart = [
        {
            "id": r.id,
            "timestamp": r.timestamp.strftime("%H:%M:%S"),
            "temperature": r.temperature,
            "vibration": r.vibration,
            "power_kw": r.power_kw,
            "rpm": r.rpm,
            "current_a": r.current_a,
            "production_load_pct": r.production_load_pct,
            "machine_state": r.machine_state,
            "is_anomaly": r.is_anomaly_ground_truth
        }
        for r in chronological
    ]

    return {
        "machine": {
            "id": m.id,
            "name": m.name,
            "machine_type": m.machine_type,
            "location": m.location,
            "criticality": m.criticality,
            "baseline_temp": m.baseline_temp,
            "baseline_vibration": m.baseline_vibration,
            "baseline_power": m.baseline_power,
            "baseline_rpm": m.baseline_rpm,
            "status": m.status,
            "last_risk_score": m.last_risk_score,
            "last_updated": m.last_updated.isoformat() if m.last_updated else None
        },
        "latest_reading": {
            "temperature": latest.temperature if latest else m.baseline_temp,
            "vibration": latest.vibration if latest else m.baseline_vibration,
            "power_kw": latest.power_kw if latest else m.baseline_power,
            "rpm": latest.rpm if latest else m.baseline_rpm,
            "current_a": latest.current_a if latest else 0.0,
            "production_load_pct": latest.production_load_pct if latest else 75.0,
            "machine_state": latest.machine_state if latest else "RUNNING",
            "timestamp": latest.timestamp.isoformat() if latest else None
        } if latest else None,
        "readings_chart": readings_chart,
        "anomalies": [
            {
                "id": a.id,
                "timestamp": a.timestamp.strftime("%Y-%m-%d %H:%M"),
                "anomaly_score": a.anomaly_score,
                "severity": a.severity,
                "anomaly_type": a.anomaly_type,
                "status": a.status
            }
            for a in anomalies
        ],
        "investigations": [
            {
                "id": inv.id,
                "created_at": inv.created_at.strftime("%Y-%m-%d %H:%M"),
                "status": inv.status,
                "execution_duration_ms": inv.execution_duration_ms,
                "summary": inv.summary
            }
            for inv in investigations
        ],
        "recommendations": [
            {
                "id": r.id,
                "priority": r.priority,
                "action_title": r.action_title,
                "status": r.status,
                "reason": r.reason,
                "created_at": r.created_at.strftime("%Y-%m-%d %H:%M")
            }
            for r in recommendations
        ],
        "alerts": [
            {
                "id": alt.id,
                "timestamp": alt.timestamp.strftime("%Y-%m-%d %H:%M"),
                "severity": alt.severity,
                "alert_type": alt.alert_type,
                "status": alt.status
            }
            for alt in alerts
        ]
    }

@router.get("/machines/{machine_id}/readings")
def get_machine_readings(machine_id: str, limit: int = 100, db: Session = Depends(get_db)):
    readings = SensorRepository.get_readings_for_machine(db, machine_id, limit=limit)
    return [
        {
            "id": r.id,
            "machine_id": r.machine_id,
            "timestamp": r.timestamp.isoformat(),
            "temperature": r.temperature,
            "vibration": r.vibration,
            "power_kw": r.power_kw,
            "rpm": r.rpm,
            "current_a": r.current_a,
            "production_load_pct": r.production_load_pct,
            "machine_state": r.machine_state,
            "is_anomaly_ground_truth": r.is_anomaly_ground_truth,
            "ground_truth_anomaly_type": r.ground_truth_anomaly_type
        }
        for r in readings
    ]

# ==========================================
# 4. ANOMALIES
# ==========================================
@router.get("/anomalies")
def get_anomalies(
    severity: Optional[str] = None,
    machine_id: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    anomalies = AnomalyRepository.get_all(db, limit=limit, severity=severity, machine_id=machine_id)
    result = []
    for a in anomalies:
        machine = db.query(Machine).filter(Machine.id == a.machine_id).first()
        result.append({
            "id": a.id,
            "machine_id": a.machine_id,
            "machine_name": machine.name if machine else a.machine_id,
            "machine_type": machine.machine_type if machine else "Unknown",
            "timestamp": a.timestamp.isoformat(),
            "anomaly_score": a.anomaly_score,
            "raw_score": a.raw_score,
            "severity": a.severity,
            "anomaly_type": a.anomaly_type,
            "detection_method": a.detection_method,
            "supporting_evidence": json.loads(a.supporting_evidence) if a.supporting_evidence else {},
            "observed_readings": json.loads(a.observed_readings) if a.observed_readings else {},
            "status": a.status
        })
    return result

@router.get("/anomalies/{anomaly_id}")
def get_anomaly_detail(anomaly_id: str, db: Session = Depends(get_db)):
    a = AnomalyRepository.get_by_id(db, anomaly_id)
    if not a:
        raise HTTPException(status_code=404, detail="Anomaly event not found")
    machine = db.query(Machine).filter(Machine.id == a.machine_id).first()
    return {
        "id": a.id,
        "machine_id": a.machine_id,
        "machine_name": machine.name if machine else a.machine_id,
        "machine_type": machine.machine_type if machine else "Unknown",
        "timestamp": a.timestamp.isoformat(),
        "anomaly_score": a.anomaly_score,
        "raw_score": a.raw_score,
        "severity": a.severity,
        "anomaly_type": a.anomaly_type,
        "detection_method": a.detection_method,
        "supporting_evidence": json.loads(a.supporting_evidence) if a.supporting_evidence else {},
        "observed_readings": json.loads(a.observed_readings) if a.observed_readings else {},
        "status": a.status
    }

# ==========================================
# 5. MULTI-AGENT INVESTIGATIONS
# ==========================================
@router.post("/investigations")
def trigger_investigation(payload: InvestigationCreateSchema, db: Session = Depends(get_db)):
    try:
        result = orchestrator.run_investigation(
            db=db,
            machine_id=payload.machine_id,
            reading_id=payload.reading_id,
            reading_data=payload.reading_data,
            trigger_mode=payload.trigger_mode or "MANUAL"
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Investigation workflow failed: {str(e)}")

@router.get("/investigations")
def get_investigations(limit: int = 50, machine_id: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(InvestigationRecord)
    if machine_id and machine_id != "ALL":
        q = q.filter(InvestigationRecord.machine_id == machine_id)
    records = q.order_by(desc(InvestigationRecord.created_at)).limit(limit).all()
    
    result = []
    for r in records:
        machine = db.query(Machine).filter(Machine.id == r.machine_id).first()
        monitoring = json.loads(r.monitoring_output) if r.monitoring_output else {}
        risk = json.loads(r.risk_output) if r.risk_output else {}
        result.append({
            "id": r.id,
            "machine_id": r.machine_id,
            "machine_name": machine.name if machine else r.machine_id,
            "status": r.status,
            "trigger_mode": r.trigger_mode,
            "created_at": r.created_at.isoformat(),
            "execution_duration_ms": r.execution_duration_ms,
            "anomaly_type": monitoring.get("anomaly_type", "N/A"),
            "risk_score": risk.get("risk_score", 0.0),
            "risk_level": risk.get("risk_level", "Moderate"),
            "summary": r.summary,
            "processing_mode": r.processing_mode
        })
    return result

@router.get("/investigations/{investigation_id}")
def get_investigation_detail(investigation_id: str, db: Session = Depends(get_db)):
    inv = db.query(InvestigationRecord).filter(InvestigationRecord.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation record not found")

    machine = db.query(Machine).filter(Machine.id == inv.machine_id).first()
    recs = db.query(Recommendation).filter(Recommendation.investigation_id == investigation_id).all()

    return {
        "id": inv.id,
        "machine_id": inv.machine_id,
        "machine_name": machine.name if machine else inv.machine_id,
        "machine_type": machine.machine_type if machine else "Unknown",
        "status": inv.status,
        "trigger_mode": inv.trigger_mode,
        "created_at": inv.created_at.isoformat(),
        "completed_at": inv.completed_at.isoformat() if inv.completed_at else None,
        "execution_duration_ms": inv.execution_duration_ms,
        "orchestrator_log": json.loads(inv.orchestrator_log) if inv.orchestrator_log else [],
        "monitoring_output": json.loads(inv.monitoring_output) if inv.monitoring_output else {},
        "investigation_output": json.loads(inv.investigation_output) if inv.investigation_output else {},
        "risk_output": json.loads(inv.risk_output) if inv.risk_output else {},
        "planning_output": json.loads(inv.planning_output) if inv.planning_output else [],
        "summary": inv.summary,
        "llm_used": inv.llm_used,
        "processing_mode": inv.processing_mode,
        "recommendations": [
            {
                "id": rec.id,
                "priority": rec.priority,
                "action_title": rec.action_title,
                "reason": rec.reason,
                "supporting_evidence": rec.supporting_evidence,
                "suggested_role": rec.suggested_role,
                "verification_steps": json.loads(rec.verification_steps) if rec.verification_steps else [],
                "status": rec.status
            }
            for rec in recs
        ]
    }

@router.post("/investigations/{investigation_id}/qa")
def ask_investigation_question(
    investigation_id: str,
    payload: InvestigationQASchema,
    db: Session = Depends(get_db)
):
    try:
        result = orchestrator.answer_investigation_question(
            db=db,
            investigation_id=investigation_id,
            question=payload.question
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ==========================================
# 6. RISKS & RECOMMENDATIONS
# ==========================================
@router.get("/risks")
def get_risks(db: Session = Depends(get_db)):
    machines = db.query(Machine).all()
    risk_records = db.query(RiskAssessmentRecord).order_by(desc(RiskAssessmentRecord.created_at)).limit(100).all()
    
    # Machine-level risk summaries
    machine_risks = []
    for m in machines:
        latest_risk = db.query(RiskAssessmentRecord).filter(RiskAssessmentRecord.machine_id == m.id)\
            .order_by(desc(RiskAssessmentRecord.created_at)).first()
        machine_risks.append({
            "machine_id": m.id,
            "machine_name": m.name,
            "machine_type": m.machine_type,
            "criticality": m.criticality,
            "risk_score": latest_risk.risk_score if latest_risk else m.last_risk_score,
            "risk_level": latest_risk.risk_level if latest_risk else ("Low" if m.status == "NORMAL" else "High"),
            "urgency": latest_risk.urgency if latest_risk else "Standard",
            "scoring_breakdown": json.loads(latest_risk.scoring_breakdown) if latest_risk and latest_risk.scoring_breakdown else {},
            "explanation": latest_risk.explanation if latest_risk else f"{m.name} operating within baseline parameters."
        })

    return {
        "formula": "Risk Score = Magnitude(25) + Persistence(15) + Criticality(20) + Load(15) + Recurrence(15) + Certainty(10)",
        "thresholds": {
            "Low": "0 - 34 points (Routine supervisory inspection)",
            "Moderate": "35 - 59 points (Prompt maintenance attention)",
            "High": "60 - 79 points (Urgent response within shift)",
            "Critical": "80 - 100 points (Emergency inspection < 2 hrs)"
        },
        "machines": machine_risks,
        "recent_assessments": [
            {
                "id": r.id,
                "investigation_id": r.investigation_id,
                "machine_id": r.machine_id,
                "risk_score": r.risk_score,
                "risk_level": r.risk_level,
                "urgency": r.urgency,
                "explanation": r.explanation,
                "created_at": r.created_at.isoformat()
            }
            for r in risk_records[:20]
        ]
    }

@router.get("/recommendations")
def get_recommendations(
    status: Optional[str] = None,
    machine_id: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    recs = RecommendationRepository.get_all(db, limit=limit, status=status, machine_id=machine_id)
    result = []
    for r in recs:
        machine = db.query(Machine).filter(Machine.id == r.machine_id).first()
        result.append({
            "id": r.id,
            "investigation_id": r.investigation_id,
            "machine_id": r.machine_id,
            "machine_name": machine.name if machine else r.machine_id,
            "priority": r.priority,
            "action_title": r.action_title,
            "reason": r.reason,
            "supporting_evidence": r.supporting_evidence,
            "suggested_role": r.suggested_role,
            "verification_steps": json.loads(r.verification_steps) if r.verification_steps else [],
            "status": r.status,
            "review_comment": r.review_comment,
            "reviewed_by": r.reviewed_by,
            "reviewed_at": r.reviewed_at.isoformat() if r.reviewed_at else None,
            "created_at": r.created_at.isoformat()
        })
    return result

@router.patch("/recommendations/{recommendation_id}")
def update_recommendation(
    recommendation_id: str,
    payload: RecommendationUpdateSchema,
    db: Session = Depends(get_db)
):
    rec = RecommendationRepository.update_status(
        db=db,
        rec_id=recommendation_id,
        status=payload.status,
        comment=payload.comment,
        reviewed_by=payload.reviewed_by
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    return {
        "id": rec.id,
        "status": rec.status,
        "review_comment": rec.review_comment,
        "reviewed_by": rec.reviewed_by,
        "reviewed_at": rec.reviewed_at.isoformat() if rec.reviewed_at else None,
        "message": f"Recommendation successfully updated to '{rec.status}'"
    }

# ==========================================
# 7. ALERTS
# ==========================================
@router.get("/alerts")
def get_alerts(status: Optional[str] = None, limit: int = 100, db: Session = Depends(get_db)):
    alerts = AlertRepository.get_all(db, limit=limit, status=status)
    result = []
    for a in alerts:
        machine = db.query(Machine).filter(Machine.id == a.machine_id).first()
        result.append({
            "id": a.id,
            "machine_id": a.machine_id,
            "machine_name": machine.name if machine else a.machine_id,
            "timestamp": a.timestamp.isoformat(),
            "severity": a.severity,
            "alert_type": a.alert_type,
            "anomaly_score": a.anomaly_score,
            "risk_score": a.risk_score,
            "status": a.status,
            "description": a.description,
            "acknowledged_at": a.acknowledged_at.isoformat() if a.acknowledged_at else None,
            "resolved_at": a.resolved_at.isoformat() if a.resolved_at else None
        })
    return result

@router.patch("/alerts/{alert_id}")
def update_alert(alert_id: str, payload: AlertUpdateSchema, db: Session = Depends(get_db)):
    alert = AlertRepository.update_status(db, alert_id, payload.status)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {
        "id": alert.id,
        "status": alert.status,
        "acknowledged_at": alert.acknowledged_at.isoformat() if alert.acknowledged_at else None,
        "resolved_at": alert.resolved_at.isoformat() if alert.resolved_at else None,
        "message": f"Alert status updated to {alert.status}"
    }

# ==========================================
# 8. ANALYTICS
# ==========================================
@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db)):
    machines = db.query(Machine).all()
    readings = db.query(SensorReading).all()
    anomalies = db.query(AnomalyEvent).all()
    alerts = db.query(Alert).all()

    # Machine-wise anomaly count
    machine_anomaly_counts = {}
    for m in machines:
        cnt = db.query(AnomalyEvent).filter(AnomalyEvent.machine_id == m.id).count()
        machine_anomaly_counts[m.id] = {
            "machine_id": m.id,
            "name": m.name,
            "anomaly_count": cnt,
            "type": m.machine_type
        }

    # Severity distribution
    sev_counts = {"Critical": 0, "High": 0, "Moderate": 0, "Low": 0}
    for a in anomalies:
        s = a.severity if a.severity in sev_counts else "Moderate"
        sev_counts[s] += 1

    # Anomaly type distribution
    type_counts = {}
    for a in anomalies:
        t = a.anomaly_type
        type_counts[t] = type_counts.get(t, 0) + 1

    # Energy vs Vibration scatter sample
    scatter_sample = []
    for r in readings[::max(1, len(readings)//100)]:
        scatter_sample.append({
            "temperature": r.temperature,
            "vibration": r.vibration,
            "power_kw": r.power_kw,
            "is_anomaly": r.is_anomaly_ground_truth,
            "machine_id": r.machine_id
        })

    return {
        "total_readings": len(readings),
        "total_anomalies_detected": len(anomalies),
        "machine_wise_anomalies": list(machine_anomaly_counts.values()),
        "severity_distribution": [
            {"severity": k, "count": v} for k, v in sev_counts.items()
        ],
        "anomaly_type_distribution": [
            {"type": k, "count": v} for k, v in type_counts.items()
        ],
        "correlation_sample": scatter_sample
    }

# ==========================================
# 9. DATASET MANAGEMENT & SIMULATION
# ==========================================
@router.post("/dataset/generate")
def generate_dataset_endpoint(payload: DatasetGenerateSchema, db: Session = Depends(get_db)):
    """
    Generates a realistic synthetic industrial dataset, initializes machines,
    fits the ML detector, and records metadata.
    """
    machines_data, readings_data = generate_industrial_dataset(
        num_machines=payload.num_machines,
        records_per_machine=payload.records_per_machine,
        anomaly_rate=payload.anomaly_rate,
        seed=payload.seed
    )

    # Clear existing demo records
    db.query(SensorReading).delete()
    db.query(AnomalyEvent).delete()
    db.query(Alert).delete()
    db.query(Recommendation).delete()
    db.query(RiskAssessmentRecord).delete()
    db.query(InvestigationRecord).delete()
    db.query(Machine).delete()
    db.commit()

    # Insert machines
    for m in machines_data:
        m_obj = Machine(
            id=m["id"],
            name=m["name"],
            machine_type=m["machine_type"],
            location=m["location"],
            criticality=m["criticality"],
            baseline_temp=m["baseline_temp"],
            baseline_vibration=m["baseline_vibration"],
            baseline_power=m["baseline_power"],
            baseline_rpm=m["baseline_rpm"],
            status="NORMAL"
        )
        db.add(m_obj)
    db.commit()

    # Bulk insert sensor readings
    reading_objs = [SensorReading(**r) for r in readings_data]
    db.bulk_save_objects(reading_objs)
    db.commit()

    # Train active detector on generated dataset
    df_readings = pd.DataFrame(readings_data)
    train_and_persist_detector(df_readings, contamination=payload.anomaly_rate, random_state=payload.seed)

    # Automatically identify initial anomalies and run investigation for top anomaly
    detector = get_active_detector()
    binary_preds, scores, raw_scores = detector.score_samples(df_readings)

    created_anomalies = 0
    anomaly_sample_id = None
    for idx, is_ano in enumerate(binary_preds):
        if is_ano == 1:
            r_dict = readings_data[idx]
            m_id = r_dict["machine_id"]
            m_info = next((m for m in machines_data if m["id"] == m_id), machines_data[0])
            pattern, severity, evidence = detector.classify_anomaly_pattern(r_dict, m_info)
            
            ano_id = f"ANO-{idx:04d}"
            ano_record = AnomalyEvent(
                id=ano_id,
                machine_id=m_id,
                timestamp=r_dict["timestamp"],
                anomaly_score=round(float(scores[idx]), 3),
                raw_score=round(float(raw_scores[idx]), 3),
                severity=severity,
                anomaly_type=pattern,
                detection_method="Isolation Forest",
                supporting_evidence=json.dumps(evidence),
                observed_readings=json.dumps({
                    "temperature_c": r_dict["temperature"],
                    "vibration_mm_s": r_dict["vibration"],
                    "power_kw": r_dict["power_kw"],
                    "rpm": r_dict["rpm"]
                }),
                status="NEW"
            )
            db.add(ano_record)
            created_anomalies += 1
            if anomaly_sample_id is None and severity in ["Critical", "High"]:
                anomaly_sample_id = (m_id, r_dict)
    
    db.commit()

    # Run at least 2 demo investigations so UI has rich immediate multi-agent content
    for m in machines_data[:2]:
        try:
            orchestrator.run_investigation(db, machine_id=m["id"], trigger_mode="INITIAL_DEMO")
        except Exception:
            pass

    return {
        "status": "success",
        "machines_created": len(machines_data),
        "readings_created": len(readings_data),
        "anomalies_detected": created_anomalies,
        "message": f"Successfully generated {len(readings_data)} records across {len(machines_data)} industrial machines."
    }

@router.get("/dataset/summary")
def get_dataset_summary(db: Session = Depends(get_db)):
    record_count = db.query(SensorReading).count()
    machine_count = db.query(Machine).count()
    anomaly_count = db.query(AnomalyEvent).count()

    first_reading = db.query(SensorReading).order_by(SensorReading.timestamp.asc()).first()
    last_reading = db.query(SensorReading).order_by(SensorReading.timestamp.desc()).first()

    return {
        "record_count": record_count,
        "machine_count": machine_count,
        "anomaly_count": anomaly_count,
        "time_range": {
            "start": first_reading.timestamp.isoformat() if first_reading else None,
            "end": last_reading.timestamp.isoformat() if last_reading else None
        },
        "features": ["temperature", "vibration", "power_kw", "rpm", "current_a", "production_load_pct", "operating_hours"],
        "data_quality_score": 98.5
    }

@router.post("/dataset/upload")
async def upload_dataset_endpoint(file: UploadFile = File(...), db: Session = Depends(get_db)):
    file_bytes = await file.read()
    is_valid, msg, quality_report, records = validate_and_parse_csv(file_bytes, file.filename)
    
    if not is_valid:
        raise HTTPException(status_code=400, detail=msg)

    # Insert parsed records
    df = pd.DataFrame(records)
    unique_machines = df["machine_id"].unique()

    # Ensure machines exist
    for m_id in unique_machines:
        existing = db.query(Machine).filter(Machine.id == str(m_id)).first()
        if not existing:
            m_obj = Machine(
                id=str(m_id),
                name=f"Industrial Asset {m_id}",
                machine_type="Machining Unit",
                location="Production Line",
                criticality="High",
                baseline_temp=float(df[df["machine_id"] == m_id]["temperature"].median()),
                baseline_vibration=float(df[df["machine_id"] == m_id]["vibration"].median()),
                baseline_power=float(df[df["machine_id"] == m_id]["power_kw"].median()),
                baseline_rpm=float(df[df["machine_id"] == m_id]["rpm"].median())
            )
            db.add(m_obj)
    db.commit()

    # Insert sensor readings
    reading_objs = []
    for r in records:
        ts = r["timestamp"]
        if not isinstance(ts, datetime.datetime):
            ts = pd.to_datetime(ts).to_pydatetime()
        reading_objs.append(SensorReading(
            machine_id=str(r["machine_id"]),
            timestamp=ts,
            temperature=float(r["temperature"]),
            vibration=float(r["vibration"]),
            power_kw=float(r["power_kw"]),
            rpm=float(r["rpm"]),
            current_a=float(r.get("current_a", 0.0)),
            production_load_pct=float(r.get("production_load_pct", 75.0)),
            operating_hours=float(r.get("operating_hours", 1200.0)),
            machine_state=str(r.get("machine_state", "RUNNING")),
            is_anomaly_ground_truth=bool(r.get("is_anomaly_ground_truth", False)),
            ground_truth_anomaly_type=str(r.get("ground_truth_anomaly_type", "")),
            ground_truth_severity=str(r.get("ground_truth_severity", "")),
            dataset_source="UPLOADED"
        ))
    
    db.bulk_save_objects(reading_objs)
    db.commit()

    # Retrain detector on uploaded data
    train_and_persist_detector(df)

    return {
        "status": "success",
        "message": f"Successfully parsed and ingested {len(records)} records from '{file.filename}'.",
        "quality_report": quality_report
    }

@router.get("/dataset/export")
def export_dataset_csv(db: Session = Depends(get_db)):
    readings = db.query(SensorReading).order_by(SensorReading.timestamp.desc()).limit(1000).all()
    rows = []
    for r in readings:
        rows.append({
            "timestamp": r.timestamp.isoformat(),
            "machine_id": r.machine_id,
            "temperature": r.temperature,
            "vibration": r.vibration,
            "power_kw": r.power_kw,
            "rpm": r.rpm,
            "current_a": r.current_a,
            "production_load_pct": r.production_load_pct,
            "machine_state": r.machine_state,
            "is_anomaly": r.is_anomaly_ground_truth,
            "anomaly_type": r.ground_truth_anomaly_type
        })
    df = pd.DataFrame(rows)
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    response = Response(content=stream.getvalue(), media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=nexus_ai_industrial_telemetry.csv"
    return response

# ==========================================
# 10. SIMULATION TRIGGER
# ==========================================
@router.post("/simulation/trigger")
def trigger_simulation_scenario(payload: SimulationScenarioSchema, db: Session = Depends(get_db)):
    machine = db.query(Machine).filter(Machine.id == payload.machine_id).first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    base_t = machine.baseline_temp
    base_v = machine.baseline_vibration
    base_p = machine.baseline_power
    base_rpm = machine.baseline_rpm
    mult = payload.magnitude_multiplier

    now = datetime.datetime.utcnow()
    # Inject anomalous physics parameters based on scenario
    if payload.scenario_type == "temperature_increase":
        sim_temp = base_t * mult + 15.0
        sim_vib = base_v * 1.1
        sim_pwr = base_p * 1.2
        sim_rpm = base_rpm
        sim_type = "Excessive temperature"
    elif payload.scenario_type == "vibration_increase":
        sim_temp = base_t * 1.05
        sim_vib = base_v * mult * 2.2
        sim_pwr = base_p * 1.15
        sim_rpm = base_rpm
        sim_type = "Abnormal vibration"
    elif payload.scenario_type == "energy_spike":
        sim_temp = base_t * 1.15
        sim_vib = base_v * 1.2
        sim_pwr = base_p * mult * 2.0
        sim_rpm = base_rpm
        sim_type = "Sudden energy spikes"
    elif payload.scenario_type == "combined_anomaly":
        sim_temp = base_t * mult + 20.0
        sim_vib = base_v * mult * 2.4
        sim_pwr = base_p * 1.5
        sim_rpm = base_rpm
        sim_type = "Combined temperature and vibration anomaly"
    elif payload.scenario_type == "rpm_variation":
        sim_temp = base_t
        sim_vib = base_v * 1.8
        sim_pwr = base_p
        sim_rpm = base_rpm * 0.65
        sim_type = "Unexpected RPM variation"
    else: # gradual deterioration
        sim_temp = base_t * 1.25
        sim_vib = base_v * 1.9
        sim_pwr = base_p * 1.3
        sim_rpm = base_rpm
        sim_type = "Excessive power consumption"

    reading_obj = SensorReading(
        machine_id=machine.id,
        timestamp=now,
        temperature=round(sim_temp, 1),
        vibration=round(sim_vib, 2),
        power_kw=round(sim_pwr, 1),
        rpm=round(sim_rpm, 0),
        current_a=round(sim_pwr * 1.8, 1),
        production_load_pct=88.0,
        operating_hours=1850.5,
        machine_state="RUNNING",
        is_anomaly_ground_truth=True,
        ground_truth_anomaly_type=sim_type,
        ground_truth_severity="Critical" if mult > 1.4 else "High",
        dataset_source="SIMULATION"
    )
    db.add(reading_obj)
    db.commit()
    db.refresh(reading_obj)

    investigation_result = None
    if payload.auto_investigate:
        investigation_result = orchestrator.run_investigation(
            db=db,
            machine_id=machine.id,
            reading_id=reading_obj.id,
            trigger_mode="SIMULATION"
        )

    return {
        "status": "success",
        "scenario_triggered": payload.scenario_type,
        "machine_id": machine.id,
        "simulated_reading": {
            "id": reading_obj.id,
            "temperature": reading_obj.temperature,
            "vibration": reading_obj.vibration,
            "power_kw": reading_obj.power_kw,
            "rpm": reading_obj.rpm,
            "timestamp": reading_obj.timestamp.isoformat()
        },
        "investigation": investigation_result
    }

# ==========================================
# 11. MODEL TRAINING & BENCHMARKING
# ==========================================
@router.post("/model/train")
def train_model_endpoint(payload: ModelTrainSchema, db: Session = Depends(get_db)):
    readings = db.query(SensorReading).all()
    if len(readings) < 10:
        raise HTTPException(status_code=400, detail="Insufficient records to train model. Generate or upload data first.")

    rows = [{
        "temperature": r.temperature,
        "vibration": r.vibration,
        "power_kw": r.power_kw,
        "rpm": r.rpm,
        "current_a": r.current_a,
        "production_load_pct": r.production_load_pct
    } for r in readings]

    df = pd.DataFrame(rows)
    detector = train_and_persist_detector(
        df,
        contamination=payload.contamination,
        n_estimators=payload.n_estimators,
        random_state=payload.random_state
    )

    return {
        "status": "success",
        "model": "Isolation Forest (Multivariate)",
        "records_trained_on": len(df),
        "features": detector.feature_names,
        "configuration": detector.training_summary,
        "trained_at": datetime.datetime.utcnow().isoformat()
    }

@router.post("/model/evaluate")
def evaluate_model_endpoint(payload: ModelEvaluateSchema, db: Session = Depends(get_db)):
    readings = db.query(SensorReading).all()
    if len(readings) < 20:
        raise HTTPException(status_code=400, detail="Insufficient records to evaluate model. Generate or upload data first.")

    rows = [{
        "timestamp": r.timestamp,
        "temperature": r.temperature,
        "vibration": r.vibration,
        "power_kw": r.power_kw,
        "rpm": r.rpm,
        "current_a": r.current_a,
        "production_load_pct": r.production_load_pct,
        "is_anomaly_ground_truth": r.is_anomaly_ground_truth
    } for r in readings]

    df = pd.DataFrame(rows)
    results = evaluate_models_on_dataset(
        df=df,
        contamination=payload.contamination,
        n_estimators=payload.n_estimators,
        test_ratio=payload.test_ratio,
        time_aware=payload.time_aware
    )
    return results

# ==========================================
# 12. REPORTS & EXPORTS
# ==========================================
@router.get("/reports/{investigation_id}")
def generate_investigation_report(investigation_id: str, db: Session = Depends(get_db)):
    inv = db.query(InvestigationRecord).filter(InvestigationRecord.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")

    machine = db.query(Machine).filter(Machine.id == inv.machine_id).first()
    monitoring = json.loads(inv.monitoring_output) if inv.monitoring_output else {}
    investigation = json.loads(inv.investigation_output) if inv.investigation_output else {}
    risk = json.loads(inv.risk_output) if inv.risk_output else {}
    recs = json.loads(inv.planning_output) if inv.planning_output else []

    report_payload = {
        "report_id": f"REP-{inv.id}",
        "generation_timestamp": datetime.datetime.utcnow().isoformat(),
        "facility": "Global Manufacturing Plant Bay 1-2",
        "machine": {
            "id": machine.id if machine else inv.machine_id,
            "name": machine.name if machine else "Asset",
            "type": machine.machine_type if machine else "N/A",
            "location": machine.location if machine else "Plant Floor",
            "criticality": machine.criticality if machine else "High"
        },
        "detection": monitoring,
        "investigation": investigation,
        "risk_assessment": risk,
        "action_plan": recs,
        "orchestrator_summary": inv.summary,
        "processing_engine": inv.processing_mode
    }
    return report_payload
