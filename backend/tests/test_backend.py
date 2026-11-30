import pytest
import os
import datetime
import pandas as pd
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

from app.database.session import Base
from app.database.session import get_db
from app.database.models import Machine, SensorReading, AnomalyEvent, Alert, Recommendation, InvestigationRecord
from app.main import app, get_cors_origins
from app.data.generator import generate_industrial_dataset
from app.data.validation import validate_and_parse_csv
from app.ml.detector import IsolationForestDetector, StatisticalThresholdDetector
from app.ml.evaluation import evaluate_models_on_dataset
from app.ml.training import train_and_persist_detector, get_active_detector
from app.agents.orchestrator import AgentOrchestrator
from app.api import endpoints
from app.schemas.schemas import (
    RecommendationUpdateSchema, AlertUpdateSchema,
    DatasetGenerateSchema, SimulationScenarioSchema
)

# Test database in memory
TEST_DB_URL = "sqlite:///:memory:"
test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    # Seed 4 machines and readings
    machines, readings = generate_industrial_dataset(num_machines=4, records_per_machine=30, seed=101)
    for m in machines:
        db.add(Machine(
            id=m["id"],
            name=m["name"],
            machine_type=m["machine_type"],
            location=m["location"],
            criticality=m["criticality"],
            baseline_temp=m["baseline_temp"],
            baseline_vibration=m["baseline_vibration"],
            baseline_power=m["baseline_power"],
            baseline_rpm=m["baseline_rpm"]
        ))
    db.commit()
    reading_objs = [SensorReading(**r) for r in readings]
    db.bulk_save_objects(reading_objs)
    db.commit()
    
    # Train detector
    df = pd.DataFrame(readings)
    train_and_persist_detector(df, contamination=0.1, n_estimators=50, random_state=42)

    yield db
    db.close()
    Base.metadata.drop_all(bind=test_engine)

def test_health_endpoint(db_session):
    health = endpoints.get_health(db=db_session)
    assert health.status == "healthy"
    assert health.database_connected is True
    assert health.active_dataset_records > 0

def test_dataset_generation():
    machines, readings = generate_industrial_dataset(num_machines=5, records_per_machine=25, anomaly_rate=0.08, seed=99)
    assert len(machines) == 5
    assert len(readings) == 125
    for r in readings:
        assert "machine_id" in r
        assert "temperature" in r
        assert "vibration" in r
        assert "power_kw" in r
        assert "rpm" in r
        assert r["temperature"] > 0
        assert r["power_kw"] > 0

def test_csv_validation():
    valid_csv = (
        "timestamp,machine_id,temperature,vibration,power_kw,rpm\n"
        "2026-11-30 10:00:00,MCH-01,65.2,1.8,14.5,1750\n"
        "2026-11-30 10:15:00,MCH-01,66.1,1.9,15.0,1750\n"
        "2026-11-30 10:30:00,MCH-01,65.8,1.7,14.8,1750\n"
        "2026-11-30 10:45:00,MCH-01,88.4,4.2,28.5,1750\n"
        "2026-11-30 11:00:00,MCH-01,65.5,1.8,14.6,1750\n"
    ).encode("utf-8")

    is_valid, msg, report, records = validate_and_parse_csv(valid_csv, "test_upload.csv")
    assert is_valid is True
    assert len(records) == 5
    assert report["machine_count"] == 1
    assert report["data_quality_score"] > 80.0

    # Invalid CSV check (missing required columns with sufficient rows)
    invalid_csv = (
        "timestamp,machine_id\n"
        "2026-01-01,M1\n"
        "2026-01-02,M1\n"
        "2026-01-03,M1\n"
        "2026-01-04,M1\n"
        "2026-01-05,M1\n"
    ).encode("utf-8")
    is_valid_inv, msg_inv, _, _ = validate_and_parse_csv(invalid_csv, "bad.csv")
    assert is_valid_inv is False
    assert "Missing required columns" in msg_inv

def test_isolation_forest_detection():
    machines, readings = generate_industrial_dataset(num_machines=3, records_per_machine=40, anomaly_rate=0.1, seed=42)
    df = pd.DataFrame(readings)
    detector = IsolationForestDetector(contamination=0.1, n_estimators=50, random_state=42)
    detector.fit(df)
    assert detector.is_trained is True

    preds, scores, raw_scores = detector.score_samples(df)
    assert len(preds) == len(df)
    assert len(scores) == len(df)
    assert (scores >= 0.0).all() and (scores <= 1.0).all()

def test_model_evaluation_metrics():
    machines, readings = generate_industrial_dataset(num_machines=4, records_per_machine=40, anomaly_rate=0.1, seed=77)
    df = pd.DataFrame(readings)
    benchmarks = evaluate_models_on_dataset(df, contamination=0.1, n_estimators=50, time_aware=True)
    
    assert "isolation_forest" in benchmarks
    assert "statistical_baseline" in benchmarks
    iso = benchmarks["isolation_forest"]
    assert "precision" in iso
    assert "recall" in iso
    assert "f1_score" in iso
    assert "accuracy" in iso
    assert "confusion_matrix" in iso
    cm = iso["confusion_matrix"]
    assert cm["true_positive"] + cm["false_positive"] + cm["true_negative"] + cm["false_negative"] == benchmarks["test_size"]

def test_orchestrator_multi_agent_workflow(db_session):
    orchestrator = AgentOrchestrator()
    result = orchestrator.run_investigation(db_session, machine_id="MCH-CNC-01", trigger_mode="TEST")
    
    assert result["status"] == "COMPLETED"
    assert "monitoring" in result
    assert "investigation" in result
    assert "risk" in result
    assert "recommendations" in result
    assert len(result["recommendations"]) >= 1
    assert 0.0 <= result["risk"]["risk_score"] <= 100.0

    # Test conversational Q&A
    inv_id = result["investigation_id"]
    qa_res = orchestrator.answer_investigation_question(db_session, inv_id, "Why was this machine flagged?")
    assert "answer" in qa_res
    assert len(qa_res["answer"]) > 10
    assert qa_res["processing_mode"] == "Deterministic Contextual Reasoning Engine"

def test_recommendation_and_alert_crud(db_session):
    # Fetch recommendations
    recs = endpoints.get_recommendations(db=db_session)
    assert len(recs) > 0
    target_rec = recs[0]

    # Update recommendation status
    update_res = endpoints.update_recommendation(
        recommendation_id=target_rec["id"],
        payload=RecommendationUpdateSchema(status="Approved", comment="Verified by Lead Technician", reviewed_by="Lead Tech"),
        db=db_session
    )
    assert update_res["status"] == "Approved"
    assert update_res["review_comment"] == "Verified by Lead Technician"

    # Fetch alerts
    alerts = endpoints.get_alerts(db=db_session)
    if alerts:
        target_alert = alerts[0]
        alt_res = endpoints.update_alert(
            alert_id=target_alert["id"],
            payload=AlertUpdateSchema(status="ACKNOWLEDGED"),
            db=db_session
        )
        assert alt_res["status"] == "ACKNOWLEDGED"

def test_dashboard_and_machine_endpoints(db_session):
    dash = endpoints.get_dashboard_summary(db=db_session)
    assert "metrics" in dash
    assert dash["metrics"]["total_machines"] >= 4
    assert "energy_trend" in dash
    assert "machine_health" in dash

    machines = endpoints.get_machines(db=db_session)
    assert len(machines) >= 4
    m_id = machines[0]["id"]
    m_detail = endpoints.get_machine_detail(machine_id=m_id, db=db_session)
    assert m_detail["machine"]["id"] == m_id
    assert "readings_chart" in m_detail

def test_dashboard_summary_http_route_and_cors(db_session):
    app.dependency_overrides[get_db] = lambda: db_session
    client = TestClient(app)
    try:
        response = client.get("/api/dashboard/summary")
        assert response.status_code == 200
        payload = response.json()
        assert "metrics" in payload
        assert "energy_trend" in payload
        assert "machine_health" in payload
        assert "recent_alerts" in payload
        assert "recent_investigations" in payload
        assert "recommended_actions" in payload
        for alert in payload["recent_alerts"]:
            assert {
                "id", "machine_id", "timestamp", "severity", "alert_type",
                "status", "description", "risk_score",
            } <= alert.keys()
        for recommendation in payload["recommended_actions"]:
            assert {
                "id", "machine_id", "priority", "action_title",
                "reason", "status", "suggested_role", "created_at",
            } <= recommendation.keys()

        preflight = client.options(
            "/api/dashboard/summary",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers["access-control-allow-origin"] == "http://localhost:5173"
    finally:
        app.dependency_overrides.pop(get_db, None)

def test_cors_origins_are_configurable(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("CORS_ORIGINS", "https://nexus.example, https://preview.example/")

    assert get_cors_origins() == ["https://nexus.example", "https://preview.example"]

    monkeypatch.setenv("ENVIRONMENT", "development")
    assert get_cors_origins() == [
        "https://nexus.example",
        "https://preview.example",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

def test_simulation_trigger(db_session):
    scenario = SimulationScenarioSchema(
        machine_id="MCH-CNC-01",
        scenario_type="vibration_increase",
        magnitude_multiplier=1.8,
        auto_investigate=True
    )
    sim_res = endpoints.trigger_simulation_scenario(payload=scenario, db=db_session)
    assert sim_res["status"] == "success"
    assert sim_res["simulated_reading"]["vibration"] > 0
    assert sim_res["investigation"] is not None
    assert sim_res["investigation"]["status"] == "COMPLETED"

def test_report_generation(db_session):
    invs = endpoints.get_investigations(db=db_session)
    assert len(invs) > 0
    inv_id = invs[0]["id"]
    report = endpoints.generate_investigation_report(investigation_id=inv_id, db=db_session)
    assert report["report_id"] == f"REP-{inv_id}"
    assert "machine" in report
    assert "detection" in report
    assert "investigation" in report
    assert "risk_assessment" in report
    assert "action_plan" in report
