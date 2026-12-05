from fastapi.testclient import TestClient

from backend.main import MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, app

client = TestClient(app)


def test_ledger_contract() -> None:
    response = client.get("/api/v1/ledger")
    assert response.status_code == 200
    body = response.json()
    assert body["currency"] == "INR"
    assert body["city"] == "Pune"
    assert len(body["baseline_skus"]) >= 5
    assert len(body["historical_invoices"]) >= 1


def test_analyze_slip_rejects_invalid_mime() -> None:
    response = client.post(
        "/api/v1/analyze-slip",
        files={"bill_image": ("notes.txt", b"not an image", "text/plain")},
        data={"shop_language": "hinglish"},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "UNSUPPORTED_MEDIA_TYPE"


def test_analyze_slip_rejects_oversized_image() -> None:
    oversized = b"\xff\xd8\xff" + (b"0" * MAX_IMAGE_BYTES)
    response = client.post(
        "/api/v1/analyze-slip",
        files={"bill_image": ("huge.jpg", oversized, "image/jpeg")},
        data={"shop_language": "mr"},
    )
    assert response.status_code == 413
    assert response.json()["error_code"] == "PAYLOAD_TOO_LARGE"


def test_analyze_slip_rejects_oversized_audio() -> None:
    valid_img = b"\xff\xd8\xff\xe0test"
    oversized_audio = b"0" * (MAX_AUDIO_BYTES + 1)
    response = client.post(
        "/api/v1/analyze-slip",
        files={
            "bill_image": ("slip.jpg", valid_img, "image/jpeg"),
            "voice_note": ("voice.mp3", oversized_audio, "audio/mpeg"),
        },
        data={"shop_language": "hinglish"},
    )
    assert response.status_code == 413
    assert response.json()["error_code"] == "PAYLOAD_TOO_LARGE"


def test_analyze_slip_rejects_invalid_language() -> None:
    response = client.post(
        "/api/v1/analyze-slip",
        files={"bill_image": ("slip.jpg", b"\xff\xd8\xff\xe0test", "image/jpeg")},
        data={"shop_language": "fr"},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "INVALID_LANGUAGE"


def test_generate_poster_rejects_empty_items() -> None:
    response = client.post(
        "/api/v1/generate-poster",
        json={
            "offer_headline": "Evening Flash Sale",
            "items": [],
            "language": "hinglish",
            "shop_name": "Shree Ganesh Kirana",
        },
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "INVALID_REQUEST"
