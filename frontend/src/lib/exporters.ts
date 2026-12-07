import type { AnalyzeSlipResponse } from "../types/api";
import { inr, pct } from "./format";

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function auditToCsv(result: AnalyzeSlipResponse): string {
  const header = [
    "item",
    "quantity",
    "unit",
    "billed_rate_inr",
    "baseline_rate_inr",
    "delta_pct",
    "overcharge_inr",
    "read_confidence",
  ];
  const rows = result.extracted_items.map((it) => [
    it.sku_name,
    it.quantity,
    it.unit,
    it.billed_unit_price_inr,
    it.baseline_unit_price_inr,
    it.price_delta_pct === null ? null : Number(it.price_delta_pct.toFixed(2)),
    it.overcharge_inr,
    Number(it.confidence.toFixed(2)),
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
}

export function downloadText(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Plain-text summary a shopkeeper can paste to a partner or accountant. */
export function auditSummaryText(result: AnalyzeSlipResponse, shopName: string): string {
  const m = result.summary_metrics;
  const hikes = result.extracted_items.filter((i) => i.overcharge_inr > 0);
  const lines = [
    `${shopName} · supplier bill check`,
    `Bill total: ${inr(m.total_bill_inr)}`,
    `Overcharged: ${inr(m.total_leakage_detected_inr)} (≈ ${inr(m.monthly_projected_savings_inr)}/month if it continues)`,
  ];
  if (hikes.length > 0) {
    lines.push("", "Items above Pune baseline:");
    for (const h of hikes) {
      const delta = h.price_delta_pct === null ? "" : ` (${pct(h.price_delta_pct)})`;
      const base = h.baseline_unit_price_inr === null ? "—" : inr(h.baseline_unit_price_inr);
      lines.push(
        `• ${h.sku_name}: billed ${inr(h.billed_unit_price_inr)} vs ${base}${delta} → ${inr(h.overcharge_inr)} extra`
      );
    }
  }
  return lines.join("\n");
}
