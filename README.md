# DukaanCFO

**Voice & Vision Margin-Leak Agent for Pune's Local Merchants**  
*Build with Gemini: Pune Metro Edition — Track: Local Business and Creator Tools*

> **🚧 Phase 0: Architecture & Spec Freeze — Live prototype will be built on Dec 5, 2026 aboard Pune Metro Pink Line per hackathon rules.**  
> This repository intentionally contains only frozen architecture contracts, OpenAPI 3.1 schemas, prompt specifications, and a minimal `GET /health` Cloud Run dry-run stub. Zero application logic is pre-written.

---

## Why DukaanCFO Exists (Unit Economics)

India has **12M+ neighborhood kirana stores** operating on thin **4%–12% net margins**. Their biggest daily cash leaks do not require a complex ERP—they happen in two silent places:

1. **Silent Distributor Price Creep:** Wholesale suppliers deliver handwritten Marathi/Hindi/English slips (*parchis*) at 7 AM. A ₹6–₹15 unannounced per-unit hike on staples like Sunflower Oil, Toor Dal, or Amul Butter goes unnoticed at the counter and quietly wipes out the week's profit on that SKU.
2. **Perishable & Udhaar Leakage:** Milk packets, curd, paneer, and bread nearing end-of-day expiry sit unsold because shopkeepers lack time to type Marathi/Hinglish WhatsApp offers or design promo posters during rush hours.

**DukaanCFO requires zero typing.** A shopkeeper snaps a photo of the handwritten supplier slip, optionally records a 10-second Marathi/Hinglish voice note, and gets:
- Verified per-SKU overcharge detection (rupees lost today + projected monthly impact).
- A polite, culturally natural Marathi/Hinglish WhatsApp pushback message to the distributor.
- A ready-to-send customer flash-sale WhatsApp deep link (`wa.me`) and one-click promo poster for expiring stock.

---

## Architecture (Single-Container Cloud Run)

Designed for a 2-hour live sprint on patchy train 5G and sub-second mobile usage:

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
   Structured JSON Output)                 Marathi/Hinglish Poster)
             │                                         │
             ▼                                         │
  Deterministic Python Math Guard                      │
  (Verifies % delta, ₹ overcharge,                     │
   and monthly savings — never                         │
   trusts raw LLM arithmetic)                          │
             │                                         │
             └────────────────────┬────────────────────┘
                                  ▼
     Verified Margin Alerts + Supplier Pushback + wa.me Deep Link + Poster
```

- **Zero CORS & One-Command Deploy:** FastAPI serves `/api/v1/*` and mounts the compiled Vite/React + Tailwind static bundle (`frontend/dist`) at `/`.
- **Single Gemini Gateway:** All model calls route through `backend/gateway/gemini_client.py` with a hard `30s` timeout and max `2` bounded retries.
- **Deterministic Financial Integrity:** `gemini-4-hydrogen` handles messy multilingual handwriting and audio intent; Python deterministically verifies every rupee and percentage calculation.

---

## Engineering Rigor & Frozen Specs

Review our pre-hackathon contracts before the Dec 5 live build:

| Artifact | Purpose |
| :--- | :--- |
| [`specs/CONTRACT.md`](specs/CONTRACT.md) | Immutable invariants, explicit non-goals, model locks (`gemini-4-hydrogen` & `gemini-nano-banana-2.1`), and quality budgets (`ruff` complexity `<= 10`, `mypy --strict`). |
| [`specs/openapi.yaml`](specs/openapi.yaml) | Frozen OpenAPI 3.1 contract for `/health`, `/api/v1/ledger`, `/api/v1/analyze-slip`, and `/api/v1/generate-poster`. |
| [`specs/prompts.md`](specs/prompts.md) | Production system prompt for multilingual *parchi* + voice fusion and visual art-direction prompt for WhatsApp posters. |
| [`AGENTS.md`](AGENTS.md) | Execution governance and fast PowerShell verification commands for the Dec 5 sprint. |
| [`fixtures/README.md`](fixtures/README.md) | Plan for Dec 4 non-code test assets (3 handwritten bill photos + Pune kirana baseline ledger schema). |

---

## Local Pre-Flight (Phase 0 Health Dry-Run)

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m ruff check backend/ tests/
.\.venv\Scripts\python.exe -m mypy backend/ --strict
.\.venv\Scripts\python.exe -m pytest tests/blackbox/ -v
```
