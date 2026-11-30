import datetime
import random
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple

DEFAULT_MACHINES = [
    {
        "id": "MCH-CNC-01",
        "name": "Precision 5-Axis CNC Milling Center",
        "machine_type": "CNC machine",
        "location": "Bay 1 - Machining Workshop",
        "criticality": "Critical",
        "baseline_temp": 62.0,
        "baseline_vibration": 1.4,
        "baseline_power": 18.5,
        "baseline_rpm": 3200.0,
        "baseline_current": 32.0,
    },
    {
        "id": "MCH-MOT-02",
        "name": "Main Spindle Drive Induction Motor 75kW",
        "machine_type": "Industrial motor",
        "location": "Bay 1 - Drive Section",
        "criticality": "High",
        "baseline_temp": 68.0,
        "baseline_vibration": 2.1,
        "baseline_power": 45.0,
        "baseline_rpm": 1780.0,
        "baseline_current": 78.0,
    },
    {
        "id": "MCH-CMP-03",
        "name": "Rotary Screw Air Compressor 10-Bar",
        "machine_type": "Compressor",
        "location": "Utility Room A",
        "criticality": "High",
        "baseline_temp": 78.0,
        "baseline_vibration": 2.5,
        "baseline_power": 37.0,
        "baseline_rpm": 2950.0,
        "baseline_current": 64.0,
    },
    {
        "id": "MCH-PMP-04",
        "name": "Centrifugal Cooling Water Supply Pump",
        "machine_type": "Pump",
        "location": "Cooling Tower Basement",
        "criticality": "Critical",
        "baseline_temp": 52.0,
        "baseline_vibration": 1.2,
        "baseline_power": 11.5,
        "baseline_rpm": 1450.0,
        "baseline_current": 22.0,
    },
    {
        "id": "MCH-CNV-05",
        "name": "Heavy Material Infeed Roller Conveyor",
        "machine_type": "Conveyor",
        "location": "Bay 2 - Assembly Line",
        "criticality": "Medium",
        "baseline_temp": 45.0,
        "baseline_vibration": 1.9,
        "baseline_power": 7.5,
        "baseline_rpm": 450.0,
        "baseline_current": 14.0,
    },
    {
        "id": "MCH-FAN-06",
        "name": "Variable Speed Exhaust Ventilation Fan",
        "machine_type": "Industrial fan",
        "location": "Rooftop Ventilation Bay",
        "criticality": "Standard",
        "baseline_temp": 48.0,
        "baseline_vibration": 2.8,
        "baseline_power": 15.0,
        "baseline_rpm": 1180.0,
        "baseline_current": 26.0,
    },
    {
        "id": "MCH-GEN-07",
        "name": "Auxiliary Standby Diesel Power Generator",
        "machine_type": "Generator",
        "location": "Power Substation 2",
        "criticality": "Critical",
        "baseline_temp": 72.0,
        "baseline_vibration": 3.2,
        "baseline_power": 85.0,
        "baseline_rpm": 1500.0,
        "baseline_current": 145.0,
    },
    {
        "id": "MCH-MIL-08",
        "name": "Vertical Hydraulic Milling & Shaping Unit",
        "machine_type": "Milling machine",
        "location": "Bay 2 - Heavy Tooling",
        "criticality": "High",
        "baseline_temp": 64.0,
        "baseline_vibration": 2.2,
        "baseline_power": 22.0,
        "baseline_rpm": 2100.0,
        "baseline_current": 38.0,
    }
]

ANOMALY_PATTERNS = [
    "Excessive temperature",
    "Abnormal vibration",
    "Excessive power consumption",
    "Combined temperature and vibration anomaly",
    "Unexpected RPM variation",
    "Sudden energy spikes",
    "Abnormal idle consumption"
]

def generate_industrial_dataset(
    num_machines: int = 8,
    records_per_machine: int = 150,
    anomaly_rate: float = 0.08,
    seed: int = 42,
    start_time: datetime.datetime = None
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Generates realistic industrial operational time series data.
    Returns (machines_list, readings_list).
    """
    random.seed(seed)
    np.random.seed(seed)

    if start_time is None:
        start_time = datetime.datetime.utcnow() - datetime.timedelta(hours=records_per_machine * 0.25)

    selected_machines = DEFAULT_MACHINES[:min(num_machines, len(DEFAULT_MACHINES))]
    readings = []

    for m in selected_machines:
        m_id = m["id"]
        base_t = m["baseline_temp"]
        base_v = m["baseline_vibration"]
        base_p = m["baseline_power"]
        base_rpm = m["baseline_rpm"]
        base_cur = m["baseline_current"]

        # Cumulative operating hours starting point
        hours = round(random.uniform(900.0, 3500.0), 1)

        # Decide anomaly time steps for this machine
        num_anomalies = int(records_per_machine * anomaly_rate)
        # Cluster anomalies in sequences or separate events
        anomaly_indices = set(random.sample(range(10, records_per_machine - 5), num_anomalies))

        for step in range(records_per_machine):
            ts = start_time + datetime.timedelta(minutes=step * 15)
            hours += 0.25

            # Diurnal/shift cycle factor (day vs night shift load)
            hour_of_day = ts.hour + ts.minute / 60.0
            shift_factor = 0.85 + 0.25 * np.sin((hour_of_day - 6) * np.pi / 12)

            # Machine operational state
            is_idle = (random.random() < 0.06 and step not in anomaly_indices)
            state = "IDLE" if is_idle else "RUNNING"

            if state == "IDLE":
                load_pct = round(float(np.random.normal(12.0, 2.5)), 1)
                temp = round(float(base_t * 0.72 + np.random.normal(0, 0.4)), 1)
                vib = round(float(base_v * 0.35 + np.random.normal(0, 0.05)), 2)
                pwr = round(float(base_p * 0.18 + np.random.normal(0, 0.3)), 1)
                rpm = round(float(base_rpm * 0.15 + np.random.normal(0, 10)), 0)
                cur = round(float(base_cur * 0.18 + np.random.normal(0, 0.5)), 1)
            else:
                load_pct = round(float(np.clip(shift_factor * 80.0 + np.random.normal(0, 6.0), 40.0, 100.0)), 1)
                load_ratio = load_pct / 100.0
                
                # Physics correlations
                temp = round(float(base_t * (0.85 + 0.25 * load_ratio) + np.random.normal(0, 0.6)), 1)
                vib = round(float(base_v * (0.88 + 0.22 * load_ratio) + np.random.normal(0, 0.12)), 2)
                pwr = round(float(base_p * (0.65 + 0.45 * load_ratio) + np.random.normal(0, 0.7)), 1)
                rpm = round(float(base_rpm * (0.98 + 0.04 * load_ratio) + np.random.normal(0, 15)), 0)
                cur = round(float(base_cur * (0.65 + 0.45 * load_ratio) + np.random.normal(0, 1.0)), 1)

            is_anomaly = (step in anomaly_indices)
            anomaly_type = None
            severity = None

            if is_anomaly:
                chosen_type = random.choice(ANOMALY_PATTERNS)
                anomaly_type = chosen_type

                if chosen_type == "Excessive temperature":
                    # Cooling degradation or thermal runaway
                    temp += round(float(random.uniform(22.0, 38.0)), 1)
                    pwr += round(float(random.uniform(3.0, 8.0)), 1)
                    severity = "High" if temp > base_t * 1.35 else "Moderate"

                elif chosen_type == "Abnormal vibration":
                    # Bearing looseness, unbalance or misalignment
                    vib += round(float(random.uniform(3.5, 7.8)), 2)
                    severity = "Critical" if vib > 6.0 else "High"

                elif chosen_type == "Excessive power consumption":
                    # Mechanical binding or severe overload
                    pwr += round(float(base_p * random.uniform(0.55, 0.95)), 1)
                    cur += round(float(base_cur * random.uniform(0.55, 0.90)), 1)
                    temp += round(float(random.uniform(8.0, 16.0)), 1)
                    severity = "High"

                elif chosen_type == "Combined temperature and vibration anomaly":
                    # Severe friction, impending bearing seizure
                    temp += round(float(random.uniform(25.0, 42.0)), 1)
                    vib += round(float(random.uniform(4.0, 8.5)), 2)
                    pwr += round(float(base_p * 0.45), 1)
                    severity = "Critical"

                elif chosen_type == "Unexpected RPM variation":
                    # Inverter drive slipping, belt slip, or governor hunting
                    rpm += round(float(random.choice([-1, 1]) * random.uniform(300, 750)), 0)
                    vib += round(float(random.uniform(1.8, 3.2)), 2)
                    severity = "Moderate"

                elif chosen_type == "Sudden energy spikes":
                    # Electrical transient, phase surge
                    pwr += round(float(base_p * random.uniform(1.1, 1.8)), 1)
                    cur += round(float(base_cur * random.uniform(1.1, 1.8)), 1)
                    severity = "Critical" if pwr > base_p * 2.2 else "High"

                elif chosen_type == "Abnormal idle consumption":
                    # Machine left running without load but consuming full power
                    state = "IDLE"
                    load_pct = 12.0
                    pwr = round(float(base_p * 0.92), 1) # consuming 92% power while idling!
                    cur = round(float(base_cur * 0.90), 1)
                    temp += 12.0
                    severity = "Moderate"

            readings.append({
                "machine_id": m_id,
                "timestamp": ts,
                "temperature": max(10.0, temp),
                "vibration": max(0.1, vib),
                "power_kw": max(0.5, pwr),
                "rpm": max(0.0, rpm),
                "current_a": max(0.2, cur),
                "production_load_pct": max(0.0, min(100.0, load_pct)),
                "operating_hours": round(hours, 2),
                "machine_state": state,
                "is_anomaly_ground_truth": is_anomaly,
                "ground_truth_anomaly_type": anomaly_type,
                "ground_truth_severity": severity,
                "dataset_source": "DEMO"
            })

    return selected_machines, readings
