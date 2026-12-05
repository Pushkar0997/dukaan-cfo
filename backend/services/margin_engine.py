import re
from difflib import SequenceMatcher
from urllib.parse import quote

from backend.schemas import (
    AlertSeverity,
    AnalyzeSlipResponse,
    BaselineSku,
    ExtractedItem,
    GeminiExtractionOutput,
    GeminiRawItem,
    MarginAlert,
    ShopLanguage,
    SummaryMetrics,
    WhatsAppActions,
)

FUZZY_MATCH_THRESHOLD = 0.72
NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")


def _normalize_text(value: str) -> str:
    return NON_ALNUM_RE.sub(" ", value.lower()).strip()


def _sku_similarity(query: str, candidate: str) -> float:
    norm_q = _normalize_text(query)
    norm_c = _normalize_text(candidate)
    if not norm_q or not norm_c:
        return 0.0
    if norm_q == norm_c:
        return 1.0
    seq_ratio = SequenceMatcher(None, norm_q, norm_c).ratio()
    q_tokens = set(norm_q.split())
    c_tokens = set(norm_c.split())
    if not q_tokens or not c_tokens:
        return seq_ratio
    overlap = len(q_tokens & c_tokens) / max(len(q_tokens), len(c_tokens))
    return max(seq_ratio, overlap)


def match_baseline_sku(
    raw_item: GeminiRawItem,
    baseline_skus: list[BaselineSku],
) -> BaselineSku | None:
    sku_by_id = {sku.canonical_sku_id: sku for sku in baseline_skus}
    if raw_item.canonical_sku_id and raw_item.canonical_sku_id in sku_by_id:
        return sku_by_id[raw_item.canonical_sku_id]

    best_sku: BaselineSku | None = None
    best_score = 0.0
    query = f"{raw_item.sku_name} {raw_item.unit}".strip()
    for sku in baseline_skus:
        candidates = [sku.display_name, *sku.aliases]
        top_candidate_score = max(
            max(_sku_similarity(raw_item.sku_name, c), _sku_similarity(query, c))
            for c in candidates
        )
        if top_candidate_score > best_score:
            best_score = top_candidate_score
            best_sku = sku

    return best_sku if best_score >= FUZZY_MATCH_THRESHOLD else None


def verify_item_math(
    raw_item: GeminiRawItem,
    matched_sku: BaselineSku | None,
) -> ExtractedItem:
    billed = round(max(0.0, raw_item.billed_unit_price_inr), 2)
    qty = round(max(0.01, raw_item.quantity), 3)
    confidence = round(min(1.0, max(0.0, raw_item.confidence)), 3)

    if matched_sku is None or matched_sku.baseline_unit_price_inr <= 0:
        return ExtractedItem(
            sku_name=raw_item.sku_name.strip() or "Unnamed Item",
            canonical_sku_id=None,
            quantity=qty,
            unit=raw_item.unit.strip() or "unit",
            billed_unit_price_inr=billed,
            baseline_unit_price_inr=None,
            price_delta_pct=None,
            overcharge_inr=0.0,
            confidence=confidence,
        )

    baseline = round(matched_sku.baseline_unit_price_inr, 2)
    price_delta_pct = round(((billed - baseline) / baseline) * 100.0, 2)
    overcharge_inr = round(max(0.0, (billed - baseline) * qty), 2)

    return ExtractedItem(
        sku_name=raw_item.sku_name.strip() or matched_sku.display_name,
        canonical_sku_id=matched_sku.canonical_sku_id,
        quantity=qty,
        unit=raw_item.unit.strip() or matched_sku.unit,
        billed_unit_price_inr=billed,
        baseline_unit_price_inr=baseline,
        price_delta_pct=price_delta_pct,
        overcharge_inr=overcharge_inr,
        confidence=confidence,
    )


def _price_alert_severity(price_delta_pct: float, overcharge_inr: float) -> AlertSeverity:
    if price_delta_pct >= 10.0 or overcharge_inr >= 150.0:
        return "high"
    if price_delta_pct >= 5.0 or overcharge_inr >= 50.0:
        return "medium"
    return "low"


def _format_price_alert_text(item: ExtractedItem, shop_language: ShopLanguage) -> str:
    baseline = item.baseline_unit_price_inr or 0.0
    delta = item.price_delta_pct or 0.0
    if shop_language == "mr":
        return (
            f"{item.sku_name} वर नेहमीच्या ₹{baseline:.0f} ऐवजी ₹{item.billed_unit_price_inr:.0f} "
            f"(+{delta:.1f}%) दर लावला आहे — थेट ₹{item.overcharge_inr:.0f} जास्त बिल."
        )
    if shop_language == "hi":
        return (
            f"{item.sku_name} का रेट ₹{baseline:.0f} से बढ़कर ₹{item.billed_unit_price_inr:.0f} "
            f"(+{delta:.1f}%) लगाया गया है — इस बिल में ₹{item.overcharge_inr:.0f} ज्यादा चार्ज."
        )
    if shop_language == "en":
        return (
            f"{item.sku_name} billed at ₹{item.billed_unit_price_inr:.0f} vs ₹{baseline:.0f} "
            f"baseline (+{delta:.1f}%), leaking ₹{item.overcharge_inr:.0f} on this invoice."
        )
    return (
        f"{item.sku_name} par baseline ₹{baseline:.0f} ke badle ₹{item.billed_unit_price_inr:.0f} "
        f"(+{delta:.1f}%) laga hai — is parchi mein ₹{item.overcharge_inr:.0f} extra charge."
    )


def build_verified_alerts(
    verified_items: list[ExtractedItem],
    raw_output: GeminiExtractionOutput,
    shop_language: ShopLanguage,
) -> list[MarginAlert]:
    alerts: list[MarginAlert] = []
    for item in verified_items:
        if item.overcharge_inr > 0 and item.price_delta_pct is not None:
            alerts.append(
                MarginAlert(
                    severity=_price_alert_severity(item.price_delta_pct, item.overcharge_inr),
                    category="price_creep",
                    rupee_impact=item.overcharge_inr,
                    plain_explanation=_format_price_alert_text(item, shop_language),
                )
            )

    for candidate in raw_output.alert_candidates:
        if candidate.category != "price_creep":
            alerts.append(
                MarginAlert(
                    severity=candidate.severity,
                    category=candidate.category,
                    rupee_impact=round(max(0.0, candidate.rupee_impact), 2),
                    plain_explanation=candidate.plain_explanation.strip(),
                )
            )

    severity_rank = {"high": 0, "medium": 1, "low": 2}
    alerts.sort(key=lambda a: (severity_rank[a.severity], -a.rupee_impact))
    return alerts


def build_whatsapp_deeplink(message: str) -> str:
    return f"https://wa.me/?text={quote(message.strip(), safe='')}"


def _fallback_customer_text(items: list[ExtractedItem], shop_language: ShopLanguage) -> str:
    top_names = ", ".join(item.sku_name for item in items[:2]) or "fresh kirana stock"
    if shop_language == "mr":
        return f"नमस्कार! आज संध्याकाळी खास ऑफर: {top_names} ताज्या स्टॉकवर आकर्षक सूट. स्टॉक असेपर्यंतच!"
    return (
        f"Namaskar! Aaj evening fresh stock flash offer on {top_names}. "
        "Limited stock today only — reply on WhatsApp to book!"
    )


def _fallback_supplier_text(items: list[ExtractedItem], shop_language: ShopLanguage) -> str:
    overcharged = [item for item in items if item.overcharge_inr > 0]
    if not overcharged:
        return "Namaskar Sir, aaj chi bill parchi milali aahe. Rates verified, dhanyawad!"
    details = ", ".join(
        f"{item.sku_name} (₹{item.billed_unit_price_inr:.0f} "
        f"vs ₹{(item.baseline_unit_price_inr or 0):.0f})"
        for item in overcharged[:3]
    )
    if shop_language == "mr":
        return (
            f"नमस्कार भाऊ, आजच्या बिलामध्ये {details} चे दर नेहमीपेक्षा जास्त लागले आहेत. "
            "कृपया तपासून पुढच्या बिलात अ‍ॅडजस्टमेंट करा."
        )
    return (
        f"Namaskar Sir, aaj ke bill mein {details} ka rate baseline se zyada laga hai. "
        "Kripya check karke next bill mein credit adjustment kar dijiye."
    )


def compute_verified_analysis(
    raw_output: GeminiExtractionOutput,
    baseline_skus: list[BaselineSku],
    shop_language: ShopLanguage,
) -> AnalyzeSlipResponse:
    verified_items = [
        verify_item_math(raw_item, match_baseline_sku(raw_item, baseline_skus))
        for raw_item in raw_output.extracted_items
    ]
    alerts = build_verified_alerts(verified_items, raw_output, shop_language)

    total_bill_inr = round(
        sum(item.billed_unit_price_inr * item.quantity for item in verified_items),
        2,
    )
    overcharge_sum = sum(item.overcharge_inr for item in verified_items)
    expiry_risk_inr = sum(
        alert.rupee_impact for alert in alerts if alert.category == "expiry_risk"
    )
    total_leakage_detected_inr = round(overcharge_sum + expiry_risk_inr, 2)
    monthly_projected_savings_inr = round(total_leakage_detected_inr * 4.0, 2)

    customer_text = (
        raw_output.customer_flash_sale_text.strip()
        or _fallback_customer_text(verified_items, shop_language)
    )
    supplier_text = (
        raw_output.supplier_pushback_text.strip()
        or _fallback_supplier_text(verified_items, shop_language)
    )

    return AnalyzeSlipResponse(
        extracted_items=verified_items,
        voice_context_summary=raw_output.voice_context_summary.strip(),
        margin_alerts=alerts,
        whatsapp_actions=WhatsAppActions(
            customer_flash_sale_text=customer_text,
            customer_wa_deeplink=build_whatsapp_deeplink(customer_text),
            supplier_pushback_text=supplier_text,
            supplier_wa_deeplink=build_whatsapp_deeplink(supplier_text),
        ),
        summary_metrics=SummaryMetrics(
            total_bill_inr=total_bill_inr,
            total_leakage_detected_inr=total_leakage_detected_inr,
            monthly_projected_savings_inr=monthly_projected_savings_inr,
        ),
    )
