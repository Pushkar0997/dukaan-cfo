import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  IndianRupee,
  Loader2,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import type {
  AnalyzeSlipResponse,
  GeneratePosterResponse,
  PosterItem,
  ShopLanguage,
} from "../types/api";

interface ResultsDashboardProps {
  analysis: AnalyzeSlipResponse;
  shopName: string;
  language: ShopLanguage;
  onGeneratePoster: (headline: string, items: PosterItem[]) => Promise<void>;
  poster: GeneratePosterResponse | null;
  isGeneratingPoster: boolean;
  posterError: string | null;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function severityStyles(severity: "high" | "medium" | "low"): string {
  if (severity === "high") return "border-red-200 bg-red-50 text-red-900";
  if (severity === "medium") return "border-amber-200 bg-amber-50 text-amber-900";
  return "border-stone-200 bg-stone-50 text-stone-800";
}

export function ResultsDashboard({
  analysis,
  shopName,
  language,
  onGeneratePoster,
  poster,
  isGeneratingPoster,
  posterError,
}: ResultsDashboardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handlePosterClick = async () => {
    const topItems: PosterItem[] = analysis.extracted_items.slice(0, 4).map((item) => ({
      name: item.sku_name,
      mrp_inr: item.billed_unit_price_inr,
      offer_price_inr: Math.max(1, Math.round(item.billed_unit_price_inr * 0.92)),
      unit: item.unit,
    }));
    const headline =
      language === "mr"
        ? "आज संध्याकाळी खास फ्रेश स्टॉक ऑफर!"
        : "Aaj Evening Fresh Stock Flash Offer!";
    await onGeneratePoster(headline, topItems);
  };

  const { summary_metrics: metrics, whatsapp_actions: wa } = analysis;

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-1 text-xs font-medium text-stone-500">
            <IndianRupee className="h-3.5 w-3.5" />
            Total Bill
          </div>
          <p className="mt-1 text-lg font-bold text-stone-900 sm:text-xl">
            {formatInr(metrics.total_bill_inr)}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 shadow-xs">
          <div className="flex items-center gap-1 text-xs font-medium text-red-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            Leakage Found
          </div>
          <p className="mt-1 text-lg font-bold text-red-700 sm:text-xl">
            {formatInr(metrics.total_leakage_detected_inr)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-xs">
          <div className="flex items-center gap-1 text-xs font-medium text-[#15803D]">
            <TrendingUp className="h-3.5 w-3.5" />
            Monthly Savings
          </div>
          <p className="mt-1 text-lg font-bold text-[#15803D] sm:text-xl">
            {formatInr(metrics.monthly_projected_savings_inr)}
          </p>
        </div>
      </section>

      {analysis.voice_context_summary && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Voice Context Captured
          </p>
          <p className="mt-1 text-sm text-stone-800">{analysis.voice_context_summary}</p>
        </section>
      )}

      {analysis.margin_alerts.length > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
          <h3 className="text-sm font-semibold text-stone-900">Verified Margin Alerts</h3>
          <div className="mt-2.5 space-y-2">
            {analysis.margin_alerts.map((alert, idx) => (
              <div
                key={`${alert.category}-${idx}`}
                className={`rounded-xl border p-3 ${severityStyles(alert.severity)}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase">
                  <span>{alert.category.replace("_", " ")}</span>
                  <span>Impact: {formatInr(alert.rupee_impact)}</span>
                </div>
                <p className="mt-1 text-sm">{alert.plain_explanation}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">Verified Line Items</h3>
          <span className="text-xs text-stone-500">Python Math Guard Verified</span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500">
                <th className="pb-2 font-medium">Item</th>
                <th className="pb-2 font-medium">Qty</th>
                <th className="pb-2 font-medium">Billed</th>
                <th className="pb-2 font-medium">Base</th>
                <th className="pb-2 text-right font-medium">Overcharge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {analysis.extracted_items.map((item, idx) => (
                <tr key={`${item.sku_name}-${idx}`}>
                  <td className="py-2.5 pr-2">
                    <p className="font-medium text-stone-900">{item.sku_name}</p>
                    <p className="text-[11px] text-stone-500">
                      Conf {Math.round(item.confidence * 100)}%
                      {item.canonical_sku_id ? "" : " • Unmatched SKU"}
                    </p>
                  </td>
                  <td className="py-2.5 pr-2 text-stone-700">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="py-2.5 pr-2 font-medium text-stone-900">
                    {formatInr(item.billed_unit_price_inr)}
                  </td>
                  <td className="py-2.5 pr-2 text-stone-600">
                    {item.baseline_unit_price_inr !== null
                      ? formatInr(item.baseline_unit_price_inr)
                      : "—"}
                  </td>
                  <td className="py-2.5 text-right font-semibold">
                    {item.overcharge_inr > 0 ? (
                      <span className="text-red-700">
                        +{formatInr(item.overcharge_inr)}
                        {item.price_delta_pct !== null ? ` (+${item.price_delta_pct}%)` : ""}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> OK
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">Supplier Pushback</h3>
            <button
              type="button"
              onClick={() => void copyText("supplier", wa.supplier_pushback_text)}
              className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200"
            >
              {copiedKey === "supplier" ? (
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === "supplier" ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-2 whitespace-pre-line rounded-xl bg-[#FAF6EE] p-3 text-sm text-stone-800">
            {wa.supplier_pushback_text}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">Customer Flash-Sale</h3>
            <button
              type="button"
              onClick={() => void copyText("customer", wa.customer_flash_sale_text)}
              className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200"
            >
              {copiedKey === "customer" ? (
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === "customer" ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-2 whitespace-pre-line rounded-xl bg-[#FAF6EE] p-3 text-sm text-stone-800">
            {wa.customer_flash_sale_text}
          </p>
          <a
            href={wa.customer_wa_deeplink}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Send on WhatsApp (wa.me)
          </a>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              1:1 WhatsApp Flash-Sale Poster
            </h3>
            <p className="text-xs text-stone-500">
              Generated for {shopName} using gemini-nano-banana-2.1
            </p>
          </div>
          <button
            type="button"
            disabled={isGeneratingPoster || analysis.extracted_items.length === 0}
            onClick={() => void handlePosterClick()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:bg-stone-300"
          >
            {isGeneratingPoster ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Designing Poster...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Promo Poster
              </>
            )}
          </button>
        </div>

        {posterError && <p className="mt-2.5 text-xs text-red-600">{posterError}</p>}

        {poster && (
          <div className="mt-4 flex flex-col items-center gap-3">
            <img
              src={poster.image_data_url}
              alt="WhatsApp flash sale poster"
              className="w-full max-w-sm rounded-xl border border-stone-200 shadow-sm"
            />
            <a
              href={poster.image_data_url}
              download="dukaan-cfo-flash-sale.png"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#bf4516]"
            >
              <Download className="h-3.5 w-3.5" />
              Download Poster PNG
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
