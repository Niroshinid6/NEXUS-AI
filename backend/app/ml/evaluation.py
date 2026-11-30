import datetime
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score, confusion_matrix
from .detector import IsolationForestDetector, StatisticalThresholdDetector

def evaluate_models_on_dataset(
    df: pd.DataFrame,
    contamination: float = 0.08,
    n_estimators: int = 150,
    test_ratio: float = 0.25,
    time_aware: bool = True
) -> Dict[str, Any]:
    """
    Evaluates Isolation Forest and Statistical Threshold Baseline on ground-truth labeled data.
    Uses time-aware split to prevent temporal leakage.
    """
    if "is_anomaly_ground_truth" not in df.columns:
        raise ValueError("Ground-truth anomaly column 'is_anomaly_ground_truth' required for evaluation.")

    # Sort by timestamp if available for time-aware split
    if "timestamp" in df.columns:
        df = df.sort_values(by="timestamp").reset_index(drop=True)

    total_records = len(df)
    if time_aware:
        split_idx = int(total_records * (1.0 - test_ratio))
        train_df = df.iloc[:split_idx].copy()
        test_df = df.iloc[split_idx:].copy()
    else:
        # Shuffled split with fixed seed
        shuffled = df.sample(frac=1.0, random_state=42).reset_index(drop=True)
        split_idx = int(total_records * (1.0 - test_ratio))
        train_df = shuffled.iloc[:split_idx].copy()
        test_df = shuffled.iloc[split_idx:].copy()

    y_test = test_df["is_anomaly_ground_truth"].astype(int).values

    # Train and evaluate Isolation Forest
    iso_detector = IsolationForestDetector(contamination=contamination, n_estimators=n_estimators, random_state=42)
    iso_detector.fit(train_df)
    iso_preds, iso_scores, _ = iso_detector.score_samples(test_df)

    iso_precision = float(precision_score(y_test, iso_preds, zero_division=0))
    iso_recall = float(recall_score(y_test, iso_preds, zero_division=0))
    iso_f1 = float(f1_score(y_test, iso_preds, zero_division=0))
    iso_acc = float(accuracy_score(y_test, iso_preds))
    cm_iso = confusion_matrix(y_test, iso_preds, labels=[0, 1])

    tn_iso, fp_iso, fn_iso, tp_iso = int(cm_iso[0][0]), int(cm_iso[0][1]), int(cm_iso[1][0]), int(cm_iso[1][1])

    # Train and evaluate Statistical Threshold Baseline
    stat_detector = StatisticalThresholdDetector(k_sigma=2.5)
    stat_detector.fit(train_df)
    stat_preds = stat_detector.predict(test_df)

    stat_precision = float(precision_score(y_test, stat_preds, zero_division=0))
    stat_recall = float(recall_score(y_test, stat_preds, zero_division=0))
    stat_f1 = float(f1_score(y_test, stat_preds, zero_division=0))
    stat_acc = float(accuracy_score(y_test, stat_preds))
    cm_stat = confusion_matrix(y_test, stat_preds, labels=[0, 1])

    tn_stat, fp_stat, fn_stat, tp_stat = int(cm_stat[0][0]), int(cm_stat[0][1]), int(cm_stat[1][0]), int(cm_stat[1][1])

    return {
        "evaluation_timestamp": datetime.datetime.utcnow().isoformat(),
        "dataset_size": total_records,
        "train_size": len(train_df),
        "test_size": len(test_df),
        "split_method": "Time-aware split (temporal ordering preserved)" if time_aware else "Random train/test split",
        "ground_truth_anomalies_in_test": int(y_test.sum()),
        "ground_truth_normal_in_test": int((1 - y_test).sum()),
        "isolation_forest": {
            "model_name": "Isolation Forest (Multivariate)",
            "config": {
                "contamination": contamination,
                "n_estimators": n_estimators,
                "random_state": 42
            },
            "precision": round(iso_precision, 4),
            "recall": round(iso_recall, 4),
            "f1_score": round(iso_f1, 4),
            "accuracy": round(iso_acc, 4),
            "confusion_matrix": {
                "true_positive": tp_iso,
                "false_positive": fp_iso,
                "true_negative": tn_iso,
                "false_negative": fn_iso
            }
        },
        "statistical_baseline": {
            "model_name": "Statistical Threshold (3-Sigma)",
            "config": {
                "k_sigma": 2.5
            },
            "precision": round(stat_precision, 4),
            "recall": round(stat_recall, 4),
            "f1_score": round(stat_f1, 4),
            "accuracy": round(stat_acc, 4),
            "confusion_matrix": {
                "true_positive": tp_stat,
                "false_positive": fp_stat,
                "true_negative": tn_stat,
                "false_negative": fn_stat
            }
        },
        "evaluation_notes": (
            "Evaluation performed against synthetic operational dataset with injected ground-truth anomalies. "
            "In real production plants, precision-recall trade-offs should be calibrated against specific downtime "
            "costs and maintenance team availability."
        )
    }
