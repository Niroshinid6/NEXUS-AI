import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from sklearn.ensemble import IsolationForest
from .preprocessing import IndustrialDataPreprocessor, FEATURE_COLUMNS

class IsolationForestDetector:
    def __init__(self, contamination: float = 0.08, n_estimators: int = 150, random_state: int = 42):
        self.contamination = contamination
        self.n_estimators = n_estimators
        self.random_state = random_state
        self.preprocessor = IndustrialDataPreprocessor()
        self.model = IsolationForest(
            contamination=contamination,
            n_estimators=n_estimators,
            random_state=random_state,
            n_jobs=1
        )
        self.is_trained = False
        self.feature_names = []
        self.training_summary = {}

    def fit(self, df: pd.DataFrame):
        X_scaled, features = self.preprocessor.fit_transform(df)
        self.feature_names = features
        self.model.fit(X_scaled)
        self.is_trained = True
        self.training_summary = {
            "records_count": len(df),
            "features_used": self.feature_names,
            "contamination": self.contamination,
            "n_estimators": self.n_estimators,
            "random_state": self.random_state
        }
        return self

    def score_samples(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        """
        Returns (predictions_binary, calibrated_anomaly_scores).
        binary: 1 for anomaly, 0 for normal
        calibrated_anomaly_score: float in [0.0, 1.0] where 1.0 is most anomalous.
        """
        if not self.is_trained:
            raise ValueError("Model must be trained before predicting.")

        X_scaled = self.preprocessor.transform(df)
        
        # In sklearn, decision_function returns negative values for anomalies, positive for normal
        raw_scores = self.model.decision_function(X_scaled)
        preds = self.model.predict(X_scaled) # -1 is anomaly, 1 is normal
        binary_anomalies = (preds == -1).astype(int)

        # Calibrated anomaly score transformation:
        # Min-max / Sigmoid-based mapping of decision function to [0.0, 1.0]
        # raw_scores typically range from -0.35 to +0.25.
        # Lower decision_function means HIGHER anomaly likelihood.
        calibrated_scores = 1.0 / (1.0 + np.exp(raw_scores * 8.0))
        calibrated_scores = np.clip(calibrated_scores, 0.0, 1.0)

        return binary_anomalies, calibrated_scores, raw_scores

    def classify_anomaly_pattern(self, reading: Dict[str, Any], baseline: Dict[str, float]) -> Tuple[str, str, Dict[str, Any]]:
        """
        Determines anomaly pattern, severity and supporting evidence.
        """
        temp = float(reading.get("temperature", 0))
        vib = float(reading.get("vibration", 0))
        pwr = float(reading.get("power_kw", 0))
        rpm = float(reading.get("rpm", 0))
        cur = float(reading.get("current_a", 0))
        state = reading.get("machine_state", "RUNNING")

        base_t = baseline.get("baseline_temp", 65.0)
        base_v = baseline.get("baseline_vibration", 1.8)
        base_p = baseline.get("baseline_power", 20.0)
        base_rpm = baseline.get("baseline_rpm", 1750.0)

        t_ratio = temp / max(1.0, base_t)
        v_ratio = vib / max(0.1, base_v)
        p_ratio = pwr / max(0.1, base_p)
        rpm_diff = abs(rpm - base_rpm)

        evidence = {
            "temp_delta": round(temp - base_t, 1),
            "temp_ratio": round(t_ratio, 2),
            "vib_delta": round(vib - base_v, 2),
            "vib_ratio": round(v_ratio, 2),
            "power_delta": round(pwr - base_p, 1),
            "power_ratio": round(p_ratio, 2),
            "rpm_difference": round(rpm_diff, 0),
            "machine_state": state
        }

        # Multi-factor diagnostics
        if t_ratio > 1.35 and v_ratio > 2.0:
            pattern = "Combined temperature and vibration anomaly"
            severity = "Critical"
        elif v_ratio > 2.4 or vib > 5.5:
            pattern = "Abnormal vibration"
            severity = "Critical" if vib > 6.5 else "High"
        elif t_ratio > 1.35 or temp > base_t + 25:
            pattern = "Excessive temperature"
            severity = "High" if temp > base_t + 30 else "Moderate"
        elif p_ratio > 1.8:
            pattern = "Sudden energy spikes"
            severity = "Critical" if p_ratio > 2.2 else "High"
        elif p_ratio > 1.4:
            pattern = "Excessive power consumption"
            severity = "High"
        elif state == "IDLE" and p_ratio > 0.6:
            pattern = "Abnormal idle consumption"
            severity = "Moderate"
        elif rpm_diff > 350:
            pattern = "Unexpected RPM variation"
            severity = "Moderate"
        else:
            pattern = "Multivariate operational anomaly"
            severity = "Low" if (t_ratio < 1.15 and v_ratio < 1.4) else "Moderate"

        return pattern, severity, evidence


class StatisticalThresholdDetector:
    """
    Statistical baseline detector (mean + k * std thresholding) for comparison benchmarks.
    """
    def __init__(self, k_sigma: float = 2.5):
        self.k_sigma = k_sigma
        self.stats = {}

    def fit(self, df: pd.DataFrame):
        for col in ["temperature", "vibration", "power_kw", "rpm"]:
            if col in df.columns:
                mean = df[col].mean()
                std = df[col].std()
                self.stats[col] = {
                    "mean": float(mean),
                    "std": float(std) if std > 0 else 1.0,
                    "upper_bound": float(mean + self.k_sigma * std),
                    "lower_bound": float(max(0, mean - self.k_sigma * std))
                }
        return self

    def predict(self, df: pd.DataFrame) -> np.ndarray:
        anomalies = np.zeros(len(df), dtype=int)
        for col, stat in self.stats.items():
            if col in df.columns:
                col_vals = df[col].values
                is_outlier = (col_vals > stat["upper_bound"]) | (col_vals < stat["lower_bound"])
                anomalies = anomalies | is_outlier.astype(int)
        return anomalies
