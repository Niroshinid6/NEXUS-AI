import datetime
import json
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from .models import (
    Machine, SensorReading, AnomalyEvent, InvestigationRecord,
    AgentExecutionLog, RiskAssessmentRecord, Recommendation, Alert,
    DatasetMetadata, InvestigationQA
)

class MachineRepository:
    @staticmethod
    def get_all(db: Session) -> List[Machine]:
        return db.query(Machine).order_by(Machine.id).all()

    @staticmethod
    def get_by_id(db: Session, machine_id: str) -> Optional[Machine]:
        return db.query(Machine).filter(Machine.id == machine_id).first()

    @staticmethod
    def update_status(db: Session, machine_id: str, status: str, risk_score: Optional[float] = None) -> Optional[Machine]:
        m = db.query(Machine).filter(Machine.id == machine_id).first()
        if m:
            m.status = status
            if risk_score is not None:
                m.last_risk_score = risk_score
            m.last_updated = datetime.datetime.utcnow()
            db.commit()
            db.refresh(m)
        return m


class SensorRepository:
    @staticmethod
    def get_readings_for_machine(
        db: Session,
        machine_id: str,
        limit: int = 150,
        start_date: Optional[datetime.datetime] = None,
        end_date: Optional[datetime.datetime] = None
    ) -> List[SensorReading]:
        query = db.query(SensorReading).filter(SensorReading.machine_id == machine_id)
        if start_date:
            query = query.filter(SensorReading.timestamp >= start_date)
        if end_date:
            query = query.filter(SensorReading.timestamp <= end_date)
        return query.order_by(desc(SensorReading.timestamp)).limit(limit).all()

    @staticmethod
    def get_latest_reading(db: Session, machine_id: str) -> Optional[SensorReading]:
        return db.query(SensorReading).filter(SensorReading.machine_id == machine_id)\
            .order_by(desc(SensorReading.timestamp)).first()

    @staticmethod
    def add_reading(db: Session, reading: SensorReading) -> SensorReading:
        db.add(reading)
        db.commit()
        db.refresh(reading)
        return reading


class AnomalyRepository:
    @staticmethod
    def get_all(db: Session, limit: int = 100, severity: Optional[str] = None, machine_id: Optional[str] = None) -> List[AnomalyEvent]:
        q = db.query(AnomalyEvent)
        if severity and severity != "ALL":
            q = q.filter(AnomalyEvent.severity == severity)
        if machine_id and machine_id != "ALL":
            q = q.filter(AnomalyEvent.machine_id == machine_id)
        return q.order_by(desc(AnomalyEvent.timestamp)).limit(limit).all()

    @staticmethod
    def get_by_id(db: Session, anomaly_id: str) -> Optional[AnomalyEvent]:
        return db.query(AnomalyEvent).filter(AnomalyEvent.id == anomaly_id).first()


class AlertRepository:
    @staticmethod
    def get_all(db: Session, limit: int = 100, status: Optional[str] = None) -> List[Alert]:
        q = db.query(Alert)
        if status and status != "ALL":
            q = q.filter(Alert.status == status)
        return q.order_by(desc(Alert.timestamp)).limit(limit).all()

    @staticmethod
    def update_status(db: Session, alert_id: str, new_status: str) -> Optional[Alert]:
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if alert:
            alert.status = new_status
            if new_status == "ACKNOWLEDGED":
                alert.acknowledged_at = datetime.datetime.utcnow()
            elif new_status == "RESOLVED":
                alert.resolved_at = datetime.datetime.utcnow()
            db.commit()
            db.refresh(alert)
        return alert


class RecommendationRepository:
    @staticmethod
    def get_all(db: Session, limit: int = 100, status: Optional[str] = None, machine_id: Optional[str] = None) -> List[Recommendation]:
        q = db.query(Recommendation)
        if status and status != "ALL":
            q = q.filter(Recommendation.status == status)
        if machine_id and machine_id != "ALL":
            q = q.filter(Recommendation.machine_id == machine_id)
        return q.order_by(desc(Recommendation.created_at)).limit(limit).all()

    @staticmethod
    def update_status(
        db: Session,
        rec_id: str,
        status: str,
        comment: Optional[str] = None,
        reviewed_by: Optional[str] = "Operator (Demo)"
    ) -> Optional[Recommendation]:
        rec = db.query(Recommendation).filter(Recommendation.id == rec_id).first()
        if rec:
            rec.status = status
            if comment:
                rec.review_comment = comment
            rec.reviewed_by = reviewed_by
            rec.reviewed_at = datetime.datetime.utcnow()
            db.commit()
            db.refresh(rec)
        return rec
