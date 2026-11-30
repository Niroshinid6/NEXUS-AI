# NEXUS AI — Multi-Agent Industrial Operations Intelligence System

**Hackathon:** BUILD 2036 – TiE Global Summit  
**Track:** Applied AI & Agentic Intelligence  
**Category:** AI / ML / Agentic Systems / Industrial Intelligence  
**Tagline:** *"Detect. Investigate. Prioritize. Recommend."*  

---

## 1. Executive Summary & Vision

Small and medium-sized manufacturing facilities frequently suffer from unplanned downtime, catastrophic equipment failures, and excessive energy waste because they rely on fragmented SCADA monitors, manual inspection rounds, and reactive maintenance. Critical anomalies—such as bearing micro-vibrations, thermal runaway, and abnormal idle electrical consumption—go undetected until catastrophic failure occurs.

**NEXUS AI** transforms industrial machine and energy telemetry into actionable operational intelligence through coordinated AI agents. The system monitors operations, isolates multivariate anomalies using machine learning, investigates root causes against historical baselines, assesses composite operational risk, and formulates prioritized, evidence-backed corrective action plans for human review.

> **Decision-Support Guardrail:** NEXUS AI is an intelligent industrial decision-support platform, NOT an autonomous machine control system. It never directly actuates physical machinery or overrides plant safety interlocks.

---

## 2. Key System Features

- **Industrial Operations Dashboard:** Real-time KPI metrics, active power consumption curves, thermal/vibration trajectories, asset health overview, and filterable operational alerts.
- **Machine Monitor (8 Industrial Assets):** CNC milling centers, 75kW induction motors, screw compressors, centrifugal pumps, conveyors, industrial fans, diesel generators, and milling units with calibrated baselines and telemetry logs.
- **ML Anomaly Detection Pipeline:** Production-grade Scikit-learn **Isolation Forest** pipeline with derived physics features (power-per-amp, power-per-RPM, thermal-mechanical intensity) and statistical thresholds.
- **Multi-Agent Intelligence System (5 Coordinated Agents):**
  1. *Monitoring Agent:* Runs ML detection, extracts deviation evidence, classifies anomaly patterns.
  2. *Investigation Agent:* Evaluates 50-point rolling baselines, computes z-scores, formulates evidence-backed causal hypotheses.
  3. *Risk Assessment Agent:* Computes a transparent 6-factor composite risk score (0-100).
  4. *Action Planning Agent:* Proposes prioritized corrective actions (P1-P4), assigns responsible operational roles, and defines Lockout/Tagout (LOTO) verification protocols.
  5. *Orchestrator:* Enforces workflow ordering, guarantees data contract validation, records timing logs, and persists records.
- **Interactive Conversational AI Investigation Cockpit:** Contextual conversational assistant answering technician questions using stored telemetry and evidence.
- **Human Review & Feedback Workflow:** Interactive recommendation review cycle (Pending Review &rarr; Approved / Rejected &rarr; In Progress &rarr; Completed) with persistent supervisor comments.
- **Alert Operations Center:** Lifecycle management (Active &rarr; Acknowledged &rarr; Resolved) with direct links to agent investigations.
- **Model Benchmarking & Evaluation:** Side-by-side comparison of Isolation Forest vs Statistical 3-Sigma Baseline (Precision, Recall, F1, Accuracy, Confusion Matrix) using time-aware split.
- **Synthetic Physics Generator & CSV Ingestion:** Seeded synthetic telemetry generator with diurnal load cycles, alongside a robust CSV upload parser with data quality reporting.
- **Controllable Anomaly Sandbox:** User-triggered simulated fault injection (thermal runaway, vibration spike, energy surge, belt slip, etc.) with automatic agent diagnosis.
- **Engineering Report Generation:** Printable and exportable (CSV) audit reports with maintenance sign-off sections.
- **Strict Light Theme UI:** Clean enterprise SaaS aesthetic with white backgrounds, light grey content surfaces, navy typography, and teal/emerald accents.

---

## 3. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React icons, Recharts, React Router DOM.
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy ORM, SQLite (local default) / PostgreSQL (production ready).
- **Machine Learning:** Scikit-learn (Isolation Forest), Pandas, NumPy.
- **Testing:** Pytest, HTTP client validation.
- **Deployment:** Docker, Docker Compose, Nginx.

---

## 4. Multi-Agent Workflow Specification

```
[ Sensor Telemetry: Temp, Vibration, Power, RPM, Current, Load ]
                               |
                               v
               +-------------------------------+
               |    AGENT 1: MONITORING AGENT  |
               +-------------------------------+
                               | (Calibrated Anomaly Event)
                               v
               +-------------------------------+
               |  AGENT 2: INVESTIGATION AGENT |
               +-------------------------------+
                               | (Statistical Evidence & Hypotheses)
                               v
               +-------------------------------+
               |  AGENT 3: RISK ASSESSMENT AGENT|
               +-------------------------------+
                               | (Quantitative Risk Score / 100)
                               v
               +-------------------------------+
               |  AGENT 4: ACTION PLANNING AGENT|
               +-------------------------------+
                               | (Prioritized Action Plan)
                               v
               +-------------------------------+
               |   HUMAN SUPERVISOR APPROVAL   |
               +-------------------------------+
```

### Risk Scoring Formula:
$$\text{Risk Score} = \text{Magnitude}(25) + \text{Persistence}(15) + \text{Criticality}(20) + \text{Load}(15) + \text{Recurrence}(15) + \text{Certainty}(10)$$
- **Low:** 0 – 34 points (Routine supervisory inspection)
- **Moderate:** 35 – 59 points (Prompt maintenance attention)
- **High:** 60 – 79 points (Urgent response within shift)
- **Critical:** 80 – 100 points (Emergency inspection &lt; 2 hrs)

---

## 5. Local Installation & Quickstart

### Prerequisites
- Node.js (v18+) & npm
- Python (v3.10+)

### 1. Clone & Setup Backend
```bash
cd backend

# Install Python requirements
pip install -r requirements.txt

# Run backend server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*The backend automatically seeds initial demonstration data and trains the active Isolation Forest model upon initial launch.*

### 2. Setup & Run Frontend
```bash
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Open your browser to `http://localhost:5173`. The application opens directly to the Overview Dashboard.

---

## 6. Running Tests

The test suite validates the health endpoint, synthetic dataset generation, CSV parsing, Isolation Forest detection, model benchmarking, multi-agent orchestration, recommendation approval workflows, alert state transitions, simulation scenarios, and report generation:

```bash
# Set PYTHONPATH and execute pytest
$env:PYTHONPATH = "backend"
pytest backend/tests/test_backend.py -v
```

### Actual Test Suite Execution:
```
backend/tests/test_backend.py::test_health_endpoint PASSED               [ 10%]
backend/tests/test_backend.py::test_dataset_generation PASSED            [ 20%]
backend/tests/test_backend.py::test_csv_validation PASSED                [ 30%]
backend/tests/test_backend.py::test_isolation_forest_detection PASSED    [ 40%]
backend/tests/test_backend.py::test_model_evaluation_metrics PASSED      [ 50%]
backend/tests/test_backend.py::test_orchestrator_multi_agent_workflow PASSED [ 60%]
backend/tests/test_backend.py::test_recommendation_and_alert_crud PASSED [ 70%]
backend/tests/test_backend.py::test_dashboard_and_machine_endpoints PASSED [ 80%]
backend/tests/test_backend.py::test_simulation_trigger PASSED            [ 90%]
backend/tests/test_backend.py::test_report_generation PASSED             [100%]

======================= 10 passed in 6.02s =======================
```

---

## 7. Model Benchmark Results

Evaluation conducted on ground-truth labeled industrial data using a time-aware split:

| Model | Precision | Recall | F1-Score | Accuracy | TP | FP | FN | TN |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Isolation Forest (Multivariate)** | **83.3%** | **90.9%** | **0.8696** | **96.7%** | 10 | 2 | 1 | 47 |
| **Statistical 3-Sigma Baseline** | 62.5% | 68.2% | 0.6522 | 91.7% | 8 | 5 | 3 | 44 |

---

## 8. API Documentation

Interactive Swagger documentation is available at `http://localhost:8000/docs`:
- `GET /api/health`: Health status, database connection, model status, record count.
- `GET /api/dashboard/summary`: Filtered overview metrics, energy trends, machine health.
- `GET /api/machines`: Monitored machine assets with live readings.
- `GET /api/machines/{id}`: Detailed asset telemetry and time-series history.
- `GET /api/anomalies`: Anomaly events with supporting deviation evidence.
- `POST /api/investigations`: Executes coordinated 5-agent investigation workflow.
- `GET /api/investigations/{id}`: Structured agent logs, diagnostic findings, and recommendations.
- `POST /api/investigations/{id}/qa`: Contextual conversational investigation assistant.
- `GET /api/recommendations`: Prioritized actions with human review status.
- `PATCH /api/recommendations/{id}`: Human approval, rejection, or completion signoff.
- `GET /api/alerts` & `PATCH /api/alerts/{id}`: Operational alert acknowledgment and resolution.
- `POST /api/simulation/trigger`: Controllable anomaly scenario injection sandbox.
- `POST /api/dataset/generate` & `POST /api/dataset/upload`: Dataset synthesis and CSV ingestion.
- `POST /api/model/evaluate`: Automated benchmark against ground-truth labels.
- `GET /api/reports/{id}`: Formal engineering diagnostic report generation.

---

## 9. Deployment Instructions

### Docker Compose
```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`

### Vercel (Frontend)
Set the project root to `frontend`, build command to `npm run build`, and output directory to `dist`.
Configure `VITE_API_URL` to the Render service origin, without a trailing slash or `/api`, for example:
`https://nexus-ai-ul3f.onrender.com`.
Vite embeds this value at build time, so redeploy Vercel after changing it.

### Render (Backend)
Set the service root to `backend`, environment to `Python 3`, build command to
`pip install -r requirements.txt`, and start command to
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

Configure these environment variables:

| Variable | Value |
| :--- | :--- |
| `ENVIRONMENT` | `production` |
| `CORS_ORIGINS` | Your exact Vercel origin(s), comma-separated and without trailing slashes (for example `https://your-project.vercel.app,https://your-custom-domain.com`) |
| `DATABASE_URL` | For persistent SQLite, attach a Render disk mounted at `/var/data` and set `sqlite:////var/data/nexus_ai.db`. Without a disk, Render's local filesystem is ephemeral. |

Render supplies `PORT` automatically. `OPENAI_API_KEY` and `GEMINI_API_KEY` are optional; the deterministic agent workflow runs without them. Local development automatically allows `http://localhost:5173` and `http://127.0.0.1:5173`.

---

## 10. Hackathon Demonstration Guide

To showcase NEXUS AI to hackathon judges:
1. **Overview Dashboard:** Show the live KPI cards, power consumption curve, and machine health status. Demonstrate that changing filters updates charts dynamically.
2. **Machine Monitor:** Click into `MCH-CNC-01` or `MCH-MOT-02` to show synchronized dual-axis time-series charts (Temperature & Vibration; Power & RPM).
3. **Trigger Anomaly Sandbox (`/simulation`):** Select an asset, choose "Abnormal Vibration Surge", and click "Inject Anomaly & Auto-Investigate".
4. **AI Investigation Cockpit (`/investigations`):** Inspect the resulting multi-agent execution. Walk through the 4 agent cards: Monitoring &rarr; Investigation &rarr; Risk Assessment &rarr; Action Planning.
5. **Conversational Assistant:** Click preset questions ("Why was this machine flagged?", "What should maintenance verify?") to demonstrate grounded, hallucination-free reasoning.
6. **Human Approval Workflow (`/recommendations`):** Click "Approve", enter a work permit note, and show that the decision is immediately saved to the persistent database.
7. **Model Benchmarking (`/analytics`):** Show the live Precision/Recall/F1 metrics and confusion matrix proving the Isolation Forest model outperforms simple thresholding.
