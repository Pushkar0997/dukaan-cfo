from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.gateway.gemini_client import (
    GeminiGateway,
    GeminiTimeoutError,
    GeminiUpstreamError,
)
from backend.models import (
    AnalyzeSlipResponse,
    ErrorResponse,
    GeneratePosterRequest,
    GeneratePosterResponse,
    HealthResponse,
    LedgerResponse,
    ShopLanguage,
)
from backend.services.ledger_service import get_baseline_ledger
from backend.services.math_guard import verify_and_assemble_analysis

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_AUDIO_BYTES = 5 * 1024 * 1024

ALLOWED_IMAGE_MIMES = frozenset({"image/jpeg", "image/png", "image/webp"})
ALLOWED_AUDIO_MIMES = frozenset(
    {
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/ogg",
        "audio/mp4",
        "audio/m4a",
        "audio/x-m4a",
        "audio/webm",
    }
)
LANGUAGE_MAP: dict[str, ShopLanguage] = {
    "mr": "mr",
    "hi": "hi",
    "en": "en",
    "hinglish": "hinglish",
}

REPO_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIST_DIR = REPO_ROOT / "frontend" / "dist"

app = FastAPI(title="DukaanCFO", version="0.1.0")
gateway = GeminiGateway()


def _error_response(status_code: int, error_code: str, message: str) -> JSONResponse:
    payload = ErrorResponse(error_code=error_code, message=message)
    return JSONResponse(status_code=status_code, content=payload.model_dump())


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    first_error = exc.errors()[0] if exc.errors() else {"msg": "Invalid request payload."}
    return _error_response(
        status_code=400,
        error_code="INVALID_REQUEST",
        message=str(first_error.get("msg", "Invalid request payload.")),
    )


async def _read_and_validate_upload(
    upload: UploadFile,
    allowed_mimes: frozenset[str],
    max_bytes: int,
    label: str,
) -> tuple[bytes, str] | JSONResponse:
    mime_type = (upload.content_type or "").split(";")[0].strip().lower()
    if mime_type not in allowed_mimes:
        return _error_response(
            status_code=400,
            error_code="UNSUPPORTED_MEDIA_TYPE",
            message=f"Unsupported {label} format: {mime_type or 'unknown'}.",
        )
    data = await upload.read()
    if not data:
        return _error_response(
            status_code=400,
            error_code="EMPTY_FILE",
            message=f"Uploaded {label} file is empty.",
        )
    if len(data) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        return _error_response(
            status_code=413,
            error_code="PAYLOAD_TOO_LARGE",
            message=f"Uploaded {label} exceeds {limit_mb} MB limit.",
        )
    return data, mime_type


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="dukaan-cfo", phase="live-v1")


@app.get("/api/v1/ledger", response_model=LedgerResponse)
def get_ledger() -> LedgerResponse:
    return get_baseline_ledger()


@app.post(
    "/api/v1/analyze-slip",
    response_model=AnalyzeSlipResponse,
    responses={
        400: {"model": ErrorResponse},
        413: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        504: {"model": ErrorResponse},
    },
)
async def analyze_slip(
    bill_image: Annotated[UploadFile, File(...)],
    voice_note: Annotated[UploadFile | None, File()] = None,
    shop_language: Annotated[str, Form()] = "hinglish",
) -> AnalyzeSlipResponse | JSONResponse:
    validated_language = LANGUAGE_MAP.get(shop_language)
    if validated_language is None:
        return _error_response(
            status_code=400,
            error_code="INVALID_LANGUAGE",
            message="shop_language must be one of: mr, hi, en, hinglish.",
        )

    image_result = await _read_and_validate_upload(
        bill_image, ALLOWED_IMAGE_MIMES, MAX_IMAGE_BYTES, "bill_image"
    )
    if isinstance(image_result, JSONResponse):
        return image_result
    image_bytes, image_mime = image_result

    voice_bytes: bytes | None = None
    voice_mime: str | None = None
    if voice_note is not None and voice_note.filename:
        voice_result = await _read_and_validate_upload(
            voice_note, ALLOWED_AUDIO_MIMES, MAX_AUDIO_BYTES, "voice_note"
        )
        if isinstance(voice_result, JSONResponse):
            return voice_result
        voice_bytes, voice_mime = voice_result

    ledger = get_baseline_ledger()
    try:
        raw_extraction = await gateway.analyze_slip(
            bill_image_bytes=image_bytes,
            bill_mime_type=image_mime,
            baseline_skus=ledger.baseline_skus,
            shop_language=validated_language,
            voice_note_bytes=voice_bytes,
            voice_mime_type=voice_mime,
        )
    except GeminiTimeoutError as exc:
        return _error_response(504, "UPSTREAM_TIMEOUT", str(exc))
    except GeminiUpstreamError as exc:
        return _error_response(502, "UPSTREAM_INFERENCE_ERROR", str(exc))

    return verify_and_assemble_analysis(raw_extraction, ledger.baseline_skus)


@app.post(
    "/api/v1/generate-poster",
    response_model=GeneratePosterResponse,
    responses={
        400: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        504: {"model": ErrorResponse},
    },
)
async def generate_poster(
    payload: GeneratePosterRequest,
) -> GeneratePosterResponse | JSONResponse:
    try:
        return await gateway.generate_poster(payload)
    except GeminiTimeoutError as exc:
        return _error_response(504, "UPSTREAM_TIMEOUT", str(exc))
    except GeminiUpstreamError as exc:
        return _error_response(502, "UPSTREAM_IMAGE_ERROR", str(exc))


def _mount_frontend_if_built(application: FastAPI) -> None:
    index_file = FRONTEND_DIST_DIR / "index.html"
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if not index_file.is_file():
        return
    if assets_dir.is_dir():
        application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @application.get("/", include_in_schema=False)
    def serve_index() -> FileResponse:
        return FileResponse(index_file)


_mount_frontend_if_built(app)
