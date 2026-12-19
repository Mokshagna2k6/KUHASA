# KUHASA: Fog Shield

**Connection-risk intelligence for two-train journeys in North Indian winter fog.**
Winter Hacks 2026 · WeMakeDevs × AWS Builder Center

> **Live demo:** _add the `LiveUrl` printed by `cdk deploy` here_
> **Demo video (under 3 minutes):** _add the public/unlisted YouTube link here_
> **Built on AWS:** API Gateway · Lambda · DynamoDB · SNS · EventBridge · Amazon Bedrock · CloudFront + S3 · Cedar (AWS open source) · AWS CDK

**Core thesis:** the risk engine calculates. Cedar enforces policy. Amazon Bedrock explains the calculated facts; it never decides.

![KUHASA passenger view](docs/screenshots/passenger-view.png)

| Scenario Studio (demo harness) |
| --- |
| ![KUHASA Scenario Studio](docs/screenshots/scenario-studio.png) |

## The problem

It is 3:00 AM at a fog-bound North Indian junction. A passenger's first train is running late, the onward train will not wait, and the last train-status update is 45 minutes old. A single "you have 3 minutes" number is either falsely reassuring or needlessly alarming when the data behind it is stale.

**Who it is for:** the overnight transfer passenger at a fog-belt junction (Kanpur Central, Lucknow, Ambala, New Delhi, Prayagraj, Agra) deciding whether to trust their connection, and whether to move to a seeded alternative now.

## What KUHASA does

Given two legs of a journey, KUHASA tracks **both** trains, including how old each leg's update is, and returns one of four states:

| Status | Meaning | What the passenger sees |
| --- | --- | --- |
| **SAFE** | Fresh data, low miss risk (< 35%) | "Your connection is on track." |
| **WATCH** | Miss risk 35–44% with fresh data | "Monitor this transfer closely." |
| **ALERT** | Cedar policy denies the recommendation (high risk, stale-data moderate risk, or negative expected slack) | "Consider an alternative train" + the earliest eligible seeded fallback |
| **UNCERTAIN** | Missing/expired (> 60 min) or invalid critical input; risk is not calculated | "Confirm connection status with station staff." |

Seven reproducible fixtures cover the state space: `safe`, `watch`, `high_risk`, `patchy`, `missed`, `onward_delay`, `uncertain`.

### One walk-through: PATCHY

Varanasi → Kanpur Central (CNB) → New Delhi, 45-minute scheduled gap, 12-minute minimum transfer buffer, so usable slack is 33 minutes.

- Incoming train 12559 is reported **+30 min** late, but its last update is **45 minutes old**.
- The risk engine widens the incoming leg's uncertainty (`σ = 8.0 + 0.25 × 45`). Expected slack is still +3 min, yet miss risk rises to **44.3%**.
- Cedar's `stale-data-moderate-risk` rule fires (`max_leg_stale_mins > 30 && risk_percentage > 40`) and denies `RecommendConnection`. Status becomes **ALERT**.
- KUHASA selects the earliest seeded service departing at or after the 90th-percentile arrival estimate plus buffer: the simulated 04:40 Delhi-bound express.
- An SNS notification is published only on this status transition; re-evaluating the same ALERT state does not send a duplicate email.

## The hard part: when to trust an estimate and when to alert

1. **Uncertainty grows with staleness.** `σ_leg = base_sd + 0.25 × age_mins`, `Δσ = √(σ₁² + σ₂²)`, `P(miss) = 1 − Φ((slack − Δμ) / Δσ)`.
2. **Data quality is checked before any probability.** Updates older than 60 min (or missing critical inputs) bypass the risk engine entirely and return UNCERTAIN — never a reassuring SAFE.
3. **Deterministic Cedar safety gates.** `backend/policies.cedar` contains three independent `forbid` rules and one `permit`:

   | Rule | Condition | Example |
   | --- | --- | --- |
   | `negative-expected-slack` | `expected_slack_mins < 0` | MISSED (89.6%) |
   | `high-miss-probability` | `risk_percentage >= 45` | HIGH_RISK (46.7%) |
   | `stale-data-moderate-risk` | `max_leg_stale_mins > 30 && risk_percentage > 40` | PATCHY (44.3%) |

   Context values are integers for Cedar: expected slack is floored, risk and max staleness are floored so the policy threshold matches the displayed percentage (42.3% floors to 42, so it does not trip the ≥ 45 rule).
4. **Verifiable fallback selection.** On ALERT, `pick_fallback` chooses the earliest seeded hub service departing at or after `scheduled_leg1_arrival + (μ₁ + 1.282 × σ₁) + transfer_buffer`, excluding the original onward train.
5. **Alerts only on meaningful transitions.** `ALERT#` history records only status changes; SNS uses a DynamoDB conditional update so a repeated ALERT/UNCERTAIN evaluation does not re-notify.
6. **Bedrock labels itself honestly.** The explanation response carries `explanation_source: "bedrock" | "template"`. The UI shows "Bedrock Nova Lite" only when Nova Lite actually produced the text; otherwise it shows "Template fallback". The explanation cannot change risk, Cedar outcomes, or the fallback.

## Where AWS fits

| AWS service / open-source tool | Job in KUHASA | Where in the repo |
| --- | --- | --- |
| **AWS CDK (Python)** | Defines and deploys the whole stack | `infra/kuhasa_stack.py` |
| **Amazon API Gateway (HTTP API)** | Public HTTPS entry point to the FastAPI app | `infra/kuhasa_stack.py` |
| **AWS Lambda (container images)** | Runs the FastAPI API (Mangum) and the scheduled evaluation worker; includes the `cedarpy` Cedar engine | `backend/Dockerfile`, `backend/app.py`, `backend/handler.py` |
| **Amazon DynamoDB** | Single-table store for journeys, latest evaluation, and `ALERT#` transition history | `backend/storage.py` |
| **Amazon SNS** | Publishes an email alert on a new ALERT/UNCERTAIN transition | `backend/handler.py` (`publish`), topic subscription via CDK `alert_email` context |
| **Amazon EventBridge** | Evaluates the default journey every 5 minutes, including while nobody has the page open | `KuhasaPeriodicEval` rule in `infra/kuhasa_stack.py` |
| **Amazon Bedrock (Nova Lite)** | Writes the 2–3 sentence passenger explanation from verified JSON facts only; deterministic template fallback | `backend/explain.py` |
| **Amazon CloudFront + Amazon S3** | Hosts the built React app and proxies `/api/*` to API Gateway on the same origin (SPA fallback for `/demo`) | `KuhasaSiteDistribution` / `KuhasaSiteBucket` in `infra/kuhasa_stack.py` |
| **Cedar (AWS open source, via `cedarpy`)** | Deterministic forbid/permit policy evaluation | `backend/policies.cedar`, `backend/cedar_guard.py` |

**Local mode (no AWS account):** FastAPI + an in-memory/JSON table + an in-memory SNS stub + the deterministic template explanation. `/api/health` reports `"local"` vs `"aws"`, and the UI labels local notifications as "logged locally" rather than delivered. The production code path is the same; only the storage/SNS/Bedrock adapters differ.

## Repository layout

```text
backend/            FastAPI app, risk engine, data quality, Cedar guard, Bedrock explainer, fixtures, tests
  app.py            API endpoints incl. /api/verify self-check, Mangum handler
  handler.py        Core evaluate(), transition-only history, SNS dedupe, EventBridge Lambda handler
  risk_engine.py    Independent-normal miss-probability model
  data_quality.py   Freshness bands and the UNCERTAIN data gate
  cedar_guard.py    cedarpy integration (+ policy reason mapping)
  explain.py        Bedrock Nova Lite explanation with template fallback and source flag
  seed.py           15 fog-belt corridors, leg catalogs, hub fallbacks, fog profiles, 7 fixtures
  storage.py        DynamoDB adapter and local JSON/in-memory adapters
  test_engine.py    Deterministic fixtures check
  test_api.py       End-to-end API, transition, dedupe, verify and explanation-source tests
frontend/           React 18 + Vite + Tailwind passenger app and Scenario Studio (/demo)
  src/api.js        API base (VITE_API_URL) used by every request
  src/components/   Passenger verdict, route board, evidence, fallback, alerts, how-it-works, scenario studio
infra/              AWS CDK app (Lambda containers, API Gateway, DynamoDB, SNS, EventBridge, CloudFront + S3)
docs/screenshots/   README screenshots
DEMO.md             Under-three-minute demo video runbook and script
```

## Run locally

```bash
# 1. Backend (Python 3.10+; 3.12 matches the Lambda image)
python3 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend && python test_engine.py && python -m pytest -q && cd ..
# starts API at http://127.0.0.1:8000 (local storage + template explanation)
DISABLE_BEDROCK=1 uvicorn app:app --app-dir backend --port 8000

# 2. Frontend (separate terminal)
cd frontend
npm ci
npm run dev        # http://localhost:5173  ( /demo for Scenario Studio )
```

`DISABLE_BEDROCK=1` is optional locally: without it the backend tries Bedrock with default AWS credentials and falls back to the template (clearly labelled). Local state is stored in `backend/local_state.json` (gitignored). `POST /api/journey/demo-1/reset` restores SAFE.

## Deploy to AWS (CDK)

**Prerequisites:** AWS CLI v2 configured with credentials, Docker running, Node 18+ with `npm`, Python 3.10+ (3.12 recommended), and AWS CDK v2 CLI (`npm install -g aws-cdk`). In the target region (default `us-east-1`), enable **Amazon Nova Lite** model access in Amazon Bedrock so explanations come from Bedrock; the app falls back safely to the template if access is missing.

```bash
# 1. Build the frontend into frontend/dist (CDK uploads it to S3)
cd frontend && npm ci && npm run build && cd ..

# 2. Install CDK dependencies and deploy
cd infra
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cdk bootstrap
cdk deploy -c alert_email=you@example.com
```

The stack prints four outputs: **`LiveUrl`** (CloudFront HTTPS URL for the whole app — frontend + `/api/*` proxy), `ApiUrl` (API Gateway endpoint), `TableName`, and `TopicArn`. Confirm the SNS email subscription that arrives in your inbox before recording the demo.

- Use `CDK_DEFAULT_REGION=us-east-1 cdk deploy ...` to pick a region explicitly; set `CDK_DEFAULT_ACCOUNT` if needed.
- Deploy API only (skip frontend hosting): `cdk deploy -c host_frontend=false` (requires `frontend/dist` only when hosting is enabled).
- Host the frontend separately (for example AWS Amplify Hosting): build with `VITE_API_URL=<ApiUrl>` and add an SPA rewrite `/demo` (and unknown paths) → `/index.html` 200.
- Tear everything down: `cdk destroy`.

The EventBridge worker evaluates the default journey every 5 minutes and may call Bedrock Nova Lite each time; usage is tiny but not zero.

## Honesty notes

1. **Simulated data:** all timetables, delays, update ages, and fallback options are seeded fixtures. No live IRCTC, NTES, IMD, or other railway feed is used, and no seat availability is implied.
2. **Demo assumptions:** thresholds and SD values (`base_sd = 8.0` min, `+0.25` min per minute of update age, 45% Cedar deny threshold, 35% WATCH threshold) are demo assumptions, not calibrated railway standards.
3. **Correlation caveat:** fog typically affects both legs simultaneously, so delays may be positively correlated, which would shrink `Var(D1 − D2)` and push probabilities further from 50% in either direction than the independent-normal model shown.
4. **Bedrock scope:** Nova Lite writes explanations only and cannot alter risk, Cedar policy outcomes, or fallbacks. The `explanation_source` field and UI badge show whether Bedrock or the deterministic template produced the text.
5. **SNS scope:** "Dispatched to SNS" means `sns.publish` was accepted on a status transition; email delivery is subject to SNS/email provider behaviour. Local mode logs notifications in memory and is labelled "logged locally".

## Tests and verification

```bash
cd backend
python test_engine.py    # 7/7 deterministic fixtures, exact Cedar reason sets
python -m pytest -q      # API flow, transition-only history, SNS dedupe, /api/verify, explanation source
```

`POST /api/verify` (and the **Run Sweep** button in Scenario Studio) re-runs all seven fixtures against the engine and Cedar and returns a PASS/FAIL row per fixture, including the exact fired rule names. In Scenario Studio, PATCHY must show only `stale-data-moderate-risk` and HIGH RISK must show only `high-miss-probability`.

## AI tools used

- OpenCode AI coding agent (DeepSeek V4.1 Flash) — implementation, code review, and infrastructure changes.

## License

MIT — see [LICENSE](LICENSE).
