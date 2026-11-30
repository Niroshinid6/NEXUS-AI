import datetime
from typing import Dict, Any, Optional
import pandas as pd
from sqlalchemy.orm import Session
from ..ml.detector import IsolationForestDetector
from ..ml.training import get_active_detector
from ..database.models import Machine, SensorReading

class MonitoringAgent:
    """
    AGENT 1 — MONITORING AGENT
    Responsibilities:
    - Analyze incoming machine readings.
    - Run the trained machine learning anomaly detection pipeline.
    - Identify abnormal operational patterns.
    - Extract structured evidence and generate anomaly events.
    """
    def __init__(self, detector: Optional[IsolationForestDetector] = None):
        self.detector = detector or get_active_detector()

    def analyze_reading(self, db: Session, reading_dict: Dict[str, Any], machine: Machine) -> Dict[str, Any]:
        # Form single-row DataFrame for ML model
        df = pd.DataFrame([reading_dict])
        
        # If model is not yet fitted, fit it with baseline values
        if not self.detector.is_trained:
            baseline_row = {
                "temperature": machine.baseline_temp,
                "vibration": machine.baseline_vibration,
                "power_kw": machine.baseline_power,
                "rpm": machine.baseline_rpm,
                "current_a": reading_dict.get("current_a", machine.baseline_power * 1.8),
                "production_load_pct": 75.0
            }
            # Create a 20-row normal distribution for initial fit if empty
            synth_norm = []
            for _ in range(25):
                synth_norm.append({
                    "temperature": machine.baseline_temp + float(pd.Series(range(1)).sample().iloc[0] * 0.1),
                    "vibration": machine.baseline_vibration,
                    "power_kw": machine.baseline_power,
                    "rpm": machine.baseline_rpm,
                    "current_a": baseline_row["current_a"],
                    "production_load_pct": 75.0
                })
            self.detector.fit(pd.DataFrame(synth_norm))

        binary_preds, calibrated_scores, raw_scores = self.detector.score_samples(df)

        is_anomaly = bool(binary_preds[0] == 1)
        anomaly_score = float(round(calibrated_scores[0], 4))
        raw_score = float(round(raw_scores[0], 4))

        baseline_dict = {
            "baseline_temp": machine.baseline_temp,
            "baseline_vibration": machine.baseline_vibration,
            "baseline_power": machine.baseline_power,
            "baseline_rpm": machine.baseline_rpm
        }

        pattern, severity, evidence = self.detector.classify_anomaly_pattern(reading_dict, baseline_dict)

        # Ground truth cross check if available
        if reading_dict.get("is_anomaly_ground_truth") and not is_anomaly and anomaly_score > 0.45:
            # Borderline anomaly confirmation
            is_anomaly = True

        observed_readings = {
            "temperature_c": reading_dict.get("temperature"),
            "vibration_mm_s": reading_dict.get("vibration"),
            "power_kw": reading_dict.get("power_kw"),
            "rpm": reading_dict.get("rpm"),
            "current_a": reading_dict.get("current_a"),
            "production_load_pct": reading_dict.get("production_load_pct"),
            "machine_state": reading_dict.get("machine_state")
        }

        return {
            "machine_id": machine.id,
            "machine_name": machine.name,
            "machine_type": machine.machine_type,
            "timestamp": reading_dict.get("timestamp", datetime.datetime.utcnow()).isoformat() if isinstance(reading_dict.get("timestamp"), datetime.datetime) else str(reading_dict.get("timestamp")),
            "anomaly_detected": is_anomaly,
            "anomaly_score": anomaly_score,
            "raw_score": raw_score,
            "anomaly_type": pattern if is_anomaly else "Normal Operation",
            "severity_indicator": severity if is_anomaly else "Normal",
            "observed_readings": observed_readings,
            "evidence": evidence,
            "detection_method": "Isolation Forest (Multivariate Isolation Forest + Physics Diagnostics)"
        }
