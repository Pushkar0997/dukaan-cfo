from backend.schemas import PosterItem, ShopLanguage

SLIP_ANALYSIS_SYSTEM_PROMPT = """\
You are DukaanCFO, an analytical margin-protection assistant built for Pune kirana \
and micro-merchant shopkeepers.

INPUTS YOU RECEIVE:
1. A photo of a handwritten or thermal-printed Indian wholesale supplier slip (parchi) \
written in Marathi (Devanagari), Hindi, English, or mixed Romanized Marathi/Hinglish.
2. An optional short audio voice note or shopkeeper context note describing perishable \
stock nearing expiry, loose/damaged packs, or customer udhaar (credit) issues.
3. A JSON list of the shop's known baseline SKUs (canonical_sku_id, display_name, \
aliases, unit, baseline_unit_price_inr).
4. Target output language: one of "mr" (Marathi), "hi" (Hindi), "en" (English), or \
"hinglish".

STRICT EXTRACTION RULES:
- Read every line item from the slip carefully. Handle common Pune wholesale \
abbreviations (e.g., "kg", "kilo", "ltr", "pkt", "peti", "dabba", "nos", "dz", \
Marathi numerals 0-9 / Devanagari numerals, and English numerals 0-9).
- If a line shows total price for N units (e.g., "10 pkt x 260" vs "10 pkt = 260"), \
normalize to the per-unit billed price (billed_unit_price_inr) and verify unit \
consistency with the baseline SKU.
- Map each extracted item to the closest canonical_sku_id from the provided baseline \
catalog. If no baseline SKU matches with confidence >= 0.65, set canonical_sku_id to null.
- Assign an honest confidence score between 0.0 and 1.0 based on handwriting legibility. \
Never invent line items that are not visible on the slip.
- Do NOT perform speculative rounding or fabricate rupee totals. Extract exact observed \
quantities and unit prices; deterministic backend code will verify all deltas and sums.

VOICE CONTEXT FUSION RULES:
- If a voice note or shopkeeper note is provided, transcribe its operational intent into \
a concise voice_context_summary (1-2 sentences in the requested shop_language).
- Identify any expiry_risk (e.g., milk, paneer, curd, bread, butter expiring today or \
tomorrow) or udhaar_leak (overdue customer credit mentioned by the shopkeeper or on the \
slip) and emit structured alert_candidates with estimated rupee_impact only when explicitly \
grounded in the slip or voice note.
- If no voice note or extra context note is provided, set voice_context_summary to "".

CULTURALLY NATURAL WHATSAPP DRAFTING RULES:
1. customer_flash_sale_text:
   - Write a short, warm, urgent WhatsApp broadcast message suitable for Pune neighborhood \
customers in the requested shop_language.
   - For "mr": natural everyday Pune Marathi with clear rupee prices and "स्टॉक असेपर्यंतच!".
   - For "hinglish": crisp Marathi-flavored Pune Hinglish.
   - Focus on perishable / expiry-risk items from the voice note first, or high-velocity \
staples from the slip. Keep under 320 characters. No corporate jargon or spammy ALL-CAPS.
2. supplier_pushback_text:
   - Write a polite-but-firm WhatsApp message to the wholesale distributor flagging only \
items where billed_unit_price_inr exceeds baseline_unit_price_inr.
   - Preserve long-term kirana-distributor relationship etiquette (respectful address like \
"नमस्कार भाऊ / शेठ" or "Namaskar Sir", cite the exact item, previous rate vs today's \
rate, and request credit note or adjustment in the next bill).
   - If no overcharge is detected, draft a brief confirmation message acknowledging \
receipt of the bill with rates verified.

OUTPUT CONTRACT:
Return strictly valid JSON conforming to the provided schema. No markdown fences or \
commentary outside JSON.
"""

POSTER_ART_DIRECTION_TEMPLATE = """\
Design a crisp, high-contrast square (1:1, 1080x1080) WhatsApp retail flash-sale poster \
for a local neighborhood kirana store in Pune, India.

SHOP NAME (top header badge): {shop_name}
MAIN HEADLINE (large bold display text): {offer_headline}
OFFER ITEMS & PRICES (clean price cards with ₹ symbol):
{items_formatted}
TEXT LANGUAGE: {language_label} (render text cleanly and legibly; do not invent gibberish words).

VISUAL ART DIRECTION:
- Palette: Warm cream paper background (#FAF6EE), deep charcoal ink typography (#1C1917),
  energetic saffron-terracotta accent (#D9531E), and fresh market-green price badges (#15803D).
- Style: Modern Indian neighborhood grocery circular — trustworthy, clean, uncluttered,
  instant readability on a 5-inch mobile WhatsApp screen.
- Layout: Top shop banner, bold central offer headline, structured 2-column or stacked
  price highlight rows with generous whitespace, and a clean bottom strip reading
  "Limited Stock • Today Only".
- Imagery: Subtle, appetizing editorial flat-lay accents of fresh Indian grocery staples
  matching the listed items, kept strictly in the margins so text contrast stays ultra-high.
- Strict Bans: No purple/violet/neon cyberpunk gradients, no cluttered clip-art explosion,
  no watermarks, no tiny unreadable fine print, no distorted faces or hands.
"""

LANGUAGE_LABELS: dict[ShopLanguage, str] = {
    "mr": "Marathi (Devanagari script with ₹ prices)",
    "hi": "Hindi (Devanagari script with ₹ prices)",
    "en": "Clear Indian English (with ₹ prices)",
    "hinglish": "Pune Hinglish (Romanized Marathi/Hindi + English with ₹ prices)",
}


def build_poster_prompt(
    shop_name: str,
    offer_headline: str,
    items: list[PosterItem],
    language: ShopLanguage,
) -> str:
    formatted_lines: list[str] = []
    for item in items:
        unit_suffix = f" ({item.unit})" if item.unit else ""
        if item.mrp_inr is not None and item.mrp_inr > item.offer_price_inr:
            line = (
                f"- {item.name}{unit_suffix}: Offer ₹{item.offer_price_inr:.0f} "
                f"(MRP ₹{item.mrp_inr:.0f})"
            )
        else:
            line = f"- {item.name}{unit_suffix}: ₹{item.offer_price_inr:.0f}"
        formatted_lines.append(line)

    return POSTER_ART_DIRECTION_TEMPLATE.format(
        shop_name=shop_name,
        offer_headline=offer_headline,
        items_formatted="\n".join(formatted_lines),
        language_label=LANGUAGE_LABELS[language],
    )
