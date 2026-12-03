# Dec 4 Pre-Flight Test Fixtures Plan

This directory holds non-code test assets prepared on **December 4, 2026** so the Dec 5 sprint on the Pune Metro can run realistic end-to-end tests offline/on patchy 5G.

## 1. Three Handwritten Supplier Slip Photos (*Parchis*)
Capture or stage 3 realistic mobile-camera JPEG photos (`< 10 MB` each):

1. `bill_01_price_creep_marathi.jpg`
   - **Scenario:** Clean handwritten Marathi/Hinglish wholesale slip with 5–6 kirana staples (Sunflower Oil 1L, Toor Dal 1kg, Basmati Rice 1kg, Amul Butter 100g, Milk 500ml) where 2 items have a silent +8% to +15% unit-price hike over baseline.
   - **Tests:** OCR accuracy, unit normalization, deterministic overcharge math, and polite supplier pushback text.
2. `bill_02_mixed_units_expiry_combo.jpg`
   - **Scenario:** Slightly crumpled thermal/handwritten bill with mixed units (`peti`, `pkt`, `kg`) paired with a 15-second Marathi/Hinglish voice note (`voice_02_expiry.m4a`) mentioning 12 milk packets and 4 paneer packs expiring tonight.
   - **Tests:** Vision + Audio fusion, `expiry_risk` alert generation, Marathi/Hinglish customer flash-sale broadcast + `wa.me` deep link, and `gemini-nano-banana-2.1` poster generation.
3. `bill_03_low_legibility_edge_case.jpg`
   - **Scenario:** Dim-lit, rushed handwriting with one unfamiliar SKU not in the baseline ledger and one ambiguous quantity.
   - **Tests:** Honest low `confidence` scoring, `canonical_sku_id: null` handling without hallucinated baseline matches, and graceful non-crashing UI display.

## 2. `baseline_ledger.json` Schema (Prepared on Dec 4)
Must conform strictly to `LedgerResponse` in `specs/openapi.yaml`:

```json
{
  "shop_name": "Shree Ganesh Kirana & General Stores",
  "city": "Pune",
  "currency": "INR",
  "baseline_skus": [
    {
      "canonical_sku_id": "sunflower_oil_1l",
      "display_name": "Sunflower Oil 1L",
      "aliases": ["Surya Tel", "Fortune Oil 1L", "Tel 1L"],
      "unit": "1L",
      "baseline_unit_price_inr": 132.0,
      "category": "oil_ghee"
    }
  ],
  "historical_invoices": [
    {
      "invoice_id": "INV-2026-1128",
      "date_iso": "2026-11-28",
      "supplier_name": "Mahalaxmi Wholesale Traders, Market Yard Pune",
      "total_inr": 8450.0,
      "leakage_detected_inr": 310.0
    }
  ]
}
```
