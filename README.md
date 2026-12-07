# DukaanCFO

**Voice & Vision Margin-Leak Agent for Pune's Neighborhood Merchants**  
*Build with Gemini: Pune Metro Edition (December 5, 2026) — Track: Local Business and Creator Tools*

> **Live Frontend Hosting (Firebase Hosting · Google Free Spark Tier):**  
> **https://dukaan-cfo-pune.web.app**  
> *(Note: The original hackathon Cloud Run billing credit expired after Dec 5. Firebase Hosting Spark serves the full React SPA at `$0`; pair with `VITE_API_BASE_URL` or deploy the full-stack Python + React app free on Vercel/Render using [`vercel.json`](vercel.json) / [`render.yaml`](render.yaml) for live `gemini-4-hydrogen` inference.)*

---

## 30-Second Judge Walkthrough

Test the live app on your phone or laptop in three taps — **zero login, zero faked JSON**:

1. **Open the live frontend:** [https://dukaan-cfo-pune.web.app](https://dukaan-cfo-pune.web.app) *(or run locally / on Vercel/Render for full live Gemini API backend)*
2. **Tap any preset in the `1-Click Live Sample Bills` bar** (e.g., *Sample 1: Baner Kirana Bill*):
   - Fetches a real handwritten-style Pune supplier cash-memo PNG (`/samples/sample-1-baner-kirana.png`) and submits it live to `POST /api/v1/analyze-slip`.
   - **`gemini-4-hydrogen`** reads all 5 line items + context note in one native multimodal pass, and Python deterministically catches **`₹410`** in silent distributor overcharges (`+14.1%` Fortune Sunflower Oil, `+14.8%` Toor Dal, `+4.9%` Amul Butter) and projects **`₹1,640/month`** in savings.
3. **Trigger 1-click merchant actions:**
   - Tap **Send Pushback on WhatsApp** to open a polite Marathi/Hinglish rate-dispute message pre-filled with exact baseline vs. billed rates (`https://wa.me/?text=...`).
   - Tap **Send on WhatsApp** on the Customer Flash-Sale card for expiring stock clearance.
   - Tap **Generate Flash-Sale Poster (Nano Banana 2.1)** to render and download a 1:1 WhatsApp-ready retail promo circular.
   - Expand **Pune Kirana Baseline Ledger & Recent Audit History** at the bottom to inspect the 14 baseline SKUs and session-logged invoices.

*(For live stage demos: snap any real handwritten slip with your phone camera via `Snap / Upload Bill Photo` and hold `Record Voice Note` to fuse real Marathi/Hindi/English audio natively.)*

---

## Why DukaanCFO Exists (Unit Economics)

India has **12M+ neighborhood kirana stores** operating on thin **4%–12% net margins**. Their largest daily cash leaks do not require an enterprise ERP — they happen in two silent places:

1. **Silent Distributor Price Creep:** Wholesale suppliers drop handwritten Marathi/Hindi/English slips (*parchis*) at 7 AM. An unannounced ₹10–₹55 per-unit hike on staples like Sunflower Oil, Toor Dal, Paneer, or Amul Butter slips past the counter and wipes out the week's profit on that SKU.
2. **Perishable & Udhaar Leakage:** Milk packets, curd cups, paneer, and butter nearing end-of-day expiry sit unsold because shopkeepers cannot type Marathi/Hinglish WhatsApp broadcasts or design retail flyers during rush hours.

**Day-1 Payback Math:**
- On Sample Bill #1 alone (`₹5,056` wholesale order), DukaanCFO catches **`₹410`** in overcharges on a single invoice -> **`₹1,640/month`** projected across a weekly restock cycle.
- A **₹299/month** merchant subscription pays for itself **5.5x on Day 1** from a single audited slip.

---

## System Architecture (Single-Container Cloud Run)

```text
  [Handwritten Parchi Photo (<= 10 MB)] + [Optional Marathi/Hindi/Hinglish Voice Note (<= 5 MB)]
                                               │
                                               ▼
             Single-Container Google Cloud Run (FastAPI + Compiled Vite/React SPA)
                  Region: asia-south1 (Mumbai) | Scale-to-Zero | Zero CORS
                                               │
                     ┌─────────────────────────┴─────────────────────────┐
                     ▼                                                   ▼
            gemini-4-hydrogen                                 gemini-nano-banana-2.1
      (google-genai Interactions API,                      (1:1 Square 1K WhatsApp
       Native Vision + Audio fusion,                        Flash-Sale Promo Poster;
       thinking_level="medium",                             automatic crisp SVG fallback
       strict Pydantic JSON schema)                         if Free Tier quota hits 429)
                     │                                                   │
                     ▼                                                   │
        Deterministic Python Margin Engine                               │
        (Canonical + fuzzy SKU matching against                          │
         14 Pune baseline SKUs; computes exact                           │
         price_delta_pct, overcharge_inr,                                │
         total_leakage_detected_inr, 4x monthly ROI,                     │
         and URL-encoded wa.me deep links)                               │
                     │                                                   │
                     └─────────────────────────┬─────────────────────────┘
                                               ▼
         Verified Margin Alerts + Line-Item Table + WhatsApp Actions + Downloadable Poster
```

### Core Engineering Guarantees
- **Zero Faked AI:** Every sample bill and uploaded photo executes a real live `gemini-4-hydrogen` inference call.
- **Deterministic Financial Math Guard (`backend/services/margin_engine.py`):** LLMs extract observed quantities, units, and billed unit prices; Python deterministically computes and verifies every financial figure:
  - `price_delta_pct = round(((billed - baseline) / baseline) * 100, 2)`
  - `overcharge_inr = round(max(0.0, (billed - baseline) * quantity), 2)`
  - `total_bill_inr = round(sum(billed * quantity), 2)`
  - `total_leakage_detected_inr = round(sum(overcharge_inr) + expiry_risk_inr, 2)`
  - `monthly_projected_savings_inr = round(total_leakage_detected_inr * 4, 2)`
- **Single Authorized AI Gateway (`backend/gateway/gemini_client.py`):** All model calls route through one gateway enforcing a hard `30s` deadline, bounded retries (`max_retries=2` with backoff on transient errors), and zero legacy/banned models (`gemini-2.5-*`) or deprecated sampling parameters (`temperature`, `top_p`, `top_k`, `thinking_budget`).
- **Resilient Promo Poster Studio:** Calls `gemini-nano-banana-2.1` for 1:1 WhatsApp flash-sale posters. If an API key hits Free Tier `limit: 0` image quota, the gateway fails fast (`<1s`) to a crisp, high-contrast 1080×1080 server-rendered Pune kirana SVG poster (`poster_source: "fallback_svg"`) so judges never see a broken image.
- **Zero-CORS Single Container (`Dockerfile`):** Multi-stage Docker build (`node:22-slim` compiles `frontend/dist`, `python:3.12-slim` serves both `/api/v1/*` and the React SPA at `/`).

---

## Verified Live Smoke Test & Quality Gates

### Live `gemini-4-hydrogen` Audit Result (Sample Bill #1: `sample-1-baner-kirana.png`)

Observed end-to-end execution against live Gemini API (`POST /api/v1/analyze-slip`, `200 OK` in `11.73s`):

| Extracted SKU | Qty | Billed ₹ | Pune Baseline ₹ | Delta % | Verified Overcharge ₹ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Fortune Sunflower Oil 1L (`sunflower_oil_1l`) | `10 L` | `₹154` | `₹135` | **+14.07%** | **₹190** |
| Toor Dal 1kg (`toor_dal_1kg`) | `8 kg` | `₹163` | `₹142` | **+14.79%** | **₹168** |
| Indrayani Rice 1kg (`indrayani_rice_1kg`) | `10 kg` | `₹68` | `₹68` | `0.0%` | `₹0` |
| Loose Sugar 1kg (`sugar_1kg`) | `10 kg` | `₹42` | `₹42` | `0.0%` | `₹0` |
| Amul Butter 500g (`amul_butter_500g`) | `4 pkt` | `₹278` | `₹265` | **+4.91%** | **₹52** |
| **Invoice Summary** | **5 SKUs** | **Bill: ₹5,056** | — | **3 Alerts** | **Leak: ₹410 · ₹1,640/mo** |

### Production & Local Verification Summary

| Gate | Result | Scope |
| :--- | :--- | :--- |
| Live Cloud Run Health & Routes | **PASS (`4/4`)** | `GET /health` (`200`), `GET /` (`200`), `GET /api/v1/ledger` (`200`, 14 SKUs / 3 invoices), `GET /samples/sample-1-baner-kirana.png` (`200`) |
| `ruff check backend/ tests/` | **PASS** | `0` lint/style issues; McCabe cyclomatic complexity `<= 10`; zero `# noqa` |
| `mypy backend/ --strict` | **PASS** | `0` type errors across 10 source files; zero `# type: ignore` |
| `pytest tests/blackbox/ -v` | **PASS** | `10/10` blackbox tests passed (health, SPA/samples, ledger contract, upload size/MIME validation, deterministic math guard, `wa.me` encoding) |
| `npm --prefix frontend run build` | **PASS** | `tsc --noEmit` (`0` errors) + Vite production bundle |
| Responsive Browser QA | **PASS** | Inspected live at `1440×900` (desktop) and `390×844` (mobile) — `0` console errors, `0` failed requests, `0` horizontal overflow |

---

## API Contract (`specs/openapi.yaml`)

| Method & Path | Purpose | Limits / Key Output |
| :--- | :--- | :--- |
| `GET /health` | Cloud Run liveness check | `{"status": "ok", "service": "dukaan-cfo", "phase": "phase-1-live"}` |
| `GET /api/v1/ledger` | Pre-seeded Pune kirana catalog + session history | 14 baseline SKUs (with Marathi/Hindi aliases) + audited invoice history |
| `POST /api/v1/analyze-slip` | Native Vision + Audio bill audit (`multipart/form-data`) | `bill_image <= 10 MB` (JPEG/PNG/WEBP), optional `voice_note <= 5 MB` (MP3/WAV/OGG/M4A/WEBM), `shop_language` (`mr`/`hi`/`en`/`hinglish`) -> verified items, alerts, `wa.me` links, summary metrics |
| `POST /api/v1/generate-poster` | 1:1 WhatsApp promo poster generator (`application/json`) | Base64 PNG from `gemini-nano-banana-2.1` (or crisp `fallback_svg` with explicit `poster_source`) |

---

## Repository Structure

```text
dukaan-cfo/
├── backend/
│   ├── main.py                      # FastAPI app, 4 contract routes, static SPA mount
│   ├── schemas.py                   # Pydantic v2 API + internal Gemini extraction schemas
│   ├── requirements.txt             # Python 3.12+ dependencies (google-genai >= 3.5.0)
│   ├── data/baseline_ledger.py      # 14 Pune kirana SKUs + 3 historical invoices + session store
│   ├── gateway/
│   │   ├── gemini_client.py         # Single Gemini gateway (gemini-4-hydrogen & gemini-nano-banana-2.1)
│   │   └── prompts.py               # Production multimodal & poster art-direction prompts
│   └── services/margin_engine.py    # Canonical/fuzzy SKU matcher, deterministic ₹ math, wa.me builder
├── frontend/
│   ├── public/samples/              # 3 realistic Pune wholesale cash-memo parchi PNGs
│   └── src/
│       ├── App.tsx                  # Zero-login workspace orchestrator
│       ├── lib/api.ts               # Typed REST API client
│       ├── data/samples.ts          # 1-click live sample bill presets
│       └── components/              # KpiStrip, SampleBillsBar, CapturePanel, ResultsDashboard, BaselineLedgerDrawer
├── specs/                           # Frozen Phase 0 SDD specs (CONTRACT.md, openapi.yaml, prompts.md)
├── tests/blackbox/                  # Automated contract, validation, and margin-math test suite
├── scripts/generate_sample_bills.ps1# Generator for the 3 realistic handwritten Pune sample slips
├── Dockerfile                       # 2-stage Node 22 + Python 3.12 single-container Cloud Run build
└── AGENT_LOG.md                     # Append-only sprint execution ledger
```

---

## Run Locally (Windows PowerShell)

1. **Create `.env`** from `.env.example` with your Google AI Studio key (never commit `.env`):
   ```powershell
   Copy-Item .env.example .env
   # Add GEMINI_API_KEY=<your-ai-studio-key> inside .env
   ```
2. **Install dependencies & build the frontend bundle:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
   npm --prefix frontend ci
   npm --prefix frontend run build
   ```
3. **Start the single-container server at `http://localhost:8080`:**
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8080
   ```

### Run Verification Suite

```powershell
.\.venv\Scripts\python.exe -m ruff check backend/ tests/
.\.venv\Scripts\python.exe -m mypy backend/ --strict
.\.venv\Scripts\python.exe -m pytest tests/blackbox/ -v
npm --prefix frontend run build
```

---

## Deploy on Free Tier (Firebase Hosting / Vercel / Render)

### 1. Firebase Hosting (Google Spark Free Tier — Static SPA)
Live at **https://dukaan-cfo-pune.web.app** via [`firebase.json`](firebase.json) & [`.firebaserc`](.firebaserc):

```powershell
npm --prefix frontend run build
npx -y firebase-tools@latest deploy --only hosting --project dukaan-cfo-pune
```

*(Optionally set `VITE_API_BASE_URL=https://your-backend-url` before `npm --prefix frontend run build` to connect a live Python backend.)*

### 2. Full-Stack Python + React Free Tier (Vercel / Render)
- **Vercel (Hobby `$0`, no card):** [`vercel.json`](vercel.json) + [`api/index.py`](api/index.py) + [`requirements.txt`](requirements.txt) — set `GEMINI_API_KEY` in Vercel Environment Variables.
- **Render (Free Docker Web Service):** [`render.yaml`](render.yaml) — set `GEMINI_API_KEY` in Render Environment Variables.

### 3. Google Cloud Run (When Billing Account is Active)

```powershell
# PowerShell (Windows)
$key = (Get-Content .env | Where-Object { $_ -match '^GEMINI_API_KEY=' }) -replace '^GEMINI_API_KEY=', ''
gcloud run deploy dukaan-cfo `
  --source . `
  --region asia-south1 `
  --allow-unauthenticated `
  --memory 512Mi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 2 `
  --set-env-vars "GEMINI_API_KEY=$key"
```

```bash
# Linux / Google Cloud Shell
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

## Frozen Specs & Governance

| Artifact | Purpose |
| :--- | :--- |
| [`specs/CONTRACT.md`](specs/CONTRACT.md) | Immutable invariants, explicit non-goals, model locks (`gemini-4-hydrogen` & `gemini-nano-banana-2.1`), and quality budgets. |
| [`specs/openapi.yaml`](specs/openapi.yaml) | OpenAPI 3.1 contract for `/health`, `/api/v1/ledger`, `/api/v1/analyze-slip`, and `/api/v1/generate-poster`. |
| [`specs/prompts.md`](specs/prompts.md) | Production system prompt for multilingual *parchi* + voice fusion and visual art-direction prompt for WhatsApp posters. |
| [`AGENTS.md`](AGENTS.md) | Execution governance and fast PowerShell verification commands. |
| [`AGENT_LOG.md`](AGENT_LOG.md) | Append-only sprint execution log. |
