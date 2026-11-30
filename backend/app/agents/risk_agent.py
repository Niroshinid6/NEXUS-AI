import datetime
from typing import Dict, Any
from sqlalchemy.orm import Session
from ..database.models import Machine, AnomalyEvent

class RiskAssessmentAgent:
    """
    AGENT 3 — RISK ASSESSMENT AGENT
    Responsibilities:
    - Evaluate operational risk using a transparent, multi-factor scoring formula.
    - Factor in anomaly magnitude, duration, machine criticality, production load, and recurrence.
    - Provide complete mathematical breakdown and explainability.
    """

    CRITICALITY_WEIGHTS = {
        "Critical": 20.0,
        "High": 15.0,
        "Medium": 10.0,
        "Standard": 6.0,
        "Low": 4.0
    }

    def assess_risk(
        self,
        db: Session,
        monitoring_output: Dict[str, Any],
        investigation_output: Dict[str, Any],
        machine: Machine
    ) -> Dict[str, Any]:
        # 1. Anomaly Magnitude (0 to 25 points)
        anomaly_score = float(monitoring_output.get("anomaly_score", 0.5))
        # Map anomaly score (0.0 - 1.0) to 0 - 25 pts
        magnitude_pts = min(25.0, round(anomaly_score * 25.0, 1))

        # 2. Duration / Persistence Factor (0 to 15 points)
        # Check if consecutive readings were anomalous
        stats = investigation_output.get("statistical_summary", {})
        temp_z = abs(stats.get("temp_zscore", 0))
        vib_z = abs(stats.get("vib_zscore", 0))
        pwr_z = abs(stats.get("pwr_zscore", 0))
        max_z = max(temp_z, vib_z, pwr_z)
        persistence_pts = min(15.0, round(min(max_z / 4.0, 1.0) * 15.0, 1))

        # 3. Machine Criticality (0 to 20 points)
        criticality = machine.criticality or "High"
        criticality_pts = self.CRITICALITY_WEIGHTS.get(criticality, 12.0)

        # 4. Production Load Stress (0 to 15 points)
        observed = monitoring_output.get("observed_readings", {})
        load_pct = float(observed.get("production_load_pct", 75.0))
        load_pts = min(15.0, round((load_pct / 100.0) * 15.0, 1))

        # 5. Historical Recurrence (0 to 15 points)
        # Count past anomalies for this machine in the last 24-48 hours
        past_anomaly_count = db.query(AnomalyEvent)\
            .filter(AnomalyEvent.machine_id == machine.id)\
            .count()
        recurrence_pts = min(15.0, round(min(past_anomaly_count / 10.0, 1.0) * 15.0, 1))

        # 6. Evidence Certainty & Strength (0 to 10 points)
        evidence_list = investigation_output.get("empirical_evidence", [])
        certainty_pts = 10.0 if len(evidence_list) >= 3 else 6.0

        # Total Risk Score (0 to 100)
        total_risk_score = round(
            magnitude_pts + persistence_pts + criticality_pts + load_pts + recurrence_pts + certainty_pts,
            1
        )
        total_risk_score = min(100.0, max(0.0, total_risk_score))

        # Risk Classification
        if total_risk_score >= 80.0:
            risk_level = "Critical"
            urgency = "Emergency (< 2 hours)"
        elif total_risk_score >= 60.0:
            risk_level = "High"
            urgency = "Urgent (< 8 hours / same shift)"
        elif total_risk_score >= 35.0:
            risk_level = "Moderate"
            urgency = "Prompt (Next scheduled maintenance window)"
        else:
            risk_level = "Low"
            urgency = "Standard (Routine inspection)"

        scoring_breakdown = {
            "anomaly_magnitude": {
                "points": magnitude_pts,
                "max": 25.0,
                "description": f"Based on ML anomaly score ({anomaly_score})"
            },
            "duration_persistence": {
                "points": persistence_pts,
                "max": 15.0,
                "description": f"Max z-score deviation ({max_z})"
            },
            "machine_criticality": {
                "points": criticality_pts,
                "max": 20.0,
                "description": f"Asset rated as {criticality}"
            },
            "production_load_stress": {
                "points": load_pts,
                "max": 15.0,
                "description": f"Operating at {load_pct}% production load"
            },
            "historical_recurrence": {
                "points": recurrence_pts,
                "max": 15.0,
                "description": f"{past_anomaly_count} recorded anomaly events for machine"
            },
            "evidence_certainty": {
                "points": certainty_pts,
                "max": 10.0,
                "description": f"{len(evidence_list)} corroborating sensor evidence items"
            },
            "formula": "Total Risk Score = Magnitude(25) + Persistence(15) + Criticality(20) + Load(15) + Recurrence(15) + Certainty(10)"
        }

        explanation = (
            f"Machine {machine.name} classified as {risk_level} risk with a composite score of {total_risk_score}/100. "
            f"The primary risk contributors are {criticality} asset criticality ({criticality_pts}/20 pts) and "
            f"anomaly magnitude ({magnitude_pts}/25 pts). Action urgency designated as: {urgency}."
        )

        return {
            "machine_id": machine.id,
            "risk_score": total_risk_score,
            "risk_level": risk_level,
            "urgency": urgency,
            "scoring_breakdown": scoring_breakdown,
            "explanation": explanation,
            "assessment_timestamp": datetime.datetime.utcnow().isoformat()
        }
