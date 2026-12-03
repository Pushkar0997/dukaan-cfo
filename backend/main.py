from fastapi import FastAPI

app = FastAPI(title="DukaanCFO", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "dukaan-cfo",
        "phase": "phase-0-dry-run",
    }
