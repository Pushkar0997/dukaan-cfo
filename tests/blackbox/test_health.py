from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health_contract() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "dukaan-cfo",
        "phase": "phase-1-live",
    }


def test_spa_and_sample_assets_served() -> None:
    root = client.get("/")
    assert root.status_code == 200
    assert "DukaanCFO" in root.text

    sample = client.get("/samples/sample-1-baner-kirana.png")
    assert sample.status_code == 200
    assert sample.headers["content-type"] == "image/png"
    assert sample.content.startswith(b"\x89PNG")
