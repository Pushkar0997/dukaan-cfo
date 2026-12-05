import base64
import html
import json
import os
import time
from typing import Any

import httpx
from google import genai
from google.genai import types
from google.genai._gaos.types.interactions.interaction import Interaction

from backend.gateway.prompts import SLIP_ANALYSIS_SYSTEM_PROMPT, build_poster_prompt
from backend.schemas import (
    BaselineSku,
    GeminiExtractionOutput,
    GeneratePosterResponse,
    PosterItem,
    ShopLanguage,
)

PRIMARY_MODEL = "gemini-4-hydrogen"
POSTER_MODEL = "gemini-nano-banana-2.1"
REQUEST_TIMEOUT_SECONDS = 30.0
MAX_RETRIES = 2
TRANSIENT_HTTP_CODES = frozenset({429, 500, 502, 503, 504})


class GeminiGatewayError(Exception):
    def __init__(self, status_code: int, error_code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.error_code = error_code
        self.message = message


def _is_timeout_error(exc: Exception) -> bool:
    return isinstance(exc, (TimeoutError, httpx.TimeoutException))


def _extract_status_code(exc: Exception) -> int | None:
    for attr in ("status_code", "code"):
        val = getattr(exc, attr, None)
        if isinstance(val, int):
            return val
    return None


def _is_retryable(exc: Exception) -> bool:
    if _is_timeout_error(exc):
        return True
    lowered = str(exc).lower()
    if "limit: 0" in lowered or "free tier" in lowered:
        return False
    status = _extract_status_code(exc)
    if status in TRANSIENT_HTTP_CODES:
        return True
    return any(tok in lowered for tok in ("429", "503", "rate limit", "temporarily unavailable"))


def _strip_json_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if len(lines) >= 2 and lines[-1].strip() == "```":
            return "\n".join(lines[1:-1]).strip()
    return cleaned


def _render_fallback_svg_poster(
    shop_name: str,
    offer_headline: str,
    items: list[PosterItem],
) -> GeneratePosterResponse:
    safe_shop = html.escape(shop_name[:48])
    safe_headline = html.escape(offer_headline[:62])
    rows: list[str] = []
    for idx, item in enumerate(items[:5]):
        y = 355 + idx * 108
        label = html.escape(f"{item.name} {item.unit}".strip()[:30])
        offer_str = f"&#8377;{item.offer_price_inr:.0f}"
        mrp_svg = ""
        if item.mrp_inr is not None and item.mrp_inr > item.offer_price_inr:
            mrp_svg = (
                f'<text x="730" y="{y + 54}" text-anchor="end" font-family="sans-serif" '
                f'font-size="26" fill="#78716C" text-decoration="line-through">'
                f"&#8377;{item.mrp_inr:.0f}</text>"
            )
        rows.append(
            f'<rect x="76" y="{y}" width="928" height="88" rx="14" fill="#FFFFFF" '
            f'stroke="#E7E0D3" stroke-width="2"/>'
            f'<text x="112" y="{y + 55}" font-family="sans-serif" font-size="34" '
            f'font-weight="700" fill="#1C1917">{label}</text>'
            f"{mrp_svg}"
            f'<rect x="756" y="{y + 14}" width="224" height="60" rx="10" fill="#15803D"/>'
            f'<text x="868" y="{y + 56}" text-anchor="middle" font-family="sans-serif" '
            f'font-size="34" font-weight="800" fill="#FAF6EE">{offer_str}</text>'
        )

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" '
        'height="1080">'
        '<rect width="1080" height="1080" fill="#FAF6EE"/>'
        '<rect x="36" y="36" width="1008" height="1008" rx="28" fill="none" '
        'stroke="#D9531E" stroke-width="6"/>'
        '<rect x="76" y="76" width="928" height="82" rx="16" fill="#1C1917"/>'
        f'<text x="540" y="130" text-anchor="middle" font-family="sans-serif" '
        f'font-size="32" font-weight="700" fill="#FAF6EE">{safe_shop}</text>'
        '<rect x="340" y="180" width="400" height="44" rx="22" fill="#D9531E"/>'
        '<text x="540" y="210" text-anchor="middle" font-family="sans-serif" '
        'font-size="22" font-weight="800" fill="#FAF6EE">TODAY FLASH CLEARANCE</text>'
        f'<text x="540" y="295" text-anchor="middle" font-family="sans-serif" '
        f'font-size="44" font-weight="800" fill="#1C1917">{safe_headline}</text>'
        f'{"".join(rows)}'
        '<rect x="76" y="932" width="928" height="72" rx="14" fill="#D9531E"/>'
        '<text x="540" y="979" text-anchor="middle" font-family="sans-serif" '
        'font-size="28" font-weight="700" fill="#FAF6EE">'
        "Limited Stock &#8226; Today Only &#8226; Order on WhatsApp</text>"
        "</svg>"
    )
    b64 = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return GeneratePosterResponse(
        image_base64=b64,
        mime_type="image/svg+xml",
        image_data_url=f"data:image/svg+xml;base64,{b64}",
        model_used=POSTER_MODEL,
        poster_source="fallback_svg",
    )


class GeminiGateway:
    def _build_client(self, *, single_attempt: bool = False) -> genai.Client:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise GeminiGatewayError(
                status_code=502,
                error_code="MISSING_GEMINI_API_KEY",
                message="GEMINI_API_KEY is not configured on the server.",
            )
        if single_attempt:
            return genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(
                    timeout=20000,
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        return genai.Client(api_key=api_key)

    def _run_interaction_with_retries(
        self,
        client: genai.Client,
        **kwargs: Any,
    ) -> Interaction:
        last_exc: Exception | None = None
        deadline = time.monotonic() + REQUEST_TIMEOUT_SECONDS
        for attempt in range(MAX_RETRIES + 1):
            remaining = deadline - time.monotonic()
            if remaining <= 0.5:
                break
            try:
                result = client.interactions.create(
                    timeout=remaining,
                    store=False,
                    **kwargs,
                )
                if not isinstance(result, Interaction):
                    raise GeminiGatewayError(
                        status_code=502,
                        error_code="UNEXPECTED_STREAM_RESPONSE",
                        message="Received unexpected streaming response from Gemini gateway.",
                    )
                return result
            except GeminiGatewayError:
                raise
            except Exception as exc:
                last_exc = exc
                backoff = 0.75 * (2**attempt)
                if attempt < MAX_RETRIES and _is_retryable(exc):
                    if (deadline - time.monotonic()) > (backoff + 2.0):
                        time.sleep(backoff)
                        continue
                break

        if last_exc is None or _is_timeout_error(last_exc):
            raise GeminiGatewayError(
                status_code=504,
                error_code="GEMINI_TIMEOUT",
                message="Gemini gateway timed out after 30s contract limit.",
            ) from last_exc

        raise GeminiGatewayError(
            status_code=502,
            error_code="GEMINI_UPSTREAM_ERROR",
            message="Upstream Gemini inference failed after bounded retries.",
        ) from last_exc

    def analyze_multimodal_slip(
        self,
        image_bytes: bytes,
        image_mime: str,
        audio_bytes: bytes | None,
        audio_mime: str | None,
        shop_language: ShopLanguage,
        baseline_skus: list[BaselineSku],
        context_note: str | None = None,
    ) -> GeminiExtractionOutput:
        client = self._build_client()
        ledger_json = json.dumps(
            [sku.model_dump(mode="json") for sku in baseline_skus],
            ensure_ascii=False,
        )
        note_section = (
            f"\nShopkeeper context note: {context_note.strip()}"
            if context_note and context_note.strip()
            else ""
        )
        user_text = (
            f"Target shop_language: {shop_language}\n"
            f"Known baseline SKU catalog JSON:\n{ledger_json}"
            f"{note_section}\n\n"
            "Analyze the attached supplier slip image"
            + (" and shopkeeper voice note audio" if audio_bytes else "")
            + " in one native multimodal pass and return strict JSON."
        )
        inputs: list[dict[str, str]] = [
            {"type": "text", "text": user_text},
            {
                "type": "image",
                "data": base64.b64encode(image_bytes).decode("ascii"),
                "mime_type": image_mime,
            },
        ]
        if audio_bytes and audio_mime:
            inputs.append(
                {
                    "type": "audio",
                    "data": base64.b64encode(audio_bytes).decode("ascii"),
                    "mime_type": audio_mime,
                }
            )

        interaction = self._run_interaction_with_retries(
            client,
            model=PRIMARY_MODEL,
            system_instruction=SLIP_ANALYSIS_SYSTEM_PROMPT,
            input=inputs,
            generation_config={"thinking_level": "medium"},
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": GeminiExtractionOutput.model_json_schema(),
            },
        )
        raw_text = interaction.output_text
        if not raw_text:
            raise GeminiGatewayError(
                status_code=502,
                error_code="EMPTY_MODEL_RESPONSE",
                message="Gemini 4 Hydrogen returned an empty extraction payload.",
            )
        try:
            return GeminiExtractionOutput.model_validate_json(_strip_json_fences(raw_text))
        except Exception as exc:
            raise GeminiGatewayError(
                status_code=502,
                error_code="INVALID_MODEL_JSON",
                message="Gemini 4 Hydrogen returned JSON that did not match the extraction schema.",
            ) from exc

    def generate_promo_poster(
        self,
        offer_headline: str,
        items: list[PosterItem],
        language: ShopLanguage,
        shop_name: str,
    ) -> GeneratePosterResponse:
        prompt = build_poster_prompt(
            shop_name=shop_name,
            offer_headline=offer_headline,
            items=items,
            language=language,
        )
        try:
            client = self._build_client(single_attempt=True)
            response = client.models.generate_content(
                model=POSTER_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_modalities=["IMAGE"],
                    image_config=types.ImageConfig(aspect_ratio="1:1"),
                ),
            )
            for part in response.parts or []:
                if part.inline_data and part.inline_data.data:
                    mime_type = str(part.inline_data.mime_type or "image/png")
                    image_b64 = base64.b64encode(part.inline_data.data).decode("ascii")
                    return GeneratePosterResponse(
                        image_base64=image_b64,
                        mime_type=mime_type,
                        image_data_url=f"data:{mime_type};base64,{image_b64}",
                        model_used=POSTER_MODEL,
                        poster_source="gemini-nano-banana-2.1",
                    )
        except Exception:
            return _render_fallback_svg_poster(shop_name, offer_headline, items)

        return _render_fallback_svg_poster(shop_name, offer_headline, items)


gemini_gateway = GeminiGateway()
