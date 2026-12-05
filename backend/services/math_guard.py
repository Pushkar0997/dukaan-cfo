from urllib.parse import quote

from backend.models import (
    AlertSeverity,
    AnalyzeSlipResponse,
    BaselineSku,
    ExtractedItem,
    MarginAlert,
    RawExtractedItem,
    RawSlipExtraction,
    SummaryMetrics,
    WhatsAppActions,
)

MONTHLY_PROJECTION_MULTIPLIER = 12.0


def _classify_price_creep_severity(price_delta_pct: float, overcharge_inr: float) -> AlertSeverity:
    if price_delta_pct >= 8.0 or overcharge_inr >= 100.0:
        return "high"
    if price_delta_pct >= 3.0 or overcharge_inr >= 30.0:
        return "medium"
    return "low"


def _verify_single_item(
    raw_item: RawExtractedItem,
    sku_index: dict[str, BaselineSku],
) -> tuple[ExtractedItem, MarginAlert | None]:
    matched_sku = (
        sku_index.get(raw_item.canonical_sku_id) if raw_item.canonical_sku_id is not None else None
    )
    if matched_sku is None:
        item = ExtractedItem(
            sku_name=raw_item.sku_name,
            canonical_sku_id=None,
            quantity=raw_item.quantity,
            unit=raw_item.unit,
            billed_unit_price_inr=round(raw_item.billed_unit_price_inr, 2),
            baseline_unit_price_inr=None,
            price_delta_pct=None,
            overcharge_inr=0.0,
            confidence=round(raw_item.confidence, 2),
        )
        return item, None

    baseline_price = matched_sku.baseline_unit_price_inr
    billed_price = raw_item.billed_unit_price_inr
    delta_pct: float | None = None
    if baseline_price > 0:
        delta_pct = round(((billed_price - baseline_price) / baseline_price) * 100.0, 2)

    raw_overcharge = max(0.0, (billed_price - baseline_price) * raw_item.quantity)
    overcharge_inr = round(raw_overcharge, 2)

    item = ExtractedItem(
        sku_name=raw_item.sku_name,
        canonical_sku_id=matched_sku.canonical_sku_id,
        quantity=raw_item.quantity,
        unit=raw_item.unit,
        billed_unit_price_inr=round(billed_price, 2),
        baseline_unit_price_inr=round(baseline_price, 2),
        price_delta_pct=delta_pct,
        overcharge_inr=overcharge_inr,
        confidence=round(raw_item.confidence, 2),
    )

    alert: MarginAlert | None = None
    if overcharge_inr > 0 and delta_pct is not None:
        severity = _classify_price_creep_severity(delta_pct, overcharge_inr)
        alert = MarginAlert(
            severity=severity,
            category="price_creep",
            rupee_impact=overcharge_inr,
            plain_explanation=(
                f"{matched_sku.display_name} billed at ₹{billed_price:g} vs baseline "
                f"₹{baseline_price:g} (+{delta_pct:.1f}%, ₹{overcharge_inr:g} extra on "
                f"{raw_item.quantity:g} {raw_item.unit})."
            ),
        )
    return item, alert


def build_whatsapp_deeplink(message_text: str) -> str:
    """Build a valid WhatsApp click-to-chat deep link matching specs/openapi.yaml."""
    return f"https://wa.me/?text={quote(message_text.strip(), safe='')}"


def verify_and_assemble_analysis(
    raw_extraction: RawSlipExtraction,
    baseline_skus: list[BaselineSku],
) -> AnalyzeSlipResponse:
    """Deterministically verify all rupee and percentage arithmetic in Python."""
    sku_index = {sku.canonical_sku_id: sku for sku in baseline_skus}
    verified_items: list[ExtractedItem] = []
    deterministic_alerts: list[MarginAlert] = []

    total_bill = 0.0
    total_overcharge = 0.0

    for raw_item in raw_extraction.extracted_items:
        item, price_alert = _verify_single_item(raw_item, sku_index)
        verified_items.append(item)
        total_bill += item.billed_unit_price_inr * item.quantity
        total_overcharge += item.overcharge_inr
        if price_alert is not None:
            deterministic_alerts.append(price_alert)

    # Preserve non-price-creep alerts (expiry_risk, udhaar_leak) grounded in voice/slip
    non_price_alerts = [
        alert for alert in raw_extraction.margin_alerts if alert.category != "price_creep"
    ]
    all_alerts = deterministic_alerts + non_price_alerts

    non_price_impact = sum(alert.rupee_impact for alert in non_price_alerts)
    total_leakage = round(total_overcharge + non_price_impact, 2)
    monthly_savings = round(total_leakage * MONTHLY_PROJECTION_MULTIPLIER, 2)

    flash_text = raw_extraction.customer_flash_sale_text.strip()
    pushback_text = raw_extraction.supplier_pushback_text.strip()

    return AnalyzeSlipResponse(
        extracted_items=verified_items,
        voice_context_summary=raw_extraction.voice_context_summary.strip(),
        margin_alerts=all_alerts,
        whatsapp_actions=WhatsAppActions(
            customer_flash_sale_text=flash_text,
            customer_wa_deeplink=build_whatsapp_deeplink(flash_text),
            supplier_pushback_text=pushback_text,
        ),
        summary_metrics=SummaryMetrics(
            total_bill_inr=round(total_bill, 2),
            total_leakage_detected_inr=total_leakage,
            monthly_projected_savings_inr=monthly_savings,
        ),
    )
