from fastapi.testclient import TestClient

from backend.main import MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, app

client = TestClient(app)


def test_ledger_contract() -> None:
    response = client.get("/api/v1/ledger")
    assert response.status_code == 200
    body = response.json()
    assert body["city"] == "Pune"
    assert body["currency"] == "INR"
    assert len(body["baseline_skus"]) >= 12
    assert len(body["historical_invoices"]) >= 3

    first_sku = body["baseline_skus"][0]
    for field in (
        "canonical_sku_id",
        "display_name",
        "aliases",
        "unit",
        "baseline_unit_price_inr",
        "category",
    ):
        assert field in first_sku


def test_analyze_slip_rejects_missing_file() -> None:
    response = client.post("/api/v1/analyze-slip", data={"shop_language": "hinglish"})
    assert response.status_code == 422


def test_analyze_slip_rejects_unsupported_image_mime() -> None:
    response = client.post(
        "/api/v1/analyze-slip",
        files={"bill_image": ("slip.txt", b"hello world", "text/plain")},
        data={"shop_language": "hinglish"},
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error_code"] == "INVALID_BILL_IMAGE_TYPE"


def test_analyze_slip_rejects_oversized_image() -> None:
    oversized = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (MAX_IMAGE_BYTES + 1))
    response = client.post(
        "/api/v1/analyze-slip",
        files={"bill_image": ("huge.png", oversized, "image/png")},
        data={"shop_language": "mr"},
    )
    assert response.status_code == 413
    assert response.json()["error_code"] == "BILL_IMAGE_TOO_LARGE"


def test_analyze_slip_rejects_oversized_audio() -> None:
    valid_png_stub = b"\x89PNG\r\n\x1a\n" + (b"\x00" * 64)
    oversized_audio = b"\x00" * (MAX_AUDIO_BYTES + 1)
    response = client.post(
        "/api/v1/analyze-slip",
        files={
            "bill_image": ("slip.png", valid_png_stub, "image/png"),
            "voice_note": ("voice.webm", oversized_audio, "audio/webm"),
        },
        data={"shop_language": "hinglish"},
    )
    assert response.status_code == 413
    assert response.json()["error_code"] == "VOICE_NOTE_TOO_LARGE"


def test_generate_poster_validation_error() -> None:
    response = client.post(
        "/api/v1/generate-poster",
        json={
            "offer_headline": "Hi",
            "items": [],
            "language": "hinglish",
            "shop_name": "Shree Ganesh Kirana",
        },
    )
    assert response.status_code == 422
