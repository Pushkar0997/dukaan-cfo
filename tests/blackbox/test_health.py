from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health_contract() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "dukaan-cfo",
        "phase": "phase-0-dry-run",
    }
