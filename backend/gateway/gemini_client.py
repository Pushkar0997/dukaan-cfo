import asyncio
import base64
import json
import os
from collections.abc import Callable
from typing import Literal, TypeVar

from google import genai
from google.genai import types

from backend.models import (
    BaselineSku,
    GeneratePosterRequest,
    GeneratePosterResponse,
    RawSlipExtraction,
    ShopLanguage,
)
from backend.prompts import SLIP_SYSTEM_PROMPT, build_poster_prompt

MULTIMODAL_MODEL = "gemini-4-hydrogen"
POSTER_MODEL = "gemini-nano-banana-2.1"
REQUEST_TIMEOUT_SECONDS = 30.0
MAX_RETRIES = 2
BACKOFF_BASE_SECONDS = 0.75

T = TypeVar("T")


class GeminiGatewayError(Exception):
    """Base exception raised by the Gemini gateway."""


class GeminiTimeoutError(GeminiGatewayError):
    """Raised when an upstream Gemini call exceeds the 30s contract timeout."""


class GeminiUpstreamError(GeminiGatewayError):
    """Raised when an upstream Gemini call fails after bounded retries."""


def _build_slip_user_prompt(
    baseline_skus: list[BaselineSku],
    shop_language: ShopLanguage,
    has_voice_note: bool,
) -> str:
    catalog = [sku.model_dump() for sku in baseline_skus]
    voice_hint = "Voice note attached." if has_voice_note else "No voice note attached."
    return (
        f"Target shop_language: {shop_language}\n"
        f"{voice_hint}\n"
        "Baseline SKU catalog JSON:\n"
        f"{json.dumps(catalog, ensure_ascii=False)}"
    )


def _extract_inline_image(response: types.GenerateContentResponse) -> tuple[bytes, str]:
    candidates = response.candidates or []
    for candidate in candidates:
        content = candidate.content
        if content is None or content.parts is None:
            continue
        for part in content.parts:
            inline_data = part.inline_data
            if inline_data is not None and inline_data.data:
                mime_type = inline_data.mime_type or "image/png"
                return bytes(inline_data.data), mime_type
    raise GeminiUpstreamError("Poster model returned no image payload.")


class GeminiGateway:
    """Single authorized gateway for all Gemini API calls (CONTRACT.md §3)."""

    def __init__(self, api_key: str | None = None) -> None:
        self._api_key = api_key
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if self._client is not None:
            return self._client
        resolved_key = self._api_key or os.environ.get("GEMINI_API_KEY", "").strip()
        if not resolved_key:
            raise GeminiUpstreamError("GEMINI_API_KEY is not configured.")
        self._client = genai.Client(api_key=resolved_key)
        return self._client

    async def _run_with_retries(self, operation: Callable[[], T]) -> T:
        last_error: Exception | None = None
        for attempt in range(MAX_RETRIES + 1):
            try:
                return await asyncio.wait_for(
                    asyncio.to_thread(operation),
                    timeout=REQUEST_TIMEOUT_SECONDS,
                )
            except TimeoutError as exc:
                last_error = exc
                if attempt == MAX_RETRIES:
                    raise GeminiTimeoutError(
                        "Upstream Gemini request timed out after 30s."
                    ) from exc
            except GeminiUpstreamError:
                raise
            except Exception as exc:
                last_error = exc
                if attempt == MAX_RETRIES:
                    raise GeminiUpstreamError(
                        "Upstream Gemini inference failed after retries."
                    ) from exc
            await asyncio.sleep(BACKOFF_BASE_SECONDS * (attempt + 1))
        raise GeminiUpstreamError("Upstream Gemini inference failed.") from last_error

    async def analyze_slip(
        self,
        bill_image_bytes: bytes,
        bill_mime_type: str,
        baseline_skus: list[BaselineSku],
        shop_language: ShopLanguage,
        voice_note_bytes: bytes | None = None,
        voice_mime_type: str | None = None,
    ) -> RawSlipExtraction:
        has_voice = voice_note_bytes is not None and voice_mime_type is not None
        thinking_level: Literal["medium", "high"] = "high" if has_voice else "medium"
        user_prompt = _build_slip_user_prompt(baseline_skus, shop_language, has_voice)

        def _invoke() -> RawSlipExtraction:
            client = self._get_client()
            parts: list[types.Part | str] = [
                types.Part.from_bytes(data=bill_image_bytes, mime_type=bill_mime_type)
            ]
            if voice_note_bytes is not None and voice_mime_type is not None:
                parts.append(
                    types.Part.from_bytes(data=voice_note_bytes, mime_type=voice_mime_type)
                )
            parts.append(user_prompt)

            config = types.GenerateContentConfig(
                system_instruction=SLIP_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=RawSlipExtraction,
                thinking_config=types.ThinkingConfig(thinking_level=thinking_level),
            )
            response = client.models.generate_content(
                model=MULTIMODAL_MODEL,
                contents=parts,
                config=config,
            )
            if not response.text:
                raise GeminiUpstreamError("Multimodal model returned empty JSON response.")
            return RawSlipExtraction.model_validate_json(response.text)

        return await self._run_with_retries(_invoke)

    async def generate_poster(
        self,
        request: GeneratePosterRequest,
    ) -> GeneratePosterResponse:
        prompt = build_poster_prompt(
            shop_name=request.shop_name,
            offer_headline=request.offer_headline,
            items=request.items,
            language=request.language,
        )

        def _invoke() -> GeneratePosterResponse:
            client = self._get_client()
            config = types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            )
            response = client.models.generate_content(
                model=POSTER_MODEL,
                contents=prompt,
                config=config,
            )
            image_bytes, mime_type = _extract_inline_image(response)
            encoded = base64.b64encode(image_bytes).decode("ascii")
            return GeneratePosterResponse(
                image_base64=encoded,
                mime_type=mime_type,
                image_data_url=f"data:{mime_type};base64,{encoded}",
                model_used="gemini-nano-banana-2.1",
            )

        return await self._run_with_retries(_invoke)
