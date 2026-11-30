import datetime
import uuid
from typing import Dict, Any, List
from ..database.models import Machine

class ActionPlanningAgent:
    """
    AGENT 4 — ACTION PLANNING AGENT
    Responsibilities:
    - Receive findings from Investigation Agent and severity from Risk Assessment Agent.
    - Generate prioritized, evidence-backed corrective action recommendations.
    - Explicitly adhere to industrial safety boundaries: decision-support only,
      never recommending dangerous autonomous control or unverified parameter alteration.
    - Provide concrete verification steps and assign responsible operational roles.
    """

    def plan_actions(
        self,
        investigation_output: Dict[str, Any],
        risk_output: Dict[str, Any],
        machine: Machine
    ) -> List[Dict[str, Any]]:
        risk_level = risk_output.get("risk_level", "Moderate")
        potential_causes = investigation_output.get("potential_causes", [])
        recommended_verifications = investigation_output.get("recommended_verifications", [])
        evidence_list = investigation_output.get("empirical_evidence", [])

        recommendations = []

        # Determine priority based on risk level
        if risk_level == "Critical":
            priority = "P1 - Immediate"
        elif risk_level == "High":
            priority = "P2 - High Priority"
        elif risk_level == "Moderate":
            priority = "P3 - Scheduled"
        else:
            priority = "P4 - Routine"

        # Action 1: Primary Root Cause Investigation & Physical Inspection
        primary_cause_text = potential_causes[0]["potential_cause"] if potential_causes else "Thermal and mechanical deviation"
        evidence_summary = "; ".join(evidence_list[:2]) if evidence_list else "Sensor reading elevation detected."

        if "bearing" in primary_cause_text.lower() or "vibration" in primary_cause_text.lower():
            recommendations.append({
                "id": f"REC-{uuid.uuid4().hex[:8].upper()}",
                "machine_id": machine.id,
                "priority": priority,
                "action_title": "Bearing Condition & Vibration Spectrum Inspection",
                "reason": f"Elevated mechanical vibration suggests potential bearing degradation or dynamic unbalance ({primary_cause_text}).",
                "supporting_evidence": evidence_summary,
                "suggested_role": "Vibration Analyst / Mechanical Maintenance Lead",
                "verification_steps": [
                    "Isolate machine following standard Lockout/Tagout (LOTO) procedure.",
                    "Inspect drive-end and non-drive-end bearings for abnormal noise, overheating, or lubricant discoloration.",
                    "Collect tri-axial acceleration FFT spectra to confirm BPFO, BPFI, and 1X/2X rotational harmonics.",
                    "Inspect coupling alignment and foundation anchor bolt torques."
                ],
                "status": "Pending review",
                "created_at": datetime.datetime.utcnow().isoformat()
            })

        if "coolant" in primary_cause_text.lower() or "temperature" in primary_cause_text.lower() or "friction" in primary_cause_text.lower():
            recommendations.append({
                "id": f"REC-{uuid.uuid4().hex[:8].upper()}",
                "machine_id": machine.id,
                "priority": priority,
                "action_title": "Cooling System & Heat Exchanger Servicing",
                "reason": f"Core temperature exceeds nominal operating envelope ({primary_cause_text}). Risk of thermal degradation.",
                "supporting_evidence": evidence_summary,
                "suggested_role": "HVAC / Plant Utility Technician",
                "verification_steps": [
                    "Verify coolant reservoir fluid level, concentration (refractometer), and delivery pressure.",
                    "Inspect heat exchanger radiator fins for debris accumulation or flow restriction.",
                    "Scan machine housing using calibrated FLIR infrared thermal imager to pinpoint hotspot localization.",
                    "Clean or replace inline coolant filtration cartridges."
                ],
                "status": "Pending review",
                "created_at": datetime.datetime.utcnow().isoformat()
            })

        if "power" in primary_cause_text.lower() or "energy" in primary_cause_text.lower() or "electrical" in primary_cause_text.lower():
            recommendations.append({
                "id": f"REC-{uuid.uuid4().hex[:8].upper()}",
                "machine_id": machine.id,
                "priority": priority,
                "action_title": "Three-Phase Electrical Diagnostics & Motor Drive Audit",
                "reason": f"Abnormal active power demand detected during current production cycle.",
                "supporting_evidence": evidence_summary,
                "suggested_role": "Industrial Electrical Engineer",
                "verification_steps": [
                    "Measure individual phase currents with true-RMS clamp meter to check phase balance (< 5% unbalance).",
                    "Perform insulation resistance test (Megger test) on motor windings.",
                    "Inspect inverter variable frequency drive (VFD) fault history buffer for DC bus overvoltage or overcurrent trip codes."
                ],
                "status": "Pending review",
                "created_at": datetime.datetime.utcnow().isoformat()
            })

        # Fallback / General Safeguard Action
        if not recommendations:
            recommendations.append({
                "id": f"REC-{uuid.uuid4().hex[:8].upper()}",
                "machine_id": machine.id,
                "priority": priority,
                "action_title": "Comprehensive Mechanical & Sensor Calibration Audit",
                "reason": "Multivariate operational anomaly detected without single isolated component failure signature.",
                "supporting_evidence": evidence_summary,
                "suggested_role": "Operations Maintenance Supervisor",
                "verification_steps": [
                    "Conduct visual inspection of mechanical linkages and tooling fixtures.",
                    "Verify thermocouple, accelerometer, and power transducer calibration with secondary reference instruments.",
                    "Monitor subsequent production batch run under standard supervisory observation."
                ],
                "status": "Pending review",
                "created_at": datetime.datetime.utcnow().isoformat()
            })

        # Verification & Sensor Recalibration Recommendation
        recommendations.append({
            "id": f"REC-{uuid.uuid4().hex[:8].upper()}",
            "machine_id": machine.id,
            "priority": "P3 - Scheduled" if priority == "P1 - Immediate" else "P4 - Routine",
            "action_title": "Sensor Signal Integrity & Baseline Recalibration",
            "reason": "Ensure monitoring instrumentation accuracy and rule out instrumentation drift.",
            "supporting_evidence": "Verification baseline check following anomaly investigation.",
            "suggested_role": "Instrumentation & Controls (I&C) Technician",
            "verification_steps": [
                "Inspect sensor cabling and junction boxes for moisture or electromagnetic interference (EMI).",
                "Perform zero-point and span calibration check on vibration transmitter.",
                "Re-evaluate baseline moving average after 24 hours of normal operation."
            ],
            "status": "Pending review",
            "created_at": datetime.datetime.utcnow().isoformat()
        })

        return recommendations
