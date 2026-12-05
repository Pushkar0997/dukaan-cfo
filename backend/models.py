from typing import Literal

from pydantic import BaseModel, Field

ShopLanguage = Literal["mr", "hi", "en", "hinglish"]
SkuCategory = Literal["oil_ghee", "pulses_grains", "dairy_perishable", "packaged_fmcg"]
AlertSeverity = Literal["high", "medium", "low"]
AlertCategory = Literal["price_creep", "expiry_risk", "udhaar_leak"]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: Literal["dukaan-cfo"] = "dukaan-cfo"
    phase: str = "live-v1"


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
    canonical_sku_id: str | None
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
    unit: str | None = None


class GeneratePosterRequest(BaseModel):
    offer_headline: str = Field(min_length=3, max_length=120)
    items: list[PosterItem] = Field(min_length=1, max_length=6)
    language: ShopLanguage = "hinglish"
    shop_name: str = Field(min_length=2, max_length=80)


class GeneratePosterResponse(BaseModel):
    image_base64: str
    mime_type: str
    image_data_url: str
    model_used: Literal["gemini-nano-banana-2.1"] = "gemini-nano-banana-2.1"


class ErrorResponse(BaseModel):
    error_code: str
    message: str


class RawExtractedItem(BaseModel):
    """Structured item extracted directly by gemini-4-hydrogen before math verification."""

    sku_name: str
    canonical_sku_id: str | None = None
    quantity: float = Field(gt=0)
    unit: str
    billed_unit_price_inr: float = Field(ge=0)
    confidence: float = Field(ge=0, le=1)


class RawSlipExtraction(BaseModel):
    """Structured JSON output schema returned by gemini-4-hydrogen."""

    extracted_items: list[RawExtractedItem]
    voice_context_summary: str = ""
    margin_alerts: list[MarginAlert] = Field(default_factory=list)
    customer_flash_sale_text: str
    supplier_pushback_text: str
