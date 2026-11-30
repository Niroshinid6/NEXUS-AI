import io
import datetime
import pandas as pd
import numpy as np
from typing import Dict, Any, Tuple, List

REQUIRED_BASE_COLUMNS = ["timestamp", "machine_id", "temperature", "vibration", "power_kw", "rpm"]

COLUMN_MAPPING_SYNONYMS = {
    "timestamp": ["timestamp", "time", "date", "datetime", "ts"],
    "machine_id": ["machine_id", "machine", "device_id", "asset_id", "mch_id"],
    "temperature": ["temperature", "temp", "temp_c", "temperature_c"],
    "vibration": ["vibration", "vib", "vibration_rms", "vib_mm_s"],
    "power_kw": ["power_kw", "power", "kw", "power_consumption", "active_power"],
    "rpm": ["rpm", "speed", "rotations_per_minute", "velocity_rpm"],
    "current_a": ["current_a", "current", "amps", "amperage"],
    "production_load_pct": ["production_load_pct", "load_pct", "load", "production_load"]
}

def validate_and_parse_csv(file_bytes: bytes, filename: str) -> Tuple[bool, str, Dict[str, Any], List[Dict[str, Any]]]:
    """
    Validates uploaded CSV file, matches columns, checks missing values,
    and returns (is_valid, message, quality_report, parsed_records).
    """
    if not (filename.endswith(".csv") or filename.endswith(".CSV")):
        return False, "Invalid file format. Only CSV files (.csv) are accepted.", {}, []

    if len(file_bytes) > 25 * 1024 * 1024:
        return False, "File exceeds maximum size limit (25 MB).", {}, []

    try:
        df = pd.read_csv(io.BytesIO(file_bytes))
    except Exception as e:
        return False, f"Failed to parse CSV file: {str(e)}", {}, []

    if df.empty or len(df) < 5:
        return False, "Dataset is too small or empty. At least 5 records required.", {}, []

    # Column normalisation
    col_map = {}
    lower_cols = {str(c).strip().lower(): c for c in df.columns}

    for canonical, synonyms in COLUMN_MAPPING_SYNONYMS.items():
        for syn in synonyms:
            if syn in lower_cols:
                col_map[lower_cols[syn]] = canonical
                break

    df = df.rename(columns=col_map)

    # Check required columns
    missing_required = [col for col in REQUIRED_BASE_COLUMNS if col not in df.columns]
    if missing_required:
        return False, f"Missing required columns: {', '.join(missing_required)}. Found columns: {list(df.columns)}", {}, []

    # Timestamp conversion
    try:
        df["timestamp"] = pd.to_datetime(df["timestamp"])
    except Exception as e:
        return False, f"Could not parse timestamp column into valid dates: {str(e)}", {}, []

    total_rows = len(df)
    missing_counts = df[REQUIRED_BASE_COLUMNS].isnull().sum().to_dict()
    total_missing = sum(missing_counts.values())

    # Numeric conversion & cleaning
    numeric_cols = ["temperature", "vibration", "power_kw", "rpm"]
    if "current_a" in df.columns:
        numeric_cols.append("current_a")
    if "production_load_pct" in df.columns:
        numeric_cols.append("production_load_pct")

    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors='coerce')
        # Fill missing numeric with column median
        col_median = df[col].median()
        if pd.isna(col_median):
            col_median = 0.0
        df[col] = df[col].fillna(col_median)

    # Defaults for optional columns
    if "current_a" not in df.columns:
        df["current_a"] = df["power_kw"] * 1.8
    if "production_load_pct" not in df.columns:
        df["production_load_pct"] = 75.0
    if "operating_hours" not in df.columns:
        df["operating_hours"] = 1500.0
    if "machine_state" not in df.columns:
        df["machine_state"] = "RUNNING"
    if "is_anomaly_ground_truth" not in df.columns:
        df["is_anomaly_ground_truth"] = False
    if "ground_truth_anomaly_type" not in df.columns:
        df["ground_truth_anomaly_type"] = None
    if "ground_truth_severity" not in df.columns:
        df["ground_truth_severity"] = None

    # Check duplicates
    duplicate_count = int(df.duplicated(subset=["machine_id", "timestamp"]).sum())
    if duplicate_count > 0:
        df = df.drop_duplicates(subset=["machine_id", "timestamp"], keep="last")

    # Quality score calculation (0 to 100)
    missing_penalty = min(30.0, (total_missing / (total_rows * len(REQUIRED_BASE_COLUMNS))) * 100)
    dup_penalty = min(20.0, (duplicate_count / max(1, total_rows)) * 100)
    quality_score = round(max(0.0, 100.0 - missing_penalty - dup_penalty), 1)

    unique_machines = df["machine_id"].astype(str).unique().tolist()
    start_dt = df["timestamp"].min().to_pydatetime()
    end_dt = df["timestamp"].max().to_pydatetime()

    quality_report = {
        "filename": filename,
        "total_records": len(df),
        "initial_rows": total_rows,
        "machine_count": len(unique_machines),
        "machines": unique_machines,
        "date_range": {
            "start": start_dt.isoformat(),
            "end": end_dt.isoformat()
        },
        "missing_values": {k: int(v) for k, v in missing_counts.items()},
        "duplicates_removed": duplicate_count,
        "data_quality_score": quality_score,
        "features": list(df.columns)
    }

    records = df.to_dict(orient="records")
    return True, "Dataset successfully validated and parsed.", quality_report, records
