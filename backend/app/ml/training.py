import os
import pickle
import pandas as pd
from typing import Optional
from .detector import IsolationForestDetector

MODEL_PATH = os.path.join(os.path.dirname(__file__), "trained_model.pkl")

# Global in-memory singleton for fast inference
_ACTIVE_DETECTOR: Optional[IsolationForestDetector] = None

def get_active_detector() -> IsolationForestDetector:
    global _ACTIVE_DETECTOR
    if _ACTIVE_DETECTOR is None:
        if os.path.exists(MODEL_PATH):
            try:
                with open(MODEL_PATH, "rb") as f:
                    _ACTIVE_DETECTOR = pickle.load(f)
            except Exception:
                _ACTIVE_DETECTOR = IsolationForestDetector()
        else:
            _ACTIVE_DETECTOR = IsolationForestDetector()
    return _ACTIVE_DETECTOR

def train_and_persist_detector(
    df: pd.DataFrame,
    contamination: float = 0.08,
    n_estimators: int = 150,
    random_state: int = 42
) -> IsolationForestDetector:
    global _ACTIVE_DETECTOR
    detector = IsolationForestDetector(
        contamination=contamination,
        n_estimators=n_estimators,
        random_state=random_state
    )
    detector.fit(df)
    _ACTIVE_DETECTOR = detector

    try:
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(detector, f)
    except Exception as e:
        print(f"Warning: Could not save model file: {e}")

    return detector
