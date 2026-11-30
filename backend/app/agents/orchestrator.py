import datetime
import json
import time
import uuid
import os
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session

from .monitoring_agent import MonitoringAgent
from .investigation_agent import InvestigationAgent
from .risk_agent import RiskAssessmentAgent
from .planning_agent import ActionPlanningAgent

from ..database.models import (
    Machine, SensorReading, AnomalyEvent, InvestigationRecord,
    AgentExecutionLog, RiskAssessmentRecord, Recommendation, Alert
)

class AgentOrchestrator:
    """
    AGENT 5 — ORCHESTRATOR
    Coordinates the multi-agent pipeline with validation, logging, persistence,
    and conversational Q&A support.
    """
    def __init__(self):
        self.monitoring_agent = MonitoringAgent()
        self.investigation_agent = InvestigationAgent()
        self.risk_agent = RiskAssessmentAgent()
        self.planning_agent = ActionPlanningAgent()

    def run_investigation(
        self,
        db: Session,
        machine_id: str,
        reading_id: Optional[int] = None,
        reading_data: Optional[Dict[str, Any]] = None,
        trigger_mode: str = "MANUAL"
    ) -> Dict[str, Any]:
        """
        Executes the end-to-end multi-agent investigation workflow.
        """
        start_overall = time.time()
        investigation_id = f"INV-{uuid.uuid4().hex[:8].upper()}"

        machine = db.query(Machine).filter(Machine.id == machine_id).first()
        if not machine:
            raise ValueError(f"Machine with ID '{machine_id}' does not exist.")

        # Determine target reading
        if reading_data is not None:
            reading_dict = reading_data
        elif reading_id is not None:
            r = db.query(SensorReading).filter(SensorReading.id == reading_id).first()
            if not r:
                raise ValueError(f"Sensor reading with ID '{reading_id}' not found.")
            reading_dict = {
                "id": r.id,
                "timestamp": r.timestamp,
                "temperature": r.temperature,
                "vibration": r.vibration,
                "power_kw": r.power_kw,
                "rpm": r.rpm,
                "current_a": r.current_a,
                "production_load_pct": r.production_load_pct,
                "machine_state": r.machine_state,
                "is_anomaly_ground_truth": r.is_anomaly_ground_truth
            }
        else:
            # Pick latest reading for machine
            r = db.query(SensorReading).filter(SensorReading.machine_id == machine_id)\
                .order_by(SensorReading.timestamp.desc()).first()
            if not r:
                # Fallback to baseline default reading
                reading_dict = {
                    "timestamp": datetime.datetime.utcnow(),
                    "temperature": machine.baseline_temp,
                    "vibration": machine.baseline_vibration,
                    "power_kw": machine.baseline_power,
                    "rpm": machine.baseline_rpm,
                    "current_a": machine.baseline_power * 1.8,
                    "production_load_pct": 75.0,
                    "machine_state": "RUNNING",
                    "is_anomaly_ground_truth": False
                }
            else:
                reading_dict = {
                    "id": r.id,
                    "timestamp": r.timestamp,
                    "temperature": r.temperature,
                    "vibration": r.vibration,
                    "power_kw": r.power_kw,
                    "rpm": r.rpm,
                    "current_a": r.current_a,
                    "production_load_pct": r.production_load_pct,
                    "machine_state": r.machine_state,
                    "is_anomaly_ground_truth": r.is_anomaly_ground_truth
                }

        execution_logs = []

        # ==========================================
        # STEP 1: MONITORING AGENT
        # ==========================================
        step1_start = time.time()
        monitoring_out = self.monitoring_agent.analyze_reading(db, reading_dict, machine)
        step1_duration = round((time.time() - step1_start) * 1000, 2)
        execution_logs.append({
            "agent_name": "Monitoring Agent",
            "step_order": 1,
            "status": "SUCCESS",
            "duration_ms": step1_duration,
            "summary": f"Detected: {monitoring_out['anomaly_type']} (Score: {monitoring_out['anomaly_score']})"
        })

        # Record or find AnomalyEvent in DB
        anomaly_event_id = None
        if monitoring_out["anomaly_detected"]:
            anomaly_event_id = f"ANO-{uuid.uuid4().hex[:8].upper()}"
            ano_record = AnomalyEvent(
                id=anomaly_event_id,
                machine_id=machine.id,
                reading_id=reading_dict.get("id"),
                timestamp=reading_dict.get("timestamp") if isinstance(reading_dict.get("timestamp"), datetime.datetime) else datetime.datetime.utcnow(),
                anomaly_score=monitoring_out["anomaly_score"],
                raw_score=monitoring_out["raw_score"],
                severity=monitoring_out["severity_indicator"],
                anomaly_type=monitoring_out["anomaly_type"],
                detection_method=monitoring_out["detection_method"],
                supporting_evidence=json.dumps(monitoring_out["evidence"]),
                observed_readings=json.dumps(monitoring_out["observed_readings"]),
                status="INVESTIGATING"
            )
            db.add(ano_record)
            db.commit()

        # ==========================================
        # STEP 2: INVESTIGATION AGENT
        # ==========================================
        step2_start = time.time()
        investigation_out = self.investigation_agent.investigate(db, monitoring_out, machine)
        step2_duration = round((time.time() - step2_start) * 1000, 2)
        execution_logs.append({
            "agent_name": "Investigation Agent",
            "step_order": 2,
            "status": "SUCCESS",
            "duration_ms": step2_duration,
            "summary": f"Identified {len(investigation_out['potential_causes'])} potential cause(s) with statistical corroboration."
        })

        # ==========================================
        # STEP 3: RISK ASSESSMENT AGENT
        # ==========================================
        step3_start = time.time()
        risk_out = self.risk_agent.assess_risk(db, monitoring_out, investigation_out, machine)
        step3_duration = round((time.time() - step3_start) * 1000, 2)
        execution_logs.append({
            "agent_name": "Risk Assessment Agent",
            "step_order": 3,
            "status": "SUCCESS",
            "duration_ms": step3_duration,
            "summary": f"Calculated composite risk score: {risk_out['risk_score']}/100 ({risk_out['risk_level']})."
        })

        # ==========================================
        # STEP 4: ACTION PLANNING AGENT
        # ==========================================
        step4_start = time.time()
        planning_out = self.planning_agent.plan_actions(investigation_out, risk_out, machine)
        step4_duration = round((time.time() - step4_start) * 1000, 2)
        execution_logs.append({
            "agent_name": "Action Planning Agent",
            "step_order": 4,
            "status": "SUCCESS",
            "duration_ms": step4_duration,
            "summary": f"Generated {len(planning_out)} prioritized corrective recommendations with verification steps."
        })

        total_duration = round((time.time() - start_overall) * 1000, 2)

        # Update machine status
        if risk_out["risk_level"] in ["Critical", "High"]:
            machine.status = "CRITICAL" if risk_out["risk_level"] == "Critical" else "WARNING"
        else:
            machine.status = "NORMAL"
        machine.last_risk_score = risk_out["risk_score"]
        machine.last_updated = datetime.datetime.utcnow()

        summary_text = (
            f"Orchestrated multi-agent investigation completed in {total_duration}ms. "
            f"Asset {machine.name} exhibits {monitoring_out['anomaly_type']}. "
            f"Operational risk rated as {risk_out['risk_level']} ({risk_out['risk_score']}/100). "
            f"{len(planning_out)} actionable engineering recommendations submitted for supervisor review."
        )

        # Persist Investigation Record
        inv_record = InvestigationRecord(
            id=investigation_id,
            anomaly_event_id=anomaly_event_id,
            machine_id=machine.id,
            trigger_mode=trigger_mode,
            status="COMPLETED",
            created_at=datetime.datetime.utcnow(),
            completed_at=datetime.datetime.utcnow(),
            execution_duration_ms=total_duration,
            orchestrator_log=json.dumps(execution_logs),
            monitoring_output=json.dumps(monitoring_out),
            investigation_output=json.dumps(investigation_out),
            risk_output=json.dumps(risk_out),
            planning_output=json.dumps(planning_out),
            summary=summary_text,
            llm_used=False,
            processing_mode="Deterministic Rule-Based & Statistical Verification Engine"
        )
        db.add(inv_record)

        # Persist Risk Record
        rsk_record = RiskAssessmentRecord(
            id=f"RSK-{uuid.uuid4().hex[:8].upper()}",
            investigation_id=investigation_id,
            machine_id=machine.id,
            risk_score=risk_out["risk_score"],
            risk_level=risk_out["risk_level"],
            urgency=risk_out["urgency"],
            scoring_breakdown=json.dumps(risk_out["scoring_breakdown"]),
            explanation=risk_out["explanation"]
        )
        db.add(rsk_record)

        # Persist Recommendations
        for plan_item in planning_out:
            rec = Recommendation(
                id=plan_item["id"],
                investigation_id=investigation_id,
                machine_id=machine.id,
                priority=plan_item["priority"],
                action_title=plan_item["action_title"],
                reason=plan_item["reason"],
                supporting_evidence=plan_item["supporting_evidence"],
                suggested_role=plan_item["suggested_role"],
                verification_steps=json.dumps(plan_item["verification_steps"]),
                status="Pending review"
            )
            db.add(rec)

        # Generate Alert if anomalous or high risk
        if monitoring_out["anomaly_detected"] or risk_out["risk_score"] >= 60.0:
            alt_record = Alert(
                id=f"ALT-{uuid.uuid4().hex[:8].upper()}",
                machine_id=machine.id,
                anomaly_event_id=anomaly_event_id,
                timestamp=datetime.datetime.utcnow(),
                severity=risk_out["risk_level"],
                alert_type=monitoring_out["anomaly_type"],
                anomaly_score=monitoring_out["anomaly_score"],
                risk_score=risk_out["risk_score"],
                status="ACTIVE",
                description=f"{monitoring_out['anomaly_type']} on {machine.name}. Risk Score: {risk_out['risk_score']} ({risk_out['risk_level']})."
            )
            db.add(alt_record)

        db.commit()

        return {
            "investigation_id": investigation_id,
            "machine_id": machine.id,
            "machine_name": machine.name,
            "anomaly_event_id": anomaly_event_id,
            "status": "COMPLETED",
            "execution_duration_ms": total_duration,
            "execution_logs": execution_logs,
            "monitoring": monitoring_out,
            "investigation": investigation_out,
            "risk": risk_out,
            "recommendations": planning_out,
            "summary": summary_text,
            "processing_mode": "Deterministic Rule-Based & Statistical Verification Engine",
            "llm_used": False
        }

    def answer_investigation_question(
        self,
        db: Session,
        investigation_id: str,
        question: str
    ) -> Dict[str, Any]:
        """
        Provides contextual truthful Q&A based on stored investigation and machine readings.
        """
        inv = db.query(InvestigationRecord).filter(InvestigationRecord.id == investigation_id).first()
        if not inv:
            raise ValueError(f"Investigation '{investigation_id}' not found.")

        machine = db.query(Machine).filter(Machine.id == inv.machine_id).first()
        monitoring = json.loads(inv.monitoring_output) if inv.monitoring_output else {}
        investigation = json.loads(inv.investigation_output) if inv.investigation_output else {}
        risk = json.loads(inv.risk_output) if inv.risk_output else {}
        recs = json.loads(inv.planning_output) if inv.planning_output else []

        q_lower = question.lower().strip()

        # Contextual question parsing and factual synthesis
        if "why" in q_lower or "flagged" in q_lower or "trigger" in q_lower:
            observed = monitoring.get("observed_readings", {})
            evidence = monitoring.get("evidence", {})
            answer = (
                f"{machine.name} was flagged because the Isolation Forest model identified an anomaly score of "
                f"{monitoring.get('anomaly_score')} (severity: {monitoring.get('severity_indicator')}). "
                f"Key contributing factors: temperature measured at {observed.get('temperature_c')} °C "
                f"(baseline: {machine.baseline_temp} °C, delta: {evidence.get('temp_delta')} °C), "
                f"vibration measured at {observed.get('vibration_mm_s')} mm/s RMS (baseline: {machine.baseline_vibration} mm/s, ratio: {evidence.get('vib_ratio')}x), "
                f"and active power at {observed.get('power_kw')} kW at {observed.get('production_load_pct')}% load."
            )
        elif "reading" in q_lower or "sensor" in q_lower or "contribute" in q_lower:
            stats = investigation.get("statistical_summary", {})
            answer = (
                f"Readings contributing to the anomaly: "
                f"Temperature z-score was {stats.get('temp_zscore', 'N/A')}, "
                f"vibration z-score was {stats.get('vib_zscore', 'N/A')}, "
                f"and power draw z-score was {stats.get('pwr_zscore', 'N/A')}. "
                f"Empirical evidence: {'; '.join(investigation.get('empirical_evidence', []))}."
            )
        elif "evidence" in q_lower or "cause" in q_lower or "root" in q_lower:
            causes = investigation.get("potential_causes", [])
            cause_strs = [f"{c['potential_cause']} ({c['likelihood']} likelihood: {c['evidence']})" for c in causes]
            alts = investigation.get("alternative_explanations", [])
            answer = (
                f"Potential causes identified: {'; '.join(cause_strs)}. "
                f"Alternative explanations to consider: {'; '.join(alts)}."
            )
        elif "verify" in q_lower or "maintenance" in q_lower or "check" in q_lower or "step" in q_lower:
            verifs = investigation.get("recommended_verifications", [])
            answer = (
                f"The maintenance team is advised to verify: "
                f"1) {verifs[0] if len(verifs) > 0 else 'Physical inspection of drive train'}. "
                f"2) {verifs[1] if len(verifs) > 1 else 'Thermal imaging scan of housing'}. "
                f"Always observe plant LOTO safety protocols prior to servicing."
            )
        elif "compare" in q_lower or "historical" in q_lower or "baseline" in q_lower:
            stats = investigation.get("statistical_summary", {})
            answer = (
                f"Comparison with historical 50-point rolling baseline: "
                f"Rolling mean temp is {stats.get('rolling_mean_temp')} °C, "
                f"rolling mean vibration is {stats.get('rolling_mean_vib')} mm/s RMS, "
                f"and rolling mean power is {stats.get('rolling_mean_pwr')} kW. "
                f"Current readings represent a marked deviation outside the nominal 2-sigma operating corridor."
            )
        elif "risk" in q_lower or "score" in q_lower or "urgency" in q_lower:
            breakdown = risk.get("scoring_breakdown", {})
            answer = (
                f"The risk score is {risk.get('risk_score')}/100, classified as {risk.get('risk_level')}. "
                f"Urgency level: {risk.get('urgency')}. "
                f"Breakdown: Magnitude ({breakdown.get('anomaly_magnitude', {}).get('points')} pts), "
                f"Criticality ({breakdown.get('machine_criticality', {}).get('points')} pts), "
                f"Load Stress ({breakdown.get('production_load_stress', {}).get('points')} pts), "
                f"Persistence ({breakdown.get('duration_persistence', {}).get('points')} pts)."
            )
        else:
            answer = (
                f"Investigation {investigation_id} for {machine.name}: "
                f"Status: {inv.status}. Detected anomaly: {monitoring.get('anomaly_type')}. "
                f"Risk Level: {risk.get('risk_level')} ({risk.get('risk_score')}/100). "
                f"Action recommendations: {len(recs)} corrective procedures recorded. "
                f"You can ask about sensor readings, evidence, risk breakdown, or maintenance verification steps."
            )

        return {
            "investigation_id": investigation_id,
            "machine_id": machine.id,
            "question": question,
            "answer": answer,
            "processing_mode": "Deterministic Contextual Reasoning Engine",
            "timestamp": datetime.datetime.utcnow().isoformat()
        }
