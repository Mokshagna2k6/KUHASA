# KUHASA: Fog Shield

Connection-Risk Intelligence for Two-Train Journeys in North Indian Winter Fog  
*(Winter Hacks 2026 • WeMakeDevs × AWS Builder Center)*

> **Core Product Thesis:** KUHASA estimates the probability that a passenger will miss a connecting train, widens uncertainty when leg updates become stale, enforces deterministic safety gates via Cedar, and selects a verifiable fallback from seeded timetable data. **The risk engine calculates. Cedar enforces policy. Bedrock explains the calculated facts; it never decides.**

## Architecture

- **Backend (`backend/`)**: Python 3.12, `data_quality.py`, `risk_engine.py`, `policies.cedar` + `cedar_guard.py` (`cedarpy`), `explain.py` (Amazon Bedrock `amazon.nova-lite-v1:0` with deterministic template fallback), `handler.py` (transition-only `ALERT#` history & conditional-update SNS deduplication), and FastAPI + Mangum (`app.py`).
- **Frontend (`frontend/`)**: React + Vite (JavaScript), designed for a 3:00 AM winter-fog platform passenger at Kanpur Central (`CNB`) with a 7-fixture demo control dock.
- **Infrastructure (`infra/`)**: AWS CDK (Python) deploying Lambda (container image with `cedarpy`), API Gateway HTTP API, DynamoDB single-table store, SNS alerts, EventBridge 5-minute schedule, and Bedrock IAM.

## Quick Local Run

### Submission demo

See [DEMO.md](DEMO.md) for a truthful three-minute recording plan based on the `SAFE` and `PATCHY` backend fixtures.

### 1. Backend
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

# Verify all 7 blueprint fixtures
python backend/test_engine.py

# Start API server (http://127.0.0.1:8000)
uvicorn app:app --app-dir backend --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Model & Data Honesty Notes
1. **Simulated Data**: All timetables, delays, and fallback options are simulated fixtures; no live IRCTC, NTES, or IMD feed is used and no seat availability is implied.
2. **Demo Assumptions**: Thresholds and SD values (`base_sd = 8.0` min, `+0.25` min per minute of update age) are demo assumptions, not calibrated railway standards.
3. **Correlation Caveat**: Fog typically affects both trains simultaneously, so delays may be positively correlated—which would shrink $\text{Var}(D_1 - D_2)$ and push probabilities further from 50% in either direction.
4. **Bedrock Scope**: Amazon Bedrock Nova Lite writes explanations only and cannot alter risk, Cedar policy outcomes, or fallbacks.
