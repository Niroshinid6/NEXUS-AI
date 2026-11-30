import datetime
from typing import Dict, Any, List
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..database.models import Machine, SensorReading

class InvestigationAgent:
    """
    AGENT 2 — INVESTIGATION AGENT
    Responsibilities:
    - Receive structured anomaly event.
    - Retrieve machine historical baseline and recent operating records.
    - Compare current readings against empirical baselines.
    - Investigate thermodynamic, mechanical and electrical correlations.
    - Formulate evidence-backed findings with alternative hypotheses.
    """

    def investigate(self, db: Session, anomaly_event: Dict[str, Any], machine: Machine) -> Dict[str, Any]:
        m_id = machine.id
        
        # Retrieve recent historical readings for statistical baseline (last 50 readings)
        recent_readings = db.query(SensorReading)\
            .filter(SensorReading.machine_id == m_id)\
            .order_by(desc(SensorReading.timestamp))\
            .limit(50)\
            .all()

        observed = anomaly_event.get("observed_readings", {})
        evidence = anomaly_event.get("evidence", {})
        anomaly_type = anomaly_event.get("anomaly_type", "Operational Anomaly")

        cur_temp = float(observed.get("temperature_c", machine.baseline_temp))
        cur_vib = float(observed.get("vibration_mm_s", machine.baseline_vibration))
        cur_pwr = float(observed.get("power_kw", machine.baseline_power))
        cur_rpm = float(observed.get("rpm", machine.baseline_rpm))
        cur_load = float(observed.get("production_load_pct", 75.0))
        cur_state = str(observed.get("machine_state", "RUNNING"))

        # Calculate historical stats if available
        if recent_readings and len(recent_readings) >= 5:
            temps = [r.temperature for r in recent_readings]
            vibs = [r.vibration for r in recent_readings]
            pwrs = [r.power_kw for r in recent_readings]

            mean_temp = float(np.mean(temps))
            std_temp = float(np.std(temps)) or 1.0
            mean_vib = float(np.mean(vibs))
            std_vib = float(np.std(vibs)) or 0.1
            mean_pwr = float(np.mean(pwrs))
            std_pwr = float(np.std(pwrs)) or 0.5

            temp_zscore = round((cur_temp - mean_temp) / std_temp, 2)
            vib_zscore = round((cur_vib - mean_vib) / std_vib, 2)
            pwr_zscore = round((cur_pwr - mean_pwr) / std_pwr, 2)
            history_data_available = True
        else:
            mean_temp = machine.baseline_temp
            mean_vib = machine.baseline_vibration
            mean_pwr = machine.baseline_power
            temp_zscore = round((cur_temp - machine.baseline_temp) / 3.0, 2)
            vib_zscore = round((cur_vib - machine.baseline_vibration) / 0.5, 2)
            pwr_zscore = round((cur_pwr - machine.baseline_power) / 2.0, 2)
            history_data_available = False

        potential_causes = []
        empirical_evidence = []
        alternative_explanations = []
        recommended_verifications = []

        # Analyze physical correlations
        if "vibration" in anomaly_type.lower() or cur_vib > machine.baseline_vibration * 1.8:
            potential_causes.append({
                "potential_cause": "Mechanical unbalance or inner/outer bearing race degradation",
                "likelihood": "High" if cur_vib > machine.baseline_vibration * 2.5 else "Moderate",
                "evidence": f"Vibration measured at {cur_vib} mm/s RMS vs baseline of {machine.baseline_vibration} mm/s (z-score: {vib_zscore})"
            })
            alternative_explanations.append("External mechanical transmission vibration from adjacent equipment or structural base resonance.")
            recommended_verifications.append("Perform spectral vibration FFT analysis to identify characteristic bearing fault frequencies (BPFO/BPFI).")
            recommended_verifications.append("Check torque and tightness of machine foundation bolts.")

        if "temperature" in anomaly_type.lower() or cur_temp > machine.baseline_temp * 1.25:
            potential_causes.append({
                "potential_cause": "Coolant circulation failure, clogged heat exchanger, or excessive friction",
                "likelihood": "High" if cur_temp > machine.baseline_temp * 1.4 else "Moderate",
                "evidence": f"Core temperature measured at {cur_temp} °C vs baseline of {machine.baseline_temp} °C (z-score: {temp_zscore})"
            })
            alternative_explanations.append("Elevated ambient plant temperature or thermal sensor calibration drift.")
            recommended_verifications.append("Inspect coolant pump flow rate, filter pressure differential, and radiator fin clogging.")
            recommended_verifications.append("Verify thermocouple readings using a calibrated handheld thermal imaging camera.")

        if "power" in anomaly_type.lower() or "energy" in anomaly_type.lower() or cur_pwr > machine.baseline_power * 1.35:
            potential_causes.append({
                "potential_cause": "Mechanical binding, tool wear resistance, or phase imbalance in motor windings",
                "likelihood": "High",
                "evidence": f"Active power consumption measured at {cur_pwr} kW vs expected baseline of {machine.baseline_power} kW at {cur_load}% load"
            })
            alternative_explanations.append("Sudden batch material hardness variation or auxiliary heater activation.")
            recommended_verifications.append("Measure individual 3-phase current draw and voltage symmetry with a power quality analyzer.")

        if "rpm" in anomaly_type.lower() or abs(cur_rpm - machine.baseline_rpm) > 300:
            potential_causes.append({
                "potential_cause": "Variable frequency drive (VFD) governor instability or mechanical belt slippage",
                "likelihood": "Moderate",
                "evidence": f"Rotational speed at {cur_rpm} RPM deviates significantly from synchronous baseline {machine.baseline_rpm} RPM"
            })
            alternative_explanations.append("Optical tachometer encoder pulse interruption or optical dirt accumulation.")
            recommended_verifications.append("Inspect drive belt tension and verify tachometer encoder pulse integrity.")

        if not potential_causes:
            potential_causes.append({
                "potential_cause": "Subtle multi-variable operational shift outside nominal envelope",
                "likelihood": "Moderate",
                "evidence": f"Isolation forest multivariate score elevated to {anomaly_event.get('anomaly_score')}."
            })
            alternative_explanations.append("Minor temporary process variation during work-piece repositioning.")
            recommended_verifications.append("Conduct visual inspection of machine work envelope during current production cycle.")

        empirical_evidence.append(f"Temperature deviation: {round(cur_temp - mean_temp, 1)} °C relative to recent average.")
        empirical_evidence.append(f"Vibration deviation: {round(cur_vib - mean_vib, 2)} mm/s RMS relative to recent average.")
        empirical_evidence.append(f"Power deviation: {round(cur_pwr - mean_pwr, 1)} kW at {cur_load}% production load.")

        findings_summary = (
            f"Investigation of {machine.name} ({machine.id}) indicates an anomalous condition categorized as '{anomaly_type}'. "
            f"Analysis of current metrics against 50-point rolling baseline reveals significant variance in "
            f"{'vibration' if vib_zscore > 2.0 else ''} {'temperature' if temp_zscore > 2.0 else ''} "
            f"{'power draw' if pwr_zscore > 2.0 else ''}. Primary hypothesis points to "
            f"{potential_causes[0]['potential_cause']}. Physical evidence corroborates this, with alternative hypotheses outlined for field verification."
        )

        return {
            "machine_id": machine.id,
            "investigation_timestamp": datetime.datetime.utcnow().isoformat(),
            "history_data_available": history_data_available,
            "statistical_summary": {
                "rolling_mean_temp": round(mean_temp, 1),
                "temp_zscore": temp_zscore,
                "rolling_mean_vib": round(mean_vib, 2),
                "vib_zscore": vib_zscore,
                "rolling_mean_pwr": round(mean_pwr, 1),
                "pwr_zscore": pwr_zscore
            },
            "potential_causes": potential_causes,
            "empirical_evidence": empirical_evidence,
            "alternative_explanations": alternative_explanations,
            "recommended_verifications": recommended_verifications,
            "findings_summary": findings_summary
        }
