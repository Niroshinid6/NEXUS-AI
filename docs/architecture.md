# NEXUS AI — System Architecture & Multi-Agent Specification

**Project:** NEXUS AI | Multi-Agent Industrial Operations Intelligence System  
**Hackathon:** BUILD 2036 – TiE Global Summit  
**Track:** Applied AI & Agentic Intelligence  

---

## 1. High-Level Architectural Overview

NEXUS AI bridges the gap between raw, noisy high-frequency industrial machine telemetry and structured human engineering decisions. It integrates an actual machine-learning anomaly detection pipeline with a 5-stage coordinated agent workflow.

```
+---------------------------------------------------------------------------------+
|                                 NEXUS AI CLIENT                                 |
|          (React 18 + TypeScript + Vite + Tailwind CSS + Lucide + Recharts)      |
+---------------------------------------------------------------------------------+
                                       |
                                REST API (FastAPI)
                                       v
+---------------------------------------------------------------------------------+
|                              FASTAPI BACKEND CORE                               |
|                                                                                 |
|  +--------------------+   +-----------------------+   +----------------------+  |
|  |   Data Ingestion   |   |  ML Anomaly Pipeline  |   | Multi-Agent Workflow |  |
|  |  CSV / Synthesizer |   |   (Isolation Forest)  |   |     Orchestrator     |  |
|  +--------------------+   +-----------------------+   +----------------------+  |
|                                       |                                         |
|  +------------------------------------+--------------------------------------+  |
|  |                SQLAlchemy ORM (SQLite / PostgreSQL)                       |  |
|  +---------------------------------------------------------------------------+  |
+---------------------------------------------------------------------------------+
```

---

## 2. Multi-Agent Sequential Intelligence Pipeline

The agent system operates through a sequential data contract. Each agent receives strictly validated structured payloads and emits structured evidence:

```
[ Raw Telemetry Reading ]
           |
           v
+-------------------------------+
|    AGENT 1: MONITORING AGENT  |  -> Executes Isolation Forest & physics delta diagnostics
+-------------------------------+  -> Emits: Anomaly score, raw score, severity, pattern
           |
           v (Structured Anomaly Event)
+-------------------------------+
|  AGENT 2: INVESTIGATION AGENT |  -> Compares against 50-point rolling statistical baseline
+-------------------------------+  -> Emits: Potential causes, z-scores, alternative hypotheses
           |
           v (Investigation Findings)
+-------------------------------+
|  AGENT 3: RISK ASSESSMENT AGENT| -> Transparent 6-factor composite scoring formula (0-100)
+-------------------------------+  -> Emits: Risk score, category, urgency, point breakdown
           |
           v (Risk Profile)
+-------------------------------+
|  AGENT 4: PLANNING AGENT      |  -> Generates prioritized, evidence-backed action plan
+-------------------------------+  -> Emits: P1-P4 recommendations, roles, LOTO checklists
           |
           v
+-------------------------------+
|      HUMAN OPERATOR / LEAD    |  -> Reviews, authorizes, approves or rejects recommendations
+-------------------------------+
```

### Agent Roles and Responsibilities:

1. **Monitoring Agent (`app.agents.monitoring_agent`)**:
   - Ingests incoming sensor telemetry: Temperature, Vibration, Active Power, Speed (RPM), Current, Production Load.
   - Invokes Scikit-learn multivariate Isolation Forest.
   - Evaluates physics-informed thresholds to classify anomaly patterns.
   - Detects abnormal idle power drain, thermal runaway, bearing vibrations, and electrical transients.

2. **Investigation Agent (`app.agents.investigation_agent`)**:
   - Retrieves historical moving averages and standard deviations.
   - Formulates evidence-based potential causes with designated confidence levels.
   - Outlines alternative explanations (sensor glitch, ambient shifts, work-piece repositioning).
   - Formulates concrete recommended physical verifications.

3. **Risk Assessment Agent (`app.agents.risk_agent`)**:
   - Transparent mathematical scoring (0 to 100):
     $$\text{Risk Score} = \text{Magnitude}(25) + \text{Persistence}(15) + \text{Criticality}(20) + \text{Load}(15) + \text{Recurrence}(15) + \text{Certainty}(10)$$
   - Classifies risk levels: Low (<35), Moderate (35-59), High (60-79), Critical (80-100).
   - Assigns operational urgency timeframes.

4. **Action Planning Agent (`app.agents.planning_agent`)**:
   - Maps risk levels to actionable priority codes (P1 - Immediate to P4 - Routine).
   - Assigns responsible operational roles (Mechanical Maintenance Lead, Vibration Analyst, Electrical Engineer, I&C Technician).
   - Enforces industrial safety boundaries: decision-support only, never attempts autonomous machinery control.
   - Embeds Lockout/Tagout (LOTO) protocols into verification checklists.

5. **Orchestrator (`app.agents.orchestrator`)**:
   - Enforces deterministic execution order and logs timing benchmarks.
   - Persists investigation records, alerts, and recommendations to the relational database.
   - Powers the conversational Q&A panel via grounded contextual reasoning.

---

## 3. Database Schema

The database is abstracted through SQLAlchemy, allowing zero-friction migration from SQLite to PostgreSQL:

- `machines`: Asset registry, baselines, criticality, operational health status.
- `sensor_readings`: High-resolution multivariate time-series records.
- `anomaly_events`: Machine learning anomaly detections with supporting sensor deviations.
- `investigation_records`: Multi-agent diagnostic runs, timing logs, and narrative summaries.
- `agent_execution_logs`: Individual agent execution steps, payloads, and durations.
- `risk_assessments`: Quantitative risk scores and formula factor breakdowns.
- `recommendations`: Action items with human review lifecycle (Pending &rarr; Approved/Rejected &rarr; Completed).
- `alerts`: Operational notifications with acknowledgment and resolution states.
- `dataset_metadata`: Data provenance, record counts, and data quality scores.
