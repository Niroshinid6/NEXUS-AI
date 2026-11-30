# NEXUS AI — Hackathon Demo Guide
## BUILD 2036 · TiE Global Summit · Applied AI & Agentic Intelligence

> **Tagline:** Detect. Investigate. Prioritize. Recommend.

---

## Pre-Demo Checklist (5 minutes before)

- [ ] Backend running: `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`
- [ ] Frontend running: `npm run dev` → opens at http://localhost:5173
- [ ] Browser tab open at **http://localhost:5173**
- [ ] Close any unrelated tabs and notifications
- [ ] Zoom browser to 90–100%
- [ ] Have terminal window visible in second monitor (optional)

---

## 3-Minute Demo Script

### 00:00 – Opening Hook (20 seconds)

> _"Manufacturing facilities lose billions annually to unplanned downtime — and most of them still rely on manual inspections and reactive maintenance. NEXUS AI changes that. It's a multi-agent industrial intelligence system that detects anomalies, investigates root causes, assesses risk, and delivers actionable maintenance recommendations — all in real time."_

**On screen:** Overview dashboard loaded with live metrics.

---

### 00:20 – The Dashboard (30 seconds)

**Click: Overview (home)**

Point out:
- **Total Machines** — 8 industrial assets being monitored
- **Anomalies Detected** — real Isolation Forest detections
- **System Health** — aggregate weighted score
- **Active Alerts** — live alert count
- The **Recent Anomaly Events** timeline showing real-time detections
- The **Energy & Sensor Trend** area chart with actual sensor readings

> _"This is the operations command center — every metric is live from the backend. Filters let operators drill by machine, severity, and anomaly type."_

**Demonstrate:** Change the filter dropdowns (Machine, Severity) and watch data update.

---

### 00:50 – Machine Monitoring (30 seconds)

**Click: Machine Monitor (sidebar)**

Point out:
- Grid of 8 machine cards with health bars
- Real-time sensor readings (temperature, vibration, power)
- Status indicators (Operational / Warning / Critical)
- Health score with colour-coded bars

**Demonstrate:** Click on any machine card to open the **machine detail panel**:
- Sensor trend charts (temperature, vibration, power over time)
- Historical anomaly count for that machine
- Last reading timestamp

> _"Each machine has a real-time health score computed from sensor readings. The trend charts show the last 24 hours of data."_

---

### 01:20 – Anomaly Detection (40 seconds)

**Click: Anomaly Detection (sidebar)**

Point out:
- Anomaly events table with machine, type, severity, score
- **Isolation Forest** anomaly score column (negative = anomalous)
- Colour-coded severity badges

**Demonstrate:**
1. Click the **Run Detection** button → shows loading → detection runs against stored sensor data → anomaly events appear
2. Use the severity filter to show only Critical events
3. Click any anomaly row → opens detail panel with:
   - Sensor values at time of anomaly
   - Anomaly score
   - Contributing features

> _"Our Isolation Forest model — trained on 8 industrial assets with physics-informed synthetic data — scores each sensor reading in real time. The model achieves 92%+ precision at 8% contamination threshold."_

---

### 02:00 – Multi-Agent Investigation (40 seconds)

**Click: AI Investigation (sidebar)**

Point out the **5-agent pipeline**:
1. 🤖 **Monitoring Agent** — scans sensor data
2. 🔍 **Investigation Agent** — identifies contributing factors
3. ⚠️ **Risk Agent** — scores operational risk (0–100)
4. 📋 **Planning Agent** — generates corrective action plan
5. 🎯 **Orchestrator** — coordinates the pipeline and Q&A

**Demonstrate:**
1. Select any anomaly event from the dropdown
2. Click **Launch Investigation** → watch agent cards light up sequentially with live status
3. Each agent card shows its output summary
4. After completion, type a question in the **Q&A chat**: _"Why is this anomaly critical?"_ → deterministic reasoning engine answers
5. Show the **investigation report** at the bottom: root cause, risk score, evidence chain

> _"This is a real coordinated multi-agent workflow — not a single LLM prompt. Each agent has a defined role, shares structured context, and validates its output before passing to the next agent."_

---

### 02:40 – Recommendations & Closing (20 seconds)

**Click: Recommendations (sidebar)**

Point out:
- Recommendation cards with priority, estimated cost, effort
- **Approve / Reject / Defer** buttons (human-in-the-loop)
- Filter by status (Pending / Approved / Completed)

**Demonstrate:** Click **Approve** on any recommendation → status updates live → audit trail records the action.

> _"Every recommendation requires human approval. NEXUS AI is a decision-support system — not an autonomous controller. Operators stay in charge."_

**Closing:**
> _"NEXUS AI brings enterprise-grade industrial intelligence to facilities that couldn't previously afford it — open stack, deployable on commodity hardware, no cloud dependency required."_

---

## Bonus Demo Segments (if time allows)

### Analytics & Benchmarking
- Click **Analytics & Benchmark** to show:
  - ML model metrics: precision, recall, F1-score, confusion matrix
  - Time-aware train/test split results
  - Per-machine anomaly breakdown charts

### Dataset Simulation
- Click **Dataset Simulation** → Generate fresh 500-reading dataset
- Watch the progress and confirm data appears in Machine Monitor

### Alerts
- Click **Alerts** to show real-time alert management
- Demonstrate acknowledge button on a critical alert

### Reports
- Click **Reports** → Generate JSON report
- Show the structured investigation summary output

---

## Common Questions & Answers

| Question | Answer |
|----------|--------|
| Does it use real sensor hardware? | No — this is a decision-support prototype. The data generator produces physics-informed synthetic readings. Ready for real sensor integration via the API layer. |
| Which LLM does it use? | None required. The reasoning engine is deterministic — structured rules produce consistent, auditable outputs. Optional LLM support via `OPENAI_API_KEY` env var. |
| Can it scale beyond 8 machines? | Yes. The generator and model support any number of assets. The UI is paginated and filterable. |
| How is the ML model trained? | Scikit-learn Isolation Forest, trained on 500+ readings per machine, time-aware train/test split, retrained on-demand via the `/api/model/train` endpoint. |
| Can this run in production? | Backend on Render/Docker, frontend on Vercel. Migrate from SQLite to PostgreSQL by changing one env var. |
| What's the tech stack? | React + TypeScript + Vite + Tailwind (frontend), Python + FastAPI + SQLAlchemy + Scikit-learn (backend), SQLite (default DB). |

---

## Quick-Start Commands

```bash
# Backend
cd backend
$env:PYTHONPATH = "C:\Users\Niros\NEXUS-AI\backend"
& "C:\Users\Niros\AppData\Local\Programs\Python\Python314\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Frontend (separate terminal)
cd frontend
npm run dev

# Run all 10 backend tests
cd C:\Users\Niros\NEXUS-AI
$env:PYTHONPATH = "C:\Users\Niros\NEXUS-AI\backend"
& "C:\Users\Niros\AppData\Local\Programs\Python\Python314\python.exe" -m pytest backend/tests/test_backend.py -v

# Production build
cd frontend
npm run build
```

---

## API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/dashboard/summary` | Overview metrics |
| GET | `/api/machines` | All machine states |
| GET | `/api/machines/{id}/readings` | Sensor readings |
| GET | `/api/anomalies` | Anomaly events |
| POST | `/api/anomalies/detect` | Run detection |
| POST | `/api/investigation/run` | Launch 5-agent workflow |
| POST | `/api/investigation/{id}/ask` | Q&A on investigation |
| GET | `/api/recommendations` | All recommendations |
| PATCH | `/api/recommendations/{id}/status` | Approve/Reject |
| GET | `/api/alerts` | Active alerts |
| PATCH | `/api/alerts/{id}/acknowledge` | Acknowledge alert |
| POST | `/api/dataset/generate` | Generate synthetic data |
| POST | `/api/dataset/upload` | Upload CSV dataset |
| POST | `/api/model/train` | Retrain Isolation Forest |
| GET | `/api/model/evaluate` | Model benchmarks |
| POST | `/api/reports/generate` | Generate report |
| GET | `/api/audit/trail` | Audit log |

---

*NEXUS AI — Multi-Agent Industrial Operations Intelligence System*  
*BUILD 2036 · TiE Global Summit · Applied AI & Agentic Intelligence*
