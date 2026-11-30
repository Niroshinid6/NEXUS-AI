import os
import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import init_db, SessionLocal
from .database.models import Machine, SensorReading
from .data.generator import generate_industrial_dataset
from .ml.training import train_and_persist_detector
from .agents.orchestrator import AgentOrchestrator
from .api.endpoints import router as api_router
import pandas as pd

app = FastAPI(
    title="NEXUS AI — Multi-Agent Industrial Operations Intelligence System",
    description="Intelligent industrial decision-support platform transforming machine and energy telemetry into actionable operational intelligence through coordinated AI agents.",
    version="2.0.36",
    docs_url="/docs",
    redoc_url="/redoc"
)


def get_cors_origins() -> list[str]:
    origins = [
        origin.strip().rstrip("/")
        for origin in os.getenv("CORS_ORIGINS", "").split(",")
        if origin.strip()
    ]
    if os.getenv("ENVIRONMENT", "development").lower() == "development":
        origins.extend(["http://localhost:5173", "http://127.0.0.1:5173"])
    return list(dict.fromkeys(origins))


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount endpoints
app.include_router(api_router, prefix="/api")

@app.on_event("startup")
def on_startup():
    init_db()
    db = SessionLocal()
    try:
        # Check if database has machines, otherwise initialize demo dataset
        existing_machines = db.query(Machine).count()
        if existing_machines == 0:
            print("[NEXUS AI] Seeding initial demonstration dataset...")
            machines_data, readings_data = generate_industrial_dataset(
                num_machines=8,
                records_per_machine=60,
                anomaly_rate=0.08,
                seed=42
            )
            for m in machines_data:
                db.add(Machine(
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
                ))
            db.commit()

            reading_objs = [SensorReading(**r) for r in readings_data]
            db.bulk_save_objects(reading_objs)
            db.commit()

            # Train active detector
            df = pd.DataFrame(readings_data)
            train_and_persist_detector(df, contamination=0.08, n_estimators=60, random_state=42)
            print("[NEXUS AI] Initial dataset and Isolation Forest model successfully initialized.")

            # Trigger initial demo investigations for machines with anomalies
            orchestrator = AgentOrchestrator()
            for m in machines_data[:2]:
                try:
                    orchestrator.run_investigation(db, machine_id=m["id"], trigger_mode="INITIAL_DEMO")
                except Exception as err:
                    print(f"Warning during demo investigation: {err}")
    finally:
        db.close()

@app.get("/")
def root():
    return {
        "message": "NEXUS AI Industrial Operations Intelligence System API",
        "status": "online",
        "docs": "/docs",
        "endpoints": "/api/health"
    }
