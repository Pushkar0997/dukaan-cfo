# AGENTS.md — DukaanCFO Execution Governance

This repository uses Spec-Driven Development (SDD) optimized for a high-velocity 2-hour sprint aboard the Pune Metro on **December 5, 2026**.

## 1. Mandatory Read Order (Before Editing Any Code)
Every session or contributor MUST read these files in exact order before touching `backend/` or `frontend/`:
1. `specs/CONTRACT.md` — Immutable invariants, non-goals, model rules, and quality budgets.
2. `specs/openapi.yaml` — Frozen HTTP request/response schemas for all 4 endpoints.
3. `specs/prompts.md` — Production prompts for `gemini-4-hydrogen` and `gemini-nano-banana-2.1`.
4. Last 10 entries of `AGENT_LOG.md` — Current sprint state and recent decisions.

## 2. Fast Local Verification Commands (Windows PowerShell)
Always run inside the repo root (`D:\Coding_Work\Hackathons\dukaan-cfo`) using the project virtual environment (`.venv`):

```powershell
# Lint & complexity check (max complexity <= 10)
.\.venv\Scripts\python.exe -m ruff check backend/ tests/

# Strict static type check
.\.venv\Scripts\python.exe -m mypy backend/ --strict

# Blackbox contract tests
.\.venv\Scripts\python.exe -m pytest tests/blackbox/ -v

# Frontend typecheck & production build (on Dec 5)
npm --prefix frontend run build
```

**Local Hardware Note:** Host is a 7.77 GB RAM, 2-core Windows laptop. Always invoke `python` (via `.venv`), cap test parallelism (`-n` off or `<= 2`), and deploy Cloud Run remotely via `gcloud run deploy --source .` rather than heavy local container builds when on battery/train.

## 3. Hard Prohibitions
- **Never modify `specs/CONTRACT.md`** without explicit approval from Pushkar Kumar.
- **Never commit `.env`, API keys, or GCP credential files.** Check `git status` before every commit.
- **Never fake multimodal extraction** or return hardcoded mock responses in `/api/v1/analyze-slip` or `/api/v1/generate-poster`.
- **Never use banned models or legacy params:** No `gemini-2.5-*`, no `temperature`, `top_p`, `top_k`, or `thinking_budget`.
- **Never bypass quality gates:** No `# noqa`, `# type: ignore`, or `@ts-ignore`.
- **Sole Authorship:** All git commits and docs are authored solely by Pushkar Kumar. Never add `Co-Authored-By:` or AI attribution trailers.

## 4. Dec 5 Sprint Execution Protocol
1. Build `backend/gateway/gemini_client.py` first (single gateway, 30s timeout, max 2 retries).
2. Build `backend/services/math_guard.py` (deterministic rupee/percentage math verification) and unit tests.
3. Implement `/api/v1/ledger`, `/api/v1/analyze-slip`, and `/api/v1/generate-poster` matching `specs/openapi.yaml`.
4. Build the mobile-first Vite/React + Tailwind UI in `frontend/` and mount `frontend/dist` from FastAPI at `/`.
5. Run all verification commands, log progress in `AGENT_LOG.md`, and deploy with `gcloud run deploy --source .`.
