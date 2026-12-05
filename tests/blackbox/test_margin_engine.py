from urllib.parse import unquote

from backend.data.baseline_ledger import ledger_store
from backend.schemas import GeminiExtractionOutput, GeminiRawAlert, GeminiRawItem
from backend.services.margin_engine import (
    build_whatsapp_deeplink,
    compute_verified_analysis,
)


def test_deterministic_overcharge_and_percentage_delta() -> None:
    baseline_skus = ledger_store.get_baseline_skus()
    raw = GeminiExtractionOutput(
        supplier_name="Mahalaxmi Traders",
        extracted_items=[
            GeminiRawItem(
                sku_name="Fortune Sunflower Oil 1L",
                canonical_sku_id="sunflower_oil_1l",
                quantity=10.0,
                unit="1L",
                billed_unit_price_inr=154.0,
                confidence=0.95,
            ),
            GeminiRawItem(
                sku_name="Toor Dal",
                canonical_sku_id=None,
                quantity=5.0,
                unit="1kg",
                billed_unit_price_inr=163.0,
                confidence=0.92,
            ),
            GeminiRawItem(
                sku_name="Sugar 1kg",
                canonical_sku_id="sugar_1kg",
                quantity=10.0,
                unit="1kg",
                billed_unit_price_inr=40.0,
                confidence=0.98,
            ),
            GeminiRawItem(
                sku_name="Imported Truffle Vinegar 250ml",
                canonical_sku_id=None,
                quantity=2.0,
                unit="250ml",
                billed_unit_price_inr=450.0,
                confidence=0.61,
            ),
        ],
        voice_context_summary="12 packets Chitale milk expiring tonight.",
        alert_candidates=[
            GeminiRawAlert(
                severity="high",
                category="expiry_risk",
                rupee_impact=408.0,
                plain_explanation="6L Chitale milk expires tonight.",
            )
        ],
        customer_flash_sale_text="Namaskar! Fresh Chitale milk flash offer ₹55/L today!",
        supplier_pushback_text="Namaskar Sir, Fortune Oil rate ₹154 vs baseline ₹135.",
    )

    result = compute_verified_analysis(raw, baseline_skus, "hinglish")

    oil = result.extracted_items[0]
    assert oil.baseline_unit_price_inr == 135.0
    assert oil.price_delta_pct == 14.07
    assert oil.overcharge_inr == 190.0

    dal = result.extracted_items[1]
    assert dal.canonical_sku_id == "toor_dal_1kg"
    assert dal.baseline_unit_price_inr == 142.0
    assert dal.price_delta_pct == 14.79
    assert dal.overcharge_inr == 105.0

    sugar = result.extracted_items[2]
    assert sugar.price_delta_pct == -4.76
    assert sugar.overcharge_inr == 0.0

    unknown = result.extracted_items[3]
    assert unknown.canonical_sku_id is None
    assert unknown.baseline_unit_price_inr is None
    assert unknown.price_delta_pct is None
    assert unknown.overcharge_inr == 0.0

    assert result.summary_metrics.total_bill_inr == round(
        10 * 154.0 + 5 * 163.0 + 10 * 40.0 + 2 * 450.0, 2
    )
    assert result.summary_metrics.total_leakage_detected_inr == round(190.0 + 105.0 + 408.0, 2)
    assert result.summary_metrics.monthly_projected_savings_inr == round(703.0 * 4.0, 2)

    assert any(
        a.category == "price_creep" and a.severity == "high" for a in result.margin_alerts
    )
    assert any(
        a.category == "expiry_risk" and a.rupee_impact == 408.0 for a in result.margin_alerts
    )


def test_whatsapp_deeplink_url_encoding() -> None:
    msg = "नमस्कार! आज खास ऑफर: Amul Butter ₹240 & Dahi ₹38!"
    link = build_whatsapp_deeplink(msg)
    assert link.startswith("https://wa.me/?text=")
    encoded_body = link.removeprefix("https://wa.me/?text=")
    assert " " not in encoded_body
    assert "&" not in encoded_body
    assert unquote(encoded_body) == msg
