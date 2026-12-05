from backend.models import (
    BaselineSku,
    MarginAlert,
    RawExtractedItem,
    RawSlipExtraction,
)
from backend.services.math_guard import (
    MONTHLY_PROJECTION_MULTIPLIER,
    verify_and_assemble_analysis,
)

SAMPLE_SKUS = [
    BaselineSku(
        canonical_sku_id="sunflower_oil_1l",
        display_name="Sunflower Oil 1L",
        aliases=["Surya Tel"],
        unit="1L",
        baseline_unit_price_inr=132.0,
        category="oil_ghee",
    ),
    BaselineSku(
        canonical_sku_id="toor_dal_1kg",
        display_name="Toor Dal 1kg",
        aliases=["Tur Dal"],
        unit="1kg",
        baseline_unit_price_inr=148.0,
        category="pulses_grains",
    ),
]


def test_deterministic_overcharge_and_unknown_sku() -> None:
    raw = RawSlipExtraction(
        extracted_items=[
            RawExtractedItem(
                sku_name="Surya Tel 1L",
                canonical_sku_id="sunflower_oil_1l",
                quantity=10,
                unit="1L",
                billed_unit_price_inr=145.2,
                confidence=0.94,
            ),
            RawExtractedItem(
                sku_name="Toor Dal 1kg",
                canonical_sku_id="toor_dal_1kg",
                quantity=5,
                unit="1kg",
                billed_unit_price_inr=148.0,
                confidence=0.91,
            ),
            RawExtractedItem(
                sku_name="Local Papad",
                canonical_sku_id=None,
                quantity=4,
                unit="pkt",
                billed_unit_price_inr=35.0,
                confidence=0.58,
            ),
        ],
        voice_context_summary="12 milk packets expiring tonight.",
        margin_alerts=[
            MarginAlert(
                severity="high",
                category="expiry_risk",
                rupee_impact=336.0,
                plain_explanation="12 milk packets expire tonight.",
            )
        ],
        customer_flash_sale_text="Namaskar! Fresh Chitale milk ₹25 today evening!",
        supplier_pushback_text="Namaskar Bhau, Sunflower Oil billed at ₹145.2 vs ₹132.",
    )

    result = verify_and_assemble_analysis(raw, SAMPLE_SKUS)

    oil_item = result.extracted_items[0]
    assert oil_item.price_delta_pct == 10.0
    assert oil_item.overcharge_inr == 132.0

    dal_item = result.extracted_items[1]
    assert dal_item.price_delta_pct == 0.0
    assert dal_item.overcharge_inr == 0.0

    unknown_item = result.extracted_items[2]
    assert unknown_item.canonical_sku_id is None
    assert unknown_item.baseline_unit_price_inr is None
    assert unknown_item.price_delta_pct is None
    assert unknown_item.overcharge_inr == 0.0

    assert result.summary_metrics.total_bill_inr == 2332.0
    assert result.summary_metrics.total_leakage_detected_inr == 468.0
    assert result.summary_metrics.monthly_projected_savings_inr == round(
        468.0 * MONTHLY_PROJECTION_MULTIPLIER, 2
    )
    assert result.whatsapp_actions.customer_wa_deeplink.startswith("https://wa.me/?text=")
    assert any(alert.category == "price_creep" for alert in result.margin_alerts)
    assert any(alert.category == "expiry_risk" for alert in result.margin_alerts)
