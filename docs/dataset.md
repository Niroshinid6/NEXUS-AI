# NEXUS AI — Industrial Telemetry Dataset Specification

## 1. Overview

Industrial operations monitoring requires realistic multivariate time-series data reflecting thermodynamic, mechanical, and electrical interactions rather than isolated random noise.

NEXUS AI features a seeded, physics-informed generator simulating 8 industrial assets:
1. **Precision 5-Axis CNC Milling Center** (`MCH-CNC-01`): Critical asset operating at high RPM and fine vibrational tolerances.
2. **Main Spindle Drive Induction Motor 75kW** (`MCH-MOT-02`): High-power electrical motor prone to stator thermal rise and bearing wear.
3. **Rotary Screw Air Compressor 10-Bar** (`MCH-CMP-03`): Continuous-duty pneumatic utility running at elevated baseline temperatures.
4. **Centrifugal Cooling Water Supply Pump** (`MCH-PMP-04`): Fluid distribution asset sensitive to cavitation, impeller imbalance, and seal leakage.
5. **Heavy Material Infeed Roller Conveyor** (`MCH-CNV-05`): Medium-criticality mechanical transport with variable loading friction.
6. **Variable Speed Exhaust Ventilation Fan** (`MCH-FAN-06`): Aerodynamic utility subject to blade unbalance and aerodynamic vibration.
7. **Auxiliary Standby Diesel Power Generator** (`MCH-GEN-07`): High-capacity power generation unit characterized by significant electrical transients.
8. **Vertical Hydraulic Milling & Shaping Unit** (`MCH-MIL-08`): Heavy-tooling asset exhibiting cyclic mechanical stress.

---

## 2. Temporal & Physical Simulation Dynamics

1. **Diurnal Shift Variations**:
   $$\text{Shift Factor} = 0.85 + 0.25 \cdot \sin\left(\frac{(\text{Hour} - 6) \cdot \pi}{12}\right)$$
   Reflects daylight shift operational demand vs night shift reduced operating cycles.

2. **Thermodynamic Correlation**:
   Temperature follows load ratio with Gaussian thermal dissipation noise:
   $$T = T_{\text{base}} \cdot (0.85 + 0.25 \cdot \text{Load Ratio}) + \mathcal{N}(0, 0.6)$$

3. **Mechanical Vibration Correlation**:
   Vibration RMS scales with load and speed harmonics:
   $$V = V_{\text{base}} \cdot (0.88 + 0.22 \cdot \text{Load Ratio}) + \mathcal{N}(0, 0.12)$$

4. **Electrical Power & Current Coupling**:
   Active power ($P$) and current ($I$) track production load:
   $$P = P_{\text{base}} \cdot (0.65 + 0.45 \cdot \text{Load Ratio}) + \mathcal{N}(0, 0.7)$$

---

## 3. Simulated Anomaly Failure Modes

- **Excessive Temperature**: Cooling loop blockage, degraded coolant flow, or unlubricated friction (+22°C to +38°C thermal excursion).
- **Abnormal Vibration**: Mechanical unbalance, loose foundation footings, or bearing raceway spalling (+3.5 to +7.8 mm/s RMS).
- **Excessive Power Consumption**: Tool bind, drive overload, or phase unbalance (+55% to +95% above expected load power).
- **Combined Thermal & Mechanical Breakdown**: Imminent bearing seizure exhibiting concurrent temperature spikes and severe vibration.
- **Unexpected RPM Variation**: Inverter slippage, drive belt stretch, or tachometer glitch (&plusmn;300 to 750 RPM deviation).
- **Sudden Energy Spikes**: Inrush electrical transients or phase surges (+110% to +180% baseline power).
- **Abnormal Idle Consumption**: Machine left energised in idle state without production load consuming full nominal power (energy waste mode).

---

## 4. CSV Ingestion Schema

The upload parser flexibly accepts CSV files containing:
- `timestamp`: ISO-8601 or standard datetime (`YYYY-MM-DD HH:MM:SS`)
- `machine_id`: String identifier
- `temperature`: Degrees Celsius (°C)
- `vibration`: Vibration RMS (mm/s)
- `power_kw`: Active power draw (kW)
- `rpm`: Rotational velocity
- Optional: `current_a`, `production_load_pct`, `operating_hours`, `machine_state`
