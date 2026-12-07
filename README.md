<div align="center">

# DukaanCFO

### Voice & Vision Margin-Leak Agent for Neighborhood Kirana Stores

*Zero-typing multimodal bill auditing, deterministic rupee math verification, and one-click WhatsApp clearance for Pune's local merchants.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-dukaan--cfo--pune.web.app-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://dukaan-cfo-pune.web.app)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini API](https://img.shields.io/badge/Gemini-4%20Hydrogen%20%2B%20Nano%20Banana%202.1-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Docker-2--Stage-2496ED?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)

[Live Demo](https://dukaan-cfo-pune.web.app) · [Sample Bills](#live-sample-fixtures) · [Architecture](#system-architecture) · [API Reference](#api-reference) · [Quickstart](#local-development) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

</div>

---

> **Hosting Status:** The React SPA is hosted live on Firebase Hosting (Spark `$0` free tier) at **[dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app)**. Because the original hackathon Google Cloud Run billing credit expired after Dec 5, 2026, pair the static frontend with `VITE_API_BASE_URL` or deploy the full-stack Python + React app for free using [`vercel.json`](vercel.json) or [`render.yaml`](render.yaml) to run live `gemini-4-hydrogen` inference.

### At-a-Glance Product & Engineering Scorecard

| Metric | Verified Result | Source |
| :--- | :--- | :--- |
| **Single-Bill Leakage Caught** | **`₹410`** on a `₹5,056` wholesale order (`+14.07%`–`+14.79%` hikes) | Live `gemini-4-hydrogen` smoke test |
| **Projected Monthly Merchant ROI** | **`₹1,640/month`** (`5.5x` Day-1 payback on a `₹299/mo` plan) | Deterministic `margin_engine.py` |
| **End-to-End Multimodal Latency** | **`11.73s`** (Vision + structured JSON + Python verification) | `POST /api/v1/analyze-slip` |
| **Poster Failover Latency** | **`< 1s`** automatic high-contrast SVG fallback on `429` quota | `backend/gateway/gemini_client.py` |
| **Static & Contract Quality Gates** | **`0` lint / `0` mypy `--strict` / `0` tsc / `10/10` pytest** | `ruff`, `mypy`, `pytest`, `vite build` |

---

## Table of Contents

- [Product Overview & Unit Economics](#product-overview--unit-economics)
- [Key Capabilities](#key-capabilities)
- [Live Sample Fixtures](#live-sample-fixtures)
- [30-Second Walkthrough](#30-second-walkthrough)
- [System Architecture](#system-architecture)
- [End-to-End Request Lifecycle](#end-to-end-request-lifecycle)
- [Core Engineering Guarantees](#core-engineering-guarantees)
- [Reliability, Security & Failure Modes](#reliability-security--failure-modes)
- [Verified Benchmarks & Quality Gates](#verified-benchmarks--quality-gates)
- [API Reference & Sample Payloads](#api-reference)
- [Repository Structure](#repository-structure)
- [Local Development](#local-development)
- [Deployment](#deployment)
- [Scope, Non-Goals & Roadmap](#scope-non-goals--roadmap)
- [Spec-Driven Governance](#spec-driven-governance)
- [Troubleshooting](#troubleshooting)

---

## Product Overview & Unit Economics

India's **12M+ neighborhood kirana stores** operate on thin **4%–12% net margins**. Their largest daily cash leaks happen outside traditional ERPs in two recurring moments:

1. **Silent Distributor Price Creep:** Wholesale suppliers drop handwritten Marathi, Hindi, or English slips (*parchis*) at 7 AM. An unannounced `₹10`–`₹55` per-unit hike on staples like Sunflower Oil, Toor Dal, Paneer, or Amul Butter slips past the counter and wipes out the week's profit on that SKU.
2. **Perishable & Udhaar Leakage:** Milk packets, curd cups, paneer, and bread nearing end-of-day expiry sit unsold because shopkeepers lack time to type Marathi/Hinglish WhatsApp offers or design promotional flyers during peak counter hours.

**DukaanCFO requires zero typing.** A shopkeeper snaps a photo of the handwritten slip, optionally records a 5–15 second Marathi, Hindi, Hinglish, or English voice note, and immediately receives verified overcharge alerts, a polite supplier WhatsApp pushback draft, a customer flash-sale `wa.me` link, and a downloadable 1:1 promo poster.

---

## Key Capabilities

| Capability | Engineering & Product Implementation |
| :--- | :--- |
| **Native Vision + Audio Fusion** | Sends handwritten/thermal bill images (`<= 10 MB`) and optional voice notes (`<= 5 MB`) in a single `gemini-4-hydrogen` (`google-genai`) call with strict Pydantic JSON schemas and `thinking_level="medium"`. |
| **Deterministic Financial Math Guard** | Never trusts LLM arithmetic. Canonical and fuzzy SKU matching against 14 Pune kirana baseline SKUs computes exact `price_delta_pct`, `overcharge_inr`, `total_bill_inr`, and 4x monthly ROI in Python. |
| **Culturally Natural WhatsApp Actions** | Drafts respectful distributor pushback messages (e.g., *"Namaskar Bhau/Sheth"*) citing exact baseline vs. billed rates, plus urgent neighborhood customer flash-sale broadcasts with URL-encoded `https://wa.me/?text=...` deep links. |
| **Resilient 1:1 Promo Poster Studio** | Generates square `1080×1080` WhatsApp retail circulars with `gemini-nano-banana-2.1`, failing fast (`< 1s`) to a crisp server-rendered SVG poster (`poster_source: "fallback_svg"`) if Free Tier image quota returns `429`. |
| **Zero-Login Workspace & Exports** | Includes 1-click live Pune sample slips, browser voice recording (`useVoiceRecorder`), local audit history, and structured exports without requiring account creation. |

---

## Live Sample Fixtures

The repository ships with three realistic Pune wholesale cash-memo PNGs under `frontend/public/samples/` (generated via [`scripts/generate_sample_bills.ps1`](scripts/generate_sample_bills.ps1)) that execute **real live inference** with zero faked responses:

| Sample 1 · Baner Kirana Bill | Sample 2 · Hinjewadi Tiffin Supply | Sample 3 · Shivajinagar Retail |
| :---: | :---: | :---: |
| <img src="frontend/public/samples/sample-1-baner-kirana.png" alt="Sample 1 Baner Kirana Bill" width="260" /> | <img src="frontend/public/samples/sample-2-hinjewadi-tiffin.png" alt="Sample 2 Hinjewadi Tiffin Bill" width="260" /> | <img src="frontend/public/samples/sample-3-shivajinagar-retail.png" alt="Sample 3 Shivajinagar Retail Bill" width="260" /> |
| 5 kirana staples with silent `+4.9%`–`+14.8%` hikes (`₹410` verified leakage) | Mixed units & perishable dairy/tiffin stock clearance workflow | Edge-case slip testing unknown SKUs (`canonical_sku_id: null`) & confidence scoring |

---

## 30-Second Walkthrough

1. **Open the workspace:** [dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app) *(or run locally / deploy on Vercel or Render for live Gemini backend inference)*.
2. **Tap a 1-Click Live Sample Bill** (e.g., *Sample 1: Baner Kirana Bill*):
   - Submits `/samples/sample-1-baner-kirana.png` live to `POST /api/v1/analyze-slip`.
   - `gemini-4-hydrogen` extracts all 5 line items; Python deterministically catches **`₹410`** in overcharges (`+14.07%` Fortune Sunflower Oil, `+14.79%` Toor Dal, `+4.91%` Amul Butter) and projects **`₹1,640/month`** in savings.
3. **Execute one-click merchant actions:**
   - **Supplier Pushback:** Open a pre-filled WhatsApp rate-dispute message citing exact item-level deltas.
   - **Customer Flash Sale:** Launch a ready-to-broadcast `wa.me` offer for expiring stock.
   - **Promo Poster:** Render and download a 1:1 WhatsApp-ready retail circular.
   - **Baseline Ledger & History:** Inspect the 14 Pune baseline SKUs, session audit log, and exports.

---

## System Architecture

```mermaid
flowchart TD
    A["Merchant Mobile / Web Client<br/>React 19 + TypeScript + Tailwind v4"] -->|"Multipart Upload<br/>Bill Photo (<=10MB) + Voice Note (<=5MB)"| B["FastAPI Application Server<br/>Single-Container / Serverless ASGI"]
    B --> C["Single Authorized Gemini Gateway<br/>backend/gateway/gemini_client.py<br/>(30s timeout · max 2 retries)"]
    C -->|"Structured JSON Extraction<br/>thinking_level=medium"| D["gemini-4-hydrogen<br/>Native Vision + Audio Fusion"]
    C -->|"1:1 Square Promo Circular<br/>(<1s SVG Fallback on 429)"| E["gemini-nano-banana-2.1<br/>WhatsApp Poster Engine"]
    D --> F["Deterministic Margin Engine<br/>backend/services/margin_engine.py"]
    G["Pune Baseline Ledger<br/>14 SKUs + Regional Aliases + History"] --> F
    F -->|"Verified Overcharges, % Deltas,<br/>Monthly ROI & wa.me Deep Links"| A
    E -->|"Base64 PNG / Crisp SVG"| A
```

---

## End-to-End Request Lifecycle

```mermaid
sequenceDiagram
    actor Merchant as Kirana Shopkeeper
    participant UI as React 19 SPA
    participant API as FastAPI (backend/main.py)
    participant GW as Gemini Gateway (gemini_client.py)
    participant Math as Margin Engine (margin_engine.py)

    Merchant->>UI: Snap Parchi Photo + Optional Voice Note
    UI->>API: POST /api/v1/analyze-slip (multipart/form-data)
    API->>API: Validate MIME & Size (Image <=10MB, Audio <=5MB)
    API->>GW: extract_slip_with_voice(image, audio, baseline_skus, lang)
    GW->>GW: Call gemini-4-hydrogen (30s deadline, max 2 retries)
    GW-->>API: Structured Pydantic Extraction (raw qty & billed rates)
    API->>Math: verify_and_score(extraction, baseline_ledger)
    Math->>Math: Canonical/Fuzzy SKU Match + Deterministic ₹ & % Math
    Math-->>API: Verified Alerts, Summary Metrics & wa.me Links
    API-->>UI: 200 OK AnalyzeSlipResponse
    UI-->>Merchant: Display Leakage KPI, Line Items & WhatsApp Actions

    opt One-Click Flash-Sale Poster
        Merchant->>UI: Tap "Generate Flash-Sale Poster"
        UI->>API: POST /api/v1/generate-poster
        API->>GW: generate_promo_poster(headline, items, shop_name)
        alt Quota Available
            GW-->>API: Base64 PNG (gemini-nano-banana-2.1)
        else Free Tier 429 Quota Exhausted
            GW-->>API: Crisp 1080x1080 SVG (<1s fallback_svg)
        end
        API-->>UI: 200 OK GeneratePosterResponse
    end
```

---

## Core Engineering Guarantees

- **Zero Faked AI:** Every sample preset and uploaded bill runs live `gemini-4-hydrogen` inference end-to-end.
- **Deterministic Financial Math Guard (`backend/services/margin_engine.py`):** LLMs extract observed quantities, units, and billed unit prices; Python deterministically computes and verifies every financial output:
  ```python
  price_delta_pct = round(((billed - baseline) / baseline) * 100, 2)
  overcharge_inr = round(max(0.0, (billed - baseline) * quantity), 2)
  total_bill_inr = round(sum(billed * quantity), 2)
  total_leakage_detected_inr = round(sum(overcharge_inr) + expiry_risk_inr, 2)
  monthly_projected_savings_inr = round(total_leakage_detected_inr * 4, 2)
  ```
- **Single Authorized AI Gateway (`backend/gateway/gemini_client.py`):** All model calls route through one module enforcing a `30s` hard timeout, bounded retries (`max_retries=2`), strict Pydantic schemas, and zero deprecated models (`gemini-2.5-*`) or legacy sampling parameters (`temperature`, `top_p`, `top_k`, `thinking_budget`).
- **Zero-CORS Single-Container Topology (`Dockerfile`):** Multi-stage build (`node:22-slim` compiles `frontend/dist`; `python:3.12-slim` serves `/health`, `/api/v1/*`, and the static SPA at `/`).

---

## Reliability, Security & Failure Modes

| Scenario | Behavior & Contract Guarantee | HTTP Status |
| :--- | :--- | :---: |
| **Unsupported MIME / Malformed Form** | Rejected immediately before model inference with structured `ErrorResponse` | `400` |
| **Oversized Upload** | Rejects `bill_image > 10 MB` or `voice_note > 5 MB` prior to Gemini API call | `413` |
| **Unrecognized SKU / Low Legibility** | Sets `canonical_sku_id: null` and honest `confidence` (`0.0`–`1.0`); never hallucinates a baseline match | `200` |
| **Image Model Quota Exhausted (`429`)** | Fails fast (`< 1s`) to a deterministic 1080×1080 high-contrast Pune kirana SVG (`poster_source: "fallback_svg"`) | `200` |
| **Transient Upstream Gemini Failure** | Executes bounded retries (`max_retries=2` with backoff), then returns a clean structured error | `502` |
| **Upstream Gateway Timeout** | Enforces strict `30s` deadline so mobile clients never hang indefinitely | `504` |
| **Secret Hygiene** | `.env`, `*.pem`, `*.key`, and `service-account*.json` are git-ignored; `GEMINI_API_KEY` is never logged or returned | — |

---

## Verified Benchmarks & Quality Gates

### Live `gemini-4-hydrogen` Smoke Test (`sample-1-baner-kirana.png`)

Observed end-to-end execution against the live Gemini API (`POST /api/v1/analyze-slip`, `200 OK` in **`11.73s`**):

| Extracted SKU | Qty | Billed (`₹`) | Pune Baseline (`₹`) | Delta % | Verified Overcharge |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Fortune Sunflower Oil 1L (`sunflower_oil_1l`) | `10 L` | `₹154` | `₹135` | **+14.07%** | **₹190** |
| Toor Dal 1kg (`toor_dal_1kg`) | `8 kg` | `₹163` | `₹142` | **+14.79%** | **₹168** |
| Indrayani Rice 1kg (`indrayani_rice_1kg`) | `10 kg` | `₹68` | `₹68` | `0.0%` | `₹0` |
| Loose Sugar 1kg (`sugar_1kg`) | `10 kg` | `₹42` | `₹42` | `0.0%` | `₹0` |
| Amul Butter 500g (`amul_butter_500g`) | `4 pkt` | `₹278` | `₹265` | **+4.91%** | **₹52** |
| **Invoice Total** | **5 SKUs** | **₹5,056** | — | **3 Alerts** | **₹410 · ₹1,640/mo** |

### Automated Quality & Verification Matrix

| Gate | Status | Scope |
| :--- | :--- | :--- |
| `ruff check backend/ tests/` | **PASS** | `0` lint/style issues; McCabe cyclomatic complexity `<= 10`; zero `# noqa` |
| `mypy backend/ --strict` | **PASS** | `0` type errors across backend modules; zero `# type: ignore` |
| `pytest tests/blackbox/ -v` | **PASS** | `10/10` blackbox tests (health, SPA/samples, ledger contract, upload limits, math guard, `wa.me` encoding) |
| `npm --prefix frontend run build` | **PASS** | `tsc --noEmit` (`0` errors) + Vite 6 production bundle |
| Responsive Browser QA | **PASS** | Verified at `1440×900` (desktop) and `390×844` (mobile) with `0` console errors or horizontal overflow |

---

## API Reference

Full OpenAPI 3.1 contract: [`specs/openapi.yaml`](specs/openapi.yaml)

| Method & Endpoint | Content-Type | Purpose | Limits / Key Responses |
| :--- | :--- | :--- | :--- |
| `GET /health` | `application/json` | Liveness probe | `200 OK` — service & phase status |
| `GET /api/v1/ledger` | `application/json` | Pune baseline SKU catalog + session history | `200 OK` — 14 baseline SKUs + audited invoices |
| `POST /api/v1/analyze-slip` | `multipart/form-data` | Native Vision + Audio slip audit | `bill_image <= 10 MB`, optional `voice_note <= 5 MB`, `shop_language` (`mr`/`hi`/`en`/`hinglish`) |
| `POST /api/v1/generate-poster` | `application/json` | 1:1 WhatsApp promo poster generator | Base64 PNG (`gemini-nano-banana-2.1`) or crisp `fallback_svg` |

### Quick `curl` Examples

```bash
# 1. Health check
curl -s http://localhost:8080/health

# 2. Fetch Pune baseline SKU ledger
curl -s http://localhost:8080/api/v1/ledger

# 3. Audit a sample supplier slip
curl -s -X POST http://localhost:8080/api/v1/analyze-slip \
  -F "bill_image=@frontend/public/samples/sample-1-baner-kirana.png" \
  -F "shop_language=hinglish"
```

<details>
<summary><strong>Sample JSON Response — <code>POST /api/v1/analyze-slip</code></strong></summary>

```json
{
  "extracted_items": [
    {
      "sku_name": "Fortune Sunflower Oil 1L",
      "canonical_sku_id": "sunflower_oil_1l",
      "quantity": 10,
      "unit": "1L",
      "billed_unit_price_inr": 154.0,
      "baseline_unit_price_inr": 135.0,
      "price_delta_pct": 14.07,
      "overcharge_inr": 190.0,
      "confidence": 0.96
    }
  ],
  "voice_context_summary": "",
  "margin_alerts": [
    {
      "severity": "high",
      "category": "price_creep",
      "rupee_impact": 190.0,
      "plain_explanation": "Fortune Sunflower Oil 1L billed at ₹154 vs ₹135 baseline (+14.07% across 10 units)."
    }
  ],
  "whatsapp_actions": {
    "customer_flash_sale_text": "Namaskar! Aaj evening fresh stock flash offer at Shree Ganesh Kirana...",
    "customer_wa_deeplink": "https://wa.me/?text=Namaskar!%20Aaj%20evening%20fresh%20stock%20flash%20offer...",
    "supplier_pushback_text": "Namaskar Bhau, aajchya bill madhe Fortune Sunflower Oil 1L ₹154 la aale aahe (regular rate ₹135)..."
  },
  "summary_metrics": {
    "total_bill_inr": 5056.0,
    "total_leakage_detected_inr": 410.0,
    "monthly_projected_savings_inr": 1640.0
  }
}
```

</details>

<details>
<summary><strong>Sample JSON Request & Response — <code>POST /api/v1/generate-poster</code></strong></summary>

```json
// Request
{
  "offer_headline": "Aaj Sandhyakali Fresh Stock Flash Sale!",
  "shop_name": "Shree Ganesh Kirana & General Stores",
  "language": "hinglish",
  "items": [
    { "name": "Amul Butter 500g", "mrp_inr": 285, "offer_price_inr": 265, "unit": "500g" },
    { "name": "Fortune Sunflower Oil 1L", "mrp_inr": 154, "offer_price_inr": 139, "unit": "1L" }
  ]
}
```

```json
// Response
{
  "image_base64": "<base64-encoded-png-or-svg>",
  "mime_type": "image/png",
  "image_data_url": "data:image/png;base64,...",
  "model_used": "gemini-nano-banana-2.1"
}
```

</details>

---

## Repository Structure

```text
dukaan-cfo/
├── api/
│   └── index.py                     # Vercel Python serverless ASGI entrypoint
├── backend/
│   ├── main.py                      # FastAPI app, 4 OpenAPI routes, static SPA mount
│   ├── schemas.py                   # Pydantic v2 API + internal Gemini extraction schemas
│   ├── requirements.txt             # Backend runtime & verification dependencies
│   ├── data/
│   │   └── baseline_ledger.py       # 14 Pune kirana SKUs + historical invoices + session store
│   ├── gateway/
│   │   ├── gemini_client.py         # Single Gemini gateway (gemini-4-hydrogen & nano-banana-2.1)
│   │   └── prompts.py               # Production multimodal extraction & poster prompts
│   └── services/
│       └── margin_engine.py         # Canonical/fuzzy SKU matcher, deterministic ₹ math, wa.me builder
├── frontend/
│   ├── public/samples/              # 3 realistic Pune wholesale cash-memo PNG fixtures
│   └── src/
│       ├── App.tsx                  # Zero-login workspace state & flow orchestrator
│       ├── components/              # TopBar, Composer, ResultView, ActionCenter, Sheets, StatusPanels, ui/
│       ├── hooks/                   # useVoiceRecorder.ts (browser MediaRecorder integration)
│       ├── data/samples.ts          # 1-click live sample bill presets
│       └── lib/                     # api.ts, exporters.ts, format.ts, history.ts, image.ts, whatsapp.ts
├── specs/                           # Frozen SDD specs (CONTRACT.md, openapi.yaml, prompts.md)
├── tests/blackbox/                  # Automated contract, MIME/size validation & margin-math tests
├── scripts/
│   └── generate_sample_bills.ps1    # Generator for the 3 realistic handwritten Pune sample slips
├── Dockerfile                       # 2-stage Node 22 + Python 3.12 single-container image
├── vercel.json                      # Zero-card Vercel Python + SPA deployment config
├── render.yaml                      # Free-tier Render Docker web service config
├── firebase.json & .firebaserc      # Firebase Hosting Spark SPA config
├── pyproject.toml                   # Ruff, Mypy (--strict), and Pytest configuration
├── requirements.txt                 # Root pinned Python dependencies for serverless platforms
├── .env.example                     # Environment variable template
├── AGENTS.md                        # Engineering governance & local verification runbook
└── AGENT_LOG.md                     # Append-only sprint & deployment execution ledger
```

---

## Local Development

### Prerequisites
- **Python 3.12+** and **Node.js 20+** (Node 22 recommended)
- A **Google AI Studio** `GEMINI_API_KEY`

### Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `GEMINI_API_KEY` | Yes | — | Google AI Studio API key for `gemini-4-hydrogen` and `gemini-nano-banana-2.1` |
| `PORT` | No | `8080` | HTTP port for Uvicorn / container runtime |
| `GCP_PROJECT_ID` | No | — | Optional Google Cloud project identifier |
| `VITE_API_BASE_URL` | No | `""` (same origin) | Optional backend origin when hosting the React SPA separately (e.g., Firebase Hosting) |

### Option A · Native Setup (macOS / Linux)

```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=<your-ai-studio-key>

python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build

uvicorn backend.main:app --host 0.0.0.0 --port 8080
```

### Option B · Native Setup (Windows PowerShell)

```powershell
Copy-Item .env.example .env
# Edit .env and set GEMINI_API_KEY=<your-ai-studio-key>

python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build

.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8080
```

### Option C · Local Docker Container (2-Stage Production Parity)

```bash
docker build -t dukaan-cfo:local .
docker run --rm -p 8080:8080 --env-file .env dukaan-cfo:local
```

### Run Full Verification Suite

```bash
ruff check backend/ tests/
mypy backend/ --strict
pytest tests/blackbox/ -v
npm --prefix frontend run build
```

---

## Deployment

### 1. Firebase Hosting (Static SPA — Spark `$0` Free Tier)

Live at **[dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app)** via [`firebase.json`](firebase.json) and [`.firebaserc`](.firebaserc):

```bash
# Optionally point to a hosted backend before building:
# export VITE_API_BASE_URL=https://your-backend-url
npm --prefix frontend run build
npx -y firebase-tools@latest deploy --only hosting --project dukaan-cfo-pune
```

### 2. Vercel (Full-Stack Python + React — Hobby `$0`)

Configured via [`vercel.json`](vercel.json), [`api/index.py`](api/index.py), and [`requirements.txt`](requirements.txt):
1. Import this repository in Vercel.
2. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
3. Deploy — Vercel builds `frontend/dist` and routes `/health` and `/api/*` to FastAPI.

### 3. Render (Full-Stack Docker — Free Tier)

Configured via [`render.yaml`](render.yaml) and [`Dockerfile`](Dockerfile):
1. Create a new **Blueprint** or **Web Service** linked to this repository.
2. Set `GEMINI_API_KEY` in Environment Variables (health check path `/health`, Singapore region).

### 4. Google Cloud Run (Single Container — `asia-south1`)

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud run deploy dukaan-cfo \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 2 \
  --set-env-vars "GEMINI_API_KEY=YOUR_GEMINI_API_KEY"
```

---

## Scope, Non-Goals & Roadmap

### Explicit `v1` Non-Goals (Per [`specs/CONTRACT.md`](specs/CONTRACT.md))
To stay laser-focused on zero-typing daily margin protection, `v1` intentionally excludes:
- Full GST filing, e-invoicing, or tax compliance workflows
- Multi-user ERP authentication, RBAC, or multi-branch org management
- Direct bank-account, UPI settlement, or payment-gateway integrations
- Legacy Tally / Busy / Marg ERP migration or bidirectional accounting sync

### Post-Hackathon Engineering Roadmap
- [ ] Persistent merchant ledger storage (Firestore / PostgreSQL) replacing the in-memory session store
- [ ] Editable merchant baseline SKU rates & supplier-specific price history trends
- [ ] WhatsApp Business Cloud API integration for scheduled evening clearance broadcasts
- [ ] Multi-city wholesale mandi rate benchmarks beyond Pune (Mumbai, Nashik, Nagpur)

---

## Spec-Driven Governance

Built using Spec-Driven Development (SDD) during **Build with Gemini: Pune Metro Edition (December 5, 2026 — Track: Local Business and Creator Tools)**:

| Document | Role |
| :--- | :--- |
| [`specs/CONTRACT.md`](specs/CONTRACT.md) | Immutable architecture invariants, non-goals, model locks, and quality budgets |
| [`specs/openapi.yaml`](specs/openapi.yaml) | Frozen OpenAPI 3.1 schema for all 4 API endpoints |
| [`specs/prompts.md`](specs/prompts.md) | Production system prompts for multimodal extraction and poster art direction |
| [`AGENTS.md`](AGENTS.md) | Execution governance and verification commands |
| [`AGENT_LOG.md`](AGENT_LOG.md) | Append-only engineering and deployment audit log |
| [`fixtures/README.md`](fixtures/README.md) | Handwritten supplier slip test fixture plan and ledger schema |

---

## Troubleshooting

<details>
<summary><strong>The Firebase Hosting URL loads the UI, but bill analysis returns an API error</strong></summary>

Firebase Hosting Spark serves only static frontend assets (`frontend/dist`). To run live `gemini-4-hydrogen` inference, either run the unified FastAPI + React app locally on `http://localhost:8080`, deploy the full-stack app to Vercel/Render/Cloud Run, or rebuild the frontend with `VITE_API_BASE_URL=https://your-backend-url`.

</details>

<details>
<summary><strong>Poster generation returned an SVG instead of a PNG</strong></summary>

When a Google AI Studio Free Tier key hits `limit: 0` or `429` quota on `gemini-nano-banana-2.1`, `backend/gateway/gemini_client.py` intentionally fails fast (`< 1s`) to a deterministic 1080×1080 server-rendered SVG poster (`poster_source: "fallback_svg"`) so the user always gets a crisp downloadable circular.

</details>

<details>
<summary><strong>Upload rejected with HTTP 413 or 400</strong></summary>

Verify that `bill_image` is JPEG, PNG, or WEBP (`<= 10 MB`) and optional `voice_note` is MP3, WAV, OGG, M4A, or WEBM (`<= 5 MB`), per [`specs/openapi.yaml`](specs/openapi.yaml).

</details>
