# DukaanCFO

**Voice & Vision Margin-Leak Agent for Pune's Local Merchants**  
*Build with Gemini: Pune Metro Edition — Track: Local Business and Creator Tools*

> **🚀 Live on Google Cloud Run (`asia-south1`, Mumbai) — Built on Pune Metro Pink Line (Dec 5, 2026)**  
> **Live App URL:** https://dukaan-cfo-718011761108.asia-south1.run.app  
> Real end-to-end multimodal bill & voice auditing powered by **`gemini-4-hydrogen`** (`google-genai` SDK, structured JSON output, `thinking_level="medium"`), deterministic Python financial verification, and 1:1 WhatsApp flash-sale poster creation with **`gemini-nano-banana-2.1`**.

---

## Why DukaanCFO Exists (Unit Economics)

India has **12M+ neighborhood kirana stores** operating on thin **4%–12% net margins**. Their biggest daily cash leaks do not require a complex ERP—they happen in two silent places:

1. **Silent Distributor Price Creep:** Wholesale suppliers deliver handwritten Marathi/Hindi/English slips (*parchis*) at 7 AM. A ₹6–₹20 unannounced per-unit hike on staples like Sunflower Oil, Toor Dal, Paneer, or Amul Butter goes unnoticed at the counter and wipes out the week's profit on that SKU.
2. **Perishable & Udhaar Leakage:** Milk packets, curd, paneer, and butter nearing end-of-day expiry sit unsold because shopkeepers lack time to type Marathi/Hinglish WhatsApp offers or design promo posters during rush hours.

**DukaanCFO requires zero typing.** A shopkeeper snaps a photo of the handwritten supplier slip, optionally records a 5–15 second Marathi/Hindi/Hinglish voice note, and gets:
- **Verified per-SKU overcharge detection** (exact `price_delta_pct`, rupees lost today, and 4x projected monthly savings computed deterministically in Python).
- **Polite, culturally natural supplier pushback** WhatsApp text + deep link (`https://wa.me/?text=...`) citing previous baseline vs billed rates.
- **Customer flash-sale WhatsApp broadcast** + 1-click **1:1 WhatsApp Promo Poster** (`gemini-nano-banana-2.1` with automatic crisp SVG fallback if image quota is exhausted).
- **1-Click Live Sample Bills Bar** for 30-second mobile/stage judging — loads real Pune kirana cash-memo PNGs and executes live `gemini-4-hydrogen` inference with zero faked responses.

---

## Architecture (Single-Container Cloud Run)

```text
  [Handwritten Parchi Photo] + [Optional Marathi/Hinglish Voice Note]
                                  │
                                  ▼
         Single-Container Google Cloud Run (FastAPI + Vite/React)
                                  │
             ┌────────────────────┴────────────────────┐
             ▼                                         ▼
    gemini-4-hydrogen                       gemini-nano-banana-2.1
  (Native Vision + Audio                  (1:1 WhatsApp Flash-Sale
   Structured JSON Output,                 Marathi/Hinglish Poster,
   thinking_level="medium")                1K 1:1 with SVG fallback)
             │                                         │
             ▼                                         │
  Deterministic Python Margin Engine                   │
  (Fuzzy/canonical SKU match against                   │
   14-SKU Pune baseline ledger; computes               │
   % delta, ₹ overcharge, monthly ROI)                 │
             │                                         │
             └────────────────────┬────────────────────┘
                                  ▼
     Verified Margin Alerts + Supplier Pushback + wa.me Deep Links + Poster
```

- **Zero CORS & Fast 5G Deploys:** FastAPI serves `/health` and `/api/v1/*` and mounts the compiled Vite/React + Tailwind v4 static bundle (`frontend/dist`) directly at `/`. `.dockerignore` excludes `.venv/` and `frontend/node_modules/` while packaging pre-built `frontend/dist/`.
- **Single Gemini Gateway:** Every AI call routes strictly through [`backend/gateway/gemini_client.py`](backend/gateway/gemini_client.py) with a hard `30s` timeout and max `2` bounded retries with backoff.
- **Deterministic Financial Math:** [`backend/services/margin_engine.py`](backend/services/margin_engine.py) never trusts LLM arithmetic—all rupee overcharges, percentage deltas, totals, and WhatsApp URL encodings are calculated in Python.

---

## Run Locally (Windows PowerShell)

1. Copy `.env.example` to `.env` and add your Google AI Studio `GEMINI_API_KEY`:
   ```powershell
   Copy-Item .env.example .env
   # Edit .env and set GEMINI_API_KEY=<your-key>
   ```
2. Install dependencies & build frontend:
   ```powershell
   .\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
   npm --prefix frontend install
   npm --prefix frontend run build
   ```
3. Run the unified single-container app at `http://localhost:8080`:
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8080
   ```

## Verification Suite

```powershell
.\.venv\Scripts\python.exe -m ruff check backend/ tests/
.\.venv\Scripts\python.exe -m mypy backend/ --strict
.\.venv\Scripts\python.exe -m pytest tests/blackbox/ -v
npm --prefix frontend run build
```

## Deploy to Google Cloud Run (Mumbai `asia-south1`)

```powershell
$key = (Get-Content .env | Where-Object { $_ -match '^GEMINI_API_KEY=' }) -replace '^GEMINI_API_KEY=', ''
gcloud run deploy dukaan-cfo `
  --source . `
  --region asia-south1 `
  --allow-unauthenticated `
  --memory 512Mi `
  --set-env-vars "GEMINI_API_KEY=$key"
```

---

## Frozen Specs & Governance

| Artifact | Purpose |
| :--- | :--- |
| [`specs/CONTRACT.md`](specs/CONTRACT.md) | Immutable invariants, explicit non-goals, model locks (`gemini-4-hydrogen` & `gemini-nano-banana-2.1`), and quality budgets (`ruff` complexity `<= 10`, `mypy --strict`). |
| [`specs/openapi.yaml`](specs/openapi.yaml) | Frozen OpenAPI 3.1 contract for `/health`, `/api/v1/ledger`, `/api/v1/analyze-slip`, and `/api/v1/generate-poster`. |
| [`specs/prompts.md`](specs/prompts.md) | Production system prompt for multilingual *parchi* + voice fusion and visual art-direction prompt for WhatsApp posters. |
| [`AGENTS.md`](AGENTS.md) | Execution governance and fast PowerShell verification commands. |
| [`AGENT_LOG.md`](AGENT_LOG.md) | Append-only sprint execution log. |
