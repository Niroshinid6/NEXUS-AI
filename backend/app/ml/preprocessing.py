import numpy as np
import pandas as pd
from typing import List, Tuple, Dict, Any
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "temperature",
    "vibration",
    "power_kw",
    "rpm",
    "current_a",
    "production_load_pct"
]

class IndustrialDataPreprocessor:
    def __init__(self):
        self.scaler = StandardScaler()
        self.is_fitted = False

    def create_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Extracts operational features including ratios and differences.
        """
        data = df.copy()

        # Fill any missing values
        for col in FEATURE_COLUMNS:
            if col not in data.columns:
                data[col] = 0.0
            data[col] = pd.to_numeric(data[col], errors='coerce').fillna(data[col].median() if not data[col].dropna().empty else 0.0)

        # Derived physics & electrical features
        # Power to Current ratio (proxy for effective voltage / power factor)
        data["power_per_amp"] = np.where(data["current_a"] > 0, data["power_kw"] / data["current_a"], 0.0)
        
        # Specific energy per RPM (torque proxy)
        data["power_per_rpm"] = np.where(data["rpm"] > 0, (data["power_kw"] * 1000.0) / data["rpm"], 0.0)

        # Thermal to mechanical intensity
        data["temp_vib_product"] = data["temperature"] * data["vibration"]

        return data

    def fit_transform(self, df: pd.DataFrame) -> Tuple[np.ndarray, List[str]]:
        enhanced_df = self.create_features(df)
        all_features = FEATURE_COLUMNS + ["power_per_amp", "power_per_rpm", "temp_vib_product"]
        X = enhanced_df[all_features].values
        X_scaled = self.scaler.fit_transform(X)
        self.is_fitted = True
        return X_scaled, all_features

    def transform(self, df: pd.DataFrame) -> np.ndarray:
        if not self.is_fitted:
            raise ValueError("Preprocessor has not been fitted yet.")
        enhanced_df = self.create_features(df)
        all_features = FEATURE_COLUMNS + ["power_per_amp", "power_per_rpm", "temp_vib_product"]
        X = enhanced_df[all_features].values
        return self.scaler.transform(X)
