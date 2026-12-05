from typing import Literal

from pydantic import BaseModel, Field

ShopLanguage = Literal["mr", "hi", "en", "hinglish"]
SkuCategory = Literal["oil_ghee", "pulses_grains", "dairy_perishable", "packaged_fmcg"]
AlertSeverity = Literal["high", "medium", "low"]
AlertCategory = Literal["price_creep", "expiry_risk", "udhaar_leak"]
PosterSource = Literal["gemini-nano-banana-2.1", "fallback_svg"]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: Literal["dukaan-cfo"] = "dukaan-cfo"
    phase: str = "phase-1-live"


class BaselineSku(BaseModel):
    canonical_sku_id: str
    display_name: str
    aliases: list[str]
    unit: str
    baseline_unit_price_inr: float = Field(ge=0)
    category: SkuCategory


class HistoricalInvoice(BaseModel):
    invoice_id: str
    date_iso: str
    supplier_name: str
    total_inr: float = Field(ge=0)
    leakage_detected_inr: float = Field(ge=0)


class LedgerResponse(BaseModel):
    shop_name: str
    city: str
    currency: Literal["INR"] = "INR"
    baseline_skus: list[BaselineSku]
    historical_invoices: list[HistoricalInvoice]


class ExtractedItem(BaseModel):
    sku_name: str
    canonical_sku_id: str | None = None
    quantity: float = Field(gt=0)
    unit: str
    billed_unit_price_inr: float = Field(ge=0)
    baseline_unit_price_inr: float | None = Field(default=None, ge=0)
    price_delta_pct: float | None = None
    overcharge_inr: float = Field(ge=0)
    confidence: float = Field(ge=0, le=1)


class MarginAlert(BaseModel):
    severity: AlertSeverity
    category: AlertCategory
    rupee_impact: float = Field(ge=0)
    plain_explanation: str


class WhatsAppActions(BaseModel):
    customer_flash_sale_text: str
    customer_wa_deeplink: str
    supplier_pushback_text: str
    supplier_wa_deeplink: str


class SummaryMetrics(BaseModel):
    total_bill_inr: float = Field(ge=0)
    total_leakage_detected_inr: float = Field(ge=0)
    monthly_projected_savings_inr: float = Field(ge=0)


class AnalyzeSlipResponse(BaseModel):
    extracted_items: list[ExtractedItem]
    voice_context_summary: str
    margin_alerts: list[MarginAlert]
    whatsapp_actions: WhatsAppActions
    summary_metrics: SummaryMetrics


class PosterItem(BaseModel):
    name: str
    mrp_inr: float | None = Field(default=None, ge=0)
    offer_price_inr: float = Field(ge=0)
    unit: str = ""


class GeneratePosterRequest(BaseModel):
    offer_headline: str = Field(min_length=3, max_length=120)
    items: list[PosterItem] = Field(min_length=1, max_length=6)
    language: ShopLanguage = "hinglish"
    shop_name: str = Field(min_length=2, max_length=80)


class GeneratePosterResponse(BaseModel):
    image_base64: str
    mime_type: str
    image_data_url: str
    model_used: str = "gemini-nano-banana-2.1"
    poster_source: PosterSource = "gemini-nano-banana-2.1"


class ErrorResponse(BaseModel):
    error_code: str
    message: str


class GeminiRawItem(BaseModel):
    sku_name: str = Field(description="Exact item name written on the supplier slip.")
    canonical_sku_id: str | None = Field(
        default=None,
        description="Closest canonical_sku_id from baseline ledger, or null if confidence < 0.65.",
    )
    quantity: float = Field(gt=0, description="Observed quantity in baseline unit.")
    unit: str = Field(description="Normalized unit such as 1L, 1kg, 500g, 500ml, packet.")
    billed_unit_price_inr: float = Field(
        ge=0, description="Per-unit billed price in INR extracted from the slip."
    )
    confidence: float = Field(
        ge=0, le=1, description="Honest OCR legibility confidence between 0.0 and 1.0."
    )


class GeminiRawAlert(BaseModel):
    severity: AlertSeverity
    category: AlertCategory
    rupee_impact: float = Field(ge=0)
    plain_explanation: str


class GeminiExtractionOutput(BaseModel):
    supplier_name: str = Field(
        default="Local Wholesale Supplier",
        description="Supplier or distributor name if visible on the parchi.",
    )
    extracted_items: list[GeminiRawItem]
    voice_context_summary: str = Field(
        default="",
        description="1-2 sentence summary of voice note intent in shop_language, or empty string.",
    )
    alert_candidates: list[GeminiRawAlert] = Field(
        default_factory=list,
        description="Grounded expiry_risk, udhaar_leak, or price_creep alerts.",
    )
    customer_flash_sale_text: str = Field(
        description="Warm, natural WhatsApp clearance offer under 320 chars in shop_language."
    )
    supplier_pushback_text: str = Field(
        description="Polite-but-firm WhatsApp rate dispute message to supplier in shop_language."
    )
