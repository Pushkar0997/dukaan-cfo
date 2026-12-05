from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.data.baseline_ledger import ledger_store
from backend.gateway.gemini_client import GeminiGatewayError, gemini_gateway
from backend.schemas import (
    AnalyzeSlipResponse,
    ErrorResponse,
    GeneratePosterRequest,
    GeneratePosterResponse,
    HealthResponse,
    LedgerResponse,
    ShopLanguage,
)
from backend.services.margin_engine import compute_verified_analysis

load_dotenv()

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_AUDIO_BYTES = 5 * 1024 * 1024

ALLOWED_IMAGE_MIME_TYPES: dict[str, str] = {
    "image/jpeg": "image/jpeg",
    "image/jpg": "image/jpeg",
    "image/png": "image/png",
    "image/webp": "image/webp",
}

ALLOWED_AUDIO_MIME_TYPES: dict[str, str] = {
    "audio/mpeg": "audio/mp3",
    "audio/mp3": "audio/mp3",
    "audio/wav": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/ogg": "audio/ogg",
    "audio/mp4": "audio/m4a",
    "audio/m4a": "audio/m4a",
    "audio/x-m4a": "audio/m4a",
    "audio/webm": "audio/webm",
}

FRONTEND_DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"


class ApiContractError(Exception):
    def __init__(self, status_code: int, error_code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.error_code = error_code
        self.message = message


app = FastAPI(title="DukaanCFO", version="0.1.0")


@app.exception_handler(ApiContractError)
async def handle_api_contract_error(
    _request: Request, exc: ApiContractError
) -> JSONResponse:
    payload = ErrorResponse(error_code=exc.error_code, message=exc.message)
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


@app.exception_handler(GeminiGatewayError)
async def handle_gemini_gateway_error(
    _request: Request, exc: GeminiGatewayError
) -> JSONResponse:
    payload = ErrorResponse(error_code=exc.error_code, message=exc.message)
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


def _normalize_mime(raw_mime: str | None) -> str:
    if not raw_mime:
        return ""
    return raw_mime.split(";")[0].strip().lower()


async def _read_validated_upload(
    upload: UploadFile,
    allowed_mimes: dict[str, str],
    max_bytes: int,
    label: str,
) -> tuple[bytes, str]:
    normalized = _normalize_mime(upload.content_type)
    if normalized not in allowed_mimes:
        raise ApiContractError(
            status_code=400,
            error_code=f"INVALID_{label.upper()}_TYPE",
            message=f"Unsupported {label} content type: {upload.content_type or 'unknown'}.",
        )
    data = await upload.read()
    if not data:
        raise ApiContractError(
            status_code=400,
            error_code=f"EMPTY_{label.upper()}_UPLOAD",
            message=f"Uploaded {label} file is empty.",
        )
    if len(data) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise ApiContractError(
            status_code=413,
            error_code=f"{label.upper()}_TOO_LARGE",
            message=f"Uploaded {label} exceeds the {limit_mb} MB contract limit.",
        )
    return data, allowed_mimes[normalized]


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="dukaan-cfo", phase="phase-1-live")


@app.get("/api/v1/ledger", response_model=LedgerResponse)
def get_ledger() -> LedgerResponse:
    return ledger_store.get_ledger_response()


@app.post("/api/v1/analyze-slip", response_model=AnalyzeSlipResponse)
async def analyze_slip(
    bill_image: Annotated[UploadFile, File()],
    voice_note: Annotated[UploadFile | None, File()] = None,
    shop_language: Annotated[ShopLanguage, Form()] = "hinglish",
    context_note: Annotated[str | None, Form()] = None,
) -> AnalyzeSlipResponse:
    image_bytes, image_mime = await _read_validated_upload(
        bill_image,
        ALLOWED_IMAGE_MIME_TYPES,
        MAX_IMAGE_BYTES,
        "bill_image",
    )
    audio_bytes: bytes | None = None
    audio_mime: str | None = None
    if voice_note is not None and (voice_note.filename or voice_note.content_type):
        audio_bytes, audio_mime = await _read_validated_upload(
            voice_note,
            ALLOWED_AUDIO_MIME_TYPES,
            MAX_AUDIO_BYTES,
            "voice_note",
        )

    baseline_skus = ledger_store.get_baseline_skus()
    raw_output = gemini_gateway.analyze_multimodal_slip(
        image_bytes=image_bytes,
        image_mime=image_mime,
        audio_bytes=audio_bytes,
        audio_mime=audio_mime,
        shop_language=shop_language,
        baseline_skus=baseline_skus,
        context_note=context_note,
    )
    response = compute_verified_analysis(raw_output, baseline_skus, shop_language)
    ledger_store.record_analyzed_invoice(
        supplier_name=raw_output.supplier_name,
        total_inr=response.summary_metrics.total_bill_inr,
        leakage_detected_inr=response.summary_metrics.total_leakage_detected_inr,
    )
    return response


@app.post("/api/v1/generate-poster", response_model=GeneratePosterResponse)
def generate_poster(payload: GeneratePosterRequest) -> GeneratePosterResponse:
    return gemini_gateway.generate_promo_poster(
        offer_headline=payload.offer_headline,
        items=payload.items,
        language=payload.language,
        shop_name=payload.shop_name,
    )


def _mount_frontend_bundle(application: FastAPI) -> None:
    if not FRONTEND_DIST_DIR.exists():
        return
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    samples_dir = FRONTEND_DIST_DIR / "samples"
    if samples_dir.exists():
        application.mount("/samples", StaticFiles(directory=samples_dir), name="samples")

    index_file = FRONTEND_DIST_DIR / "index.html"

    @application.get("/", include_in_schema=False, response_model=None)
    def serve_root() -> FileResponse:
        return FileResponse(index_file)

    @application.get("/{full_path:path}", include_in_schema=False, response_model=None)
    def serve_spa_fallback(full_path: str) -> FileResponse | JSONResponse:
        if full_path.startswith("api/"):
            err = ErrorResponse(error_code="NOT_FOUND", message="API route not found.")
            return JSONResponse(status_code=404, content=err.model_dump())
        candidate = (FRONTEND_DIST_DIR / full_path).resolve()
        if candidate.is_file() and FRONTEND_DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(index_file)


_mount_frontend_bundle(app)
