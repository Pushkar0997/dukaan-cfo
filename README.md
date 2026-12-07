# DukaanCFO

**Voice & Vision Margin-Leak Agent for Neighborhood Kirana Stores**

[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini API](https://img.shields.io/badge/Gemini-4%20Hydrogen%20%2B%20Nano%20Banana%202.1-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?logo=docker&logoColor=white)](Dockerfile)

Zero-typing multimodal financial auditing for local Indian merchants. Snap a photo of a handwritten Marathi, Hindi, or English wholesale supplier slip (*parchi*), optionally record a short voice note, and get deterministic per-SKU overcharge detection, polite supplier WhatsApp pushback drafts, customer flash-sale `wa.me` links, and 1:1 retail promo posters.

[Live Frontend Demo](https://dukaan-cfo-pune.web.app) · [Architecture](#system-architecture) · [API Reference](#api-reference) · [Quickstart](#local-development) · [Deployment](#deployment)

> **Live Hosting Note:** The static React SPA is live on Firebase Hosting (Spark free tier) at **[dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app)**. The original hackathon Google Cloud Run billing credit expired after Dec 5, 2026; pair the frontend with `VITE_API_BASE_URL` or deploy the full-stack Python + React app on free tiers using [`vercel.json`](vercel.json) or [`render.yaml`](render.yaml) for live `gemini-4-hydrogen` inference.

---

## Table of Contents

- [Product Overview & Unit Economics](#product-overview--unit-economics)
- [Key Capabilities](#key-capabilities)
- [30-Second Walkthrough](#30-second-walkthrough)
- [System Architecture](#system-architecture)
- [Core Engineering Guarantees](#core-engineering-guarantees)
- [Verified Benchmarks & Quality Gates](#verified-benchmarks--quality-gates)
- [API Reference](#api-reference)
- [Repository Structure](#repository-structure)
- [Local Development](#local-development)
- [Deployment](#deployment)
- [Spec-Driven Governance](#spec-driven-governance)

---

## Product Overview & Unit Economics

India's **12M+ neighborhood kirana stores** operate on razor-thin **4%–12% net margins**. Their largest daily cash leaks happen outside traditional ERPs in two recurring moments:

1. **Silent Distributor Price Creep:** Wholesale suppliers drop handwritten Marathi/Hindi/English slips (*parchis*) during morning deliveries. An unannounced `₹10`–`₹55` per-unit hike on staples like Sunflower Oil, Toor Dal, Paneer, or Amul Butter goes unnoticed at the counter and erases the week's margin on that SKU.
2. **Perishable & Udhaar Leakage:** Milk packets, curd cups, paneer, and bread nearing end-of-day expiry sit unsold because shopkeepers lack time to type Marathi/Hinglish WhatsApp offers or design promotional flyers during peak counter hours.

### Day-1 Merchant Payback Math
- On **Sample Bill #1** (`₹5,056` wholesale order), DukaanCFO flags **`₹410`** in silent distributor overcharges on a single invoice, projecting **`₹1,640/month`** in savings across a weekly restock cycle.
- At a `₹299/month` merchant SaaS tier, the product pays for itself **5.5x on Day 1** from a single audited slip.

---

## Key Capabilities

| Capability | Description |
| :--- | :--- |
| **Multimodal Parchi + Voice Fusion** | Processes handwritten/thermal bills (`<= 10 MB`) and optional Marathi, Hindi, Hinglish, or English voice notes (`<= 5 MB`) in a single native `gemini-4-hydrogen` pass with strict Pydantic structured output. |
| **Deterministic Margin Engine** | Never trusts LLM arithmetic. Canonical + fuzzy SKU matching against a 14-SKU Pune kirana baseline computes exact `price_delta_pct`, `overcharge_inr`, `total_bill_inr`, and 4x monthly ROI in Python. |
| **Culturally Natural WhatsApp Actions** | Generates polite-but-firm supplier rate-dispute messages citing previous vs. billed rates and urgent neighborhood customer flash-sale broadcasts with URL-encoded `https://wa.me/?text=...` deep links. |
| **Resilient 1:1 Promo Poster Studio** | Generates square `1080×1080` WhatsApp flash-sale circulars via `gemini-nano-banana-2.1`, with an automatic `<1s` high-contrast server-rendered SVG fallback (`poster_source: "fallback_svg"`) if Free Tier image quota returns `429`. |
| **Zero-Login Sample Evaluation** | Includes 3 realistic Pune wholesale cash-memo fixtures (`/samples/*.png`) that execute real live backend inference with zero faked JSON. |

---

## 30-Second Walkthrough

1. **Open the workspace:** [dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app) *(or run locally / deploy on Vercel or Render for live Gemini inference)*.
2. **Select a 1-Click Live Sample Bill** (e.g., *Sample 1: Baner Kirana Bill*):
   - Submits `/samples/sample-1-baner-kirana.png` to `POST /api/v1/analyze-slip`.
   - `gemini-4-hydrogen` extracts all 5 line items; Python deterministically flags **`₹410`** in overcharges (`+14.07%` Fortune Sunflower Oil, `+14.79%` Toor Dal, `+4.91%` Amul Butter) and projects **`₹1,640/month`** in savings.
3. **Trigger one-click merchant actions:**
   - **Supplier Pushback:** Open a pre-filled WhatsApp dispute message with exact item-level rate deltas.
   - **Customer Flash Sale:** Launch a ready-to-broadcast `wa.me` offer for expiring stock.
   - **Promo Poster:** Generate and download a 1:1 WhatsApp-ready retail circular.
   - **Baseline Ledger & Audit History:** Inspect the 14 Pune baseline SKUs, session audit history, and local exports.

*(On mobile or desktop, capture any real handwritten slip via camera/upload and record a live Marathi/Hindi/Hinglish/English voice note using the built-in browser audio recorder.)*

---

## System Architecture

```mermaid
flowchart TD
    A["Merchant Mobile / Web Client<br/>React 19 + TypeScript + Tailwind v4"] -->|"Multipart Upload<br/>Bill Photo (<=10MB) + Voice Note (<=5MB)"| B["FastAPI Application Server<br/>Single-Container / Serverless API"]
    B --> C["Single Authorized Gemini Gateway<br/>backend/gateway/gemini_client.py<br/>(30s timeout, max 2 retries)"]
    C -->|"Structured JSON Extraction<br/>thinking_level=medium"| D["gemini-4-hydrogen<br/>Native Vision + Audio Fusion"]
    C -->|"1:1 Square Promo Circular<br/>(Auto SVG Fallback on 429)"| E["gemini-nano-banana-2.1<br/>WhatsApp Poster Engine"]
    D --> F["Deterministic Margin Engine<br/>backend/services/margin_engine.py"]
    G["Pune Baseline Ledger<br/>14 SKUs + Aliases + History"] --> F
    F -->|"Verified Overcharges, % Deltas,<br/>Monthly ROI & wa.me Links"| A
    E -->|"Base64 PNG / Crisp SVG"| A
```

---

## Core Engineering Guarantees

- **Zero Faked AI:** Every sample preset and user upload runs live `gemini-4-hydrogen` inference end-to-end.
- **Deterministic Financial Math Guard (`backend/services/margin_engine.py`):**
  ```python
  price_delta_pct = round(((billed - baseline) / baseline) * 100, 2)
  overcharge_inr = round(max(0.0, (billed - baseline) * quantity), 2)
  total_bill_inr = round(sum(billed * quantity), 2)
  total_leakage_detected_inr = round(sum(overcharge_inr) + expiry_risk_inr, 2)
  monthly_projected_savings_inr = round(total_leakage_detected_inr * 4, 2)
  ```
- **Single Authorized AI Gateway (`backend/gateway/gemini_client.py`):** Every model call routes through one module enforcing a `30s` deadline, bounded retries (`max_retries=2`), strict Pydantic schemas, and zero deprecated models or sampling parameters.
- **Strict Input & Secret Hygiene:** Rejects oversized or unsupported uploads before inference (`400`/`413`) and never logs or exposes `GEMINI_API_KEY` or credentials.
- **Zero-CORS Single-Container Build (`Dockerfile`):** Multi-stage build (`node:22-slim` compiles `frontend/dist`; `python:3.12-slim` serves `/health`, `/api/v1/*`, and the SPA at `/`).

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

| Gate | Status | Details |
| :--- | :--- | :--- |
| `ruff check backend/ tests/` | **PASS** | `0` lint issues; McCabe cyclomatic complexity `<= 10`; zero `# noqa` |
| `mypy backend/ --strict` | **PASS** | `0` type errors across backend modules; zero `# type: ignore` |
| `pytest tests/blackbox/ -v` | **PASS** | `10/10` contract, upload validation, deterministic math, and `wa.me` tests |
| `npm --prefix frontend run build` | **PASS** | `tsc --noEmit` (`0` errors) + Vite 6 production bundle |
| Responsive QA | **PASS** | Verified at `1440×900` (desktop) and `390×844` (mobile) with zero console errors or horizontal overflow |

---

## API Reference

Full OpenAPI 3.1 specification: [`specs/openapi.yaml`](specs/openapi.yaml)

| Method & Endpoint | Content-Type | Description | Key Limits / Responses |
| :--- | :--- | :--- | :--- |
| `GET /health` | `application/json` | Service liveness check | `200 OK` — `{"status":"ok","service":"dukaan-cfo","phase":"phase-1-live"}` |
| `GET /api/v1/ledger` | `application/json` | Pre-seeded Pune kirana baseline catalog + session history | `200 OK` — 14 baseline SKUs (with regional aliases) + audited invoices |
| `POST /api/v1/analyze-slip` | `multipart/form-data` | Native Vision + Audio slip audit | `bill_image <= 10 MB` (JPEG/PNG/WEBP), optional `voice_note <= 5 MB` (MP3/WAV/OGG/M4A/WEBM), `shop_language` (`mr`/`hi`/`en`/`hinglish`); returns `200`, `400`, `413`, `502`, `504` |
| `POST /api/v1/generate-poster` | `application/json` | 1:1 WhatsApp flash-sale poster generation | Returns Base64 PNG (`gemini-nano-banana-2.1`) or crisp `fallback_svg` with `image_data_url` |

### Quick `curl` Check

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

---

## Repository Structure

```text
dukaan-cfo/
├── api/
│   └── index.py                     # Vercel Python serverless ASGI entrypoint
├── backend/
│   ├── main.py                      # FastAPI app, 4 OpenAPI routes, static SPA mount
│   ├── schemas.py                   # Pydantic v2 API + internal Gemini extraction schemas
│   ├── requirements.txt             # Backend runtime & dev verification dependencies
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
- **Python 3.12+**
- **Node.js 20+** (Node 22 recommended)
- A **Google AI Studio** `GEMINI_API_KEY`

### Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `GEMINI_API_KEY` | Yes | — | Google AI Studio API key for `gemini-4-hydrogen` and `gemini-nano-banana-2.1` |
| `PORT` | No | `8080` | HTTP server port for FastAPI / Uvicorn |
| `GCP_PROJECT_ID` | No | — | Optional Google Cloud project identifier |
| `VITE_API_BASE_URL` | No | `""` (same origin) | Optional backend origin when hosting the React SPA separately (e.g., Firebase Hosting) |

### Setup & Run (macOS / Linux)

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=<your-ai-studio-key>

# 2. Install Python dependencies & build frontend
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build

# 3. Start unified server at http://localhost:8080
uvicorn backend.main:app --host 0.0.0.0 --port 8080
```

### Setup & Run (Windows PowerShell)

```powershell
# 1. Configure environment
Copy-Item .env.example .env
# Edit .env and set GEMINI_API_KEY=<your-ai-studio-key>

# 2. Install Python dependencies & build frontend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build

# 3. Start unified server at http://localhost:8080
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8080
```

### Run Verification Suite

```bash
# Linting & complexity (max McCabe <= 10)
ruff check backend/ tests/

# Strict static type checking
mypy backend/ --strict

# Blackbox contract & math guard tests
pytest tests/blackbox/ -v

# Frontend typecheck & production build
npm --prefix frontend run build
```

---

## Deployment

### 1. Firebase Hosting (Static SPA — Spark Free Tier)

Live at **[dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app)** via [`firebase.json`](firebase.json) and [`.firebaserc`](.firebaserc):

```bash
# Optionally point to a hosted backend before building:
# export VITE_API_BASE_URL=https://your-backend-url
npm --prefix frontend run build
npx -y firebase-tools@latest deploy --only hosting --project dukaan-cfo-pune
```

### 2. Vercel (Full-Stack Python + React — Hobby `$0`)

Configured via [`vercel.json`](vercel.json), [`api/index.py`](api/index.py), and [`requirements.txt`](requirements.txt):
1. Import the repository into Vercel.
2. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
3. Deploy — Vercel builds `frontend/dist` and routes `/health` and `/api/*` to the FastAPI ASGI entrypoint.

### 3. Render (Full-Stack Docker — Free Tier)

Configured via [`render.yaml`](render.yaml) and [`Dockerfile`](Dockerfile):
1. Create a new **Blueprint** or **Web Service** on Render linked to this repository.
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

## Spec-Driven Governance

Built using Spec-Driven Development (SDD) during **Build with Gemini: Pune Metro Edition (December 5, 2026 — Local Business & Creator Tools Track)**:

| Document | Role |
| :--- | :--- |
| [`specs/CONTRACT.md`](specs/CONTRACT.md) | Immutable architecture invariants, non-goals, model locks, and quality budgets |
| [`specs/openapi.yaml`](specs/openapi.yaml) | Frozen OpenAPI 3.1 schema for all 4 API endpoints |
| [`specs/prompts.md`](specs/prompts.md) | Production system prompts for multimodal extraction and poster art direction |
| [`AGENTS.md`](AGENTS.md) | Execution governance and verification commands |
| [`AGENT_LOG.md`](AGENT_LOG.md) | Append-only engineering and deployment audit log |
| [`fixtures/README.md`](fixtures/README.md) | Handwritten supplier slip test fixture plan and ledger schema |
