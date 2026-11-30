from .session import Base, engine, SessionLocal, get_db
from .models import (
    Machine, SensorReading, AnomalyEvent, InvestigationRecord,
    AgentExecutionLog, RiskAssessmentRecord, Recommendation, Alert,
    DatasetMetadata, InvestigationQA
)

def init_db():
    Base.metadata.create_all(bind=engine)
