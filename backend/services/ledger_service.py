import json
from functools import lru_cache
from pathlib import Path

from backend.models import LedgerResponse

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_LEDGER_PATH = REPO_ROOT / "fixtures" / "baseline_ledger.json"


@lru_cache(maxsize=1)
def get_baseline_ledger() -> LedgerResponse:
    """Load and validate the pre-seeded Pune kirana baseline ledger."""
    raw_text = DEFAULT_LEDGER_PATH.read_text(encoding="utf-8")
    data = json.loads(raw_text)
    return LedgerResponse.model_validate(data)
