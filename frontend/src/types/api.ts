export type ShopLanguage = "mr" | "hi" | "en" | "hinglish";

export type SkuCategory =
  | "oil_ghee"
  | "pulses_grains"
  | "dairy_perishable"
  | "packaged_fmcg";

export interface BaselineSku {
  canonical_sku_id: string;
  display_name: string;
  aliases: string[];
  unit: string;
  baseline_unit_price_inr: number;
  category: SkuCategory;
}

export interface HistoricalInvoice {
  invoice_id: string;
  date_iso: string;
  supplier_name: string;
  total_inr: number;
  leakage_detected_inr: number;
}

export interface LedgerResponse {
  shop_name: string;
  city: string;
  currency: "INR";
  baseline_skus: BaselineSku[];
  historical_invoices: HistoricalInvoice[];
}

export interface ExtractedItem {
  sku_name: string;
  canonical_sku_id: string | null;
  quantity: number;
  unit: string;
  billed_unit_price_inr: number;
  baseline_unit_price_inr: number | null;
  price_delta_pct: number | null;
  overcharge_inr: number;
  confidence: number;
}

export interface MarginAlert {
  severity: "high" | "medium" | "low";
  category: "price_creep" | "expiry_risk" | "udhaar_leak";
  rupee_impact: number;
  plain_explanation: string;
}

export interface WhatsAppActions {
  customer_flash_sale_text: string;
  customer_wa_deeplink: string;
  supplier_pushback_text: string;
  supplier_wa_deeplink: string;
}

export interface SummaryMetrics {
  total_bill_inr: number;
  total_leakage_detected_inr: number;
  monthly_projected_savings_inr: number;
}

export interface AnalyzeSlipResponse {
  extracted_items: ExtractedItem[];
  voice_context_summary: string;
  margin_alerts: MarginAlert[];
  whatsapp_actions: WhatsAppActions;
  summary_metrics: SummaryMetrics;
}

export interface PosterItem {
  name: string;
  mrp_inr?: number | null;
  offer_price_inr: number;
  unit?: string;
}

export interface GeneratePosterRequest {
  offer_headline: string;
  items: PosterItem[];
  language: ShopLanguage;
  shop_name: string;
}

export interface GeneratePosterResponse {
  image_base64: string;
  mime_type: string;
  image_data_url: string;
  model_used: string;
  poster_source: "gemini-nano-banana-2.1" | "fallback_svg";
}

export interface SampleBillPreset {
  id: string;
  shortTitle: string;
  subtitle: string;
  imageUrl: string;
  fileName: string;
  defaultLanguage: ShopLanguage;
  contextNote: string;
}
