import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Mic,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import type {
  AnalyzeSlipResponse,
  GeneratePosterResponse,
  MarginAlert,
} from "../types/api";

interface ResultsDashboardProps {
  result: AnalyzeSlipResponse | null;
  isAnalyzing: boolean;
  loadingStage: number;
  error: { code: string; message: string } | null;
  poster: GeneratePosterResponse | null;
  isGeneratingPoster: boolean;
  posterError: string | null;
  onRetryAudit: () => void;
  onRunFirstSample: () => void;
  onGeneratePoster: () => void;
}

const LOADING_LABELS = [
  "Reading handwritten parchi with Gemini 4 Hydrogen Vision...",
  "Fusing voice note & kirana baseline catalog...",
  "Running deterministic Python ₹ margin-math verification...",
];

function severityBadgeStyles(severity: MarginAlert["severity"]): string {
  if (severity === "high") {
    return "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]";
  }
  if (severity === "medium") {
    return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
  }
  return "border-[#E2D9C8] bg-[#F2ECE0] text-[#57534E]";
}

function categoryLabel(category: MarginAlert["category"]): string {
  if (category === "price_creep") return "Price Creep";
  if (category === "expiry_risk") return "Expiry Risk";
  return "Udhaar Leak";
}

export function ResultsDashboard({
  result,
  isAnalyzing,
  loadingStage,
  error,
  poster,
  isGeneratingPoster,
  posterError,
  onRetryAudit,
  onRunFirstSample,
  onGeneratePoster,
}: ResultsDashboardProps) {
  const [copiedTarget, setCopiedTarget] = useState<"customer" | "supplier" | null>(
    null
  );

  async function copyMessage(target: "customer" | "supplier", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
    }
  }

  if (isAnalyzing) {
    return (
      <section className="ledger-card flex min-h-[380px] flex-col items-center justify-center rounded-2xl p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF5F0] text-[#C84B17]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <h2 className="font-display mt-4 text-xl font-bold text-[#1C1917]">
          Auditing Supplier Slip Live
        </h2>
        <p className="mt-1.5 max-w-md text-sm font-medium text-[#57534E]">
          {LOADING_LABELS[loadingStage] ?? LOADING_LABELS[0]}
        </p>
        <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className={`h-2 rounded-full transition-colors ${
                idx <= loadingStage ? "bg-[#C84B17]" : "bg-[#E2D9C8]"
              }`}
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#B91C1C]" />
          <div className="min-w-0 flex-1">
            <span className="font-mono-num inline-block rounded bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-bold text-[#991B1B]">
              {error.code}
            </span>
            <h2 className="mt-1 text-base font-bold text-[#7F1D1D]">
              Bill Audit Could Not Complete
            </h2>
            <p className="mt-1 text-sm text-[#991B1B]">{error.message}</p>
            <button
              type="button"
              onClick={onRetryAudit}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#991B1B]"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Audit
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="ledger-card flex min-h-[380px] flex-col justify-between rounded-2xl p-6">
        <div>
          <span className="inline-block rounded-full border border-[#E2D9C8] bg-[#F2ECE0] px-3 py-1 text-xs font-semibold text-[#57534E]">
            Ready for Live Multimodal Audit
          </span>
          <h2 className="font-display mt-3 text-2xl font-bold text-[#1C1917]">
            Catch silent wholesale hikes before paying the distributor.
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#57534E]">
            Pick any 1-click sample bill above or snap a handwritten supplier parchi on the
            left. Gemini 4 Hydrogen extracts items + audio intent, then our Python Margin Guard
            deterministically verifies every rupee overcharge and drafts ready-to-send WhatsApp
            messages.
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="ledger-recessed rounded-xl p-3.5">
              <dt className="text-xs font-bold text-[#1C1917]">1. Native Vision + Audio</dt>
              <dd className="mt-1 text-xs text-[#57534E]">
                Reads Marathi, Hindi &amp; Hinglish parchis alongside voice notes in one call.
              </dd>
            </div>
            <div className="ledger-recessed rounded-xl p-3.5">
              <dt className="text-xs font-bold text-[#1C1917]">2. Deterministic Math</dt>
              <dd className="mt-1 text-xs text-[#57534E]">
                Python verifies every % delta and ₹ overcharge against Pune baseline SKUs.
              </dd>
            </div>
            <div className="ledger-recessed rounded-xl p-3.5">
              <dt className="text-xs font-bold text-[#1C1917]">3. 1-Tap WhatsApp Action</dt>
              <dd className="mt-1 text-xs text-[#57534E]">
                Dispute supplier hikes politely or launch a Nano Banana 2.1 flash-sale poster.
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2D9C8] pt-4">
          <span className="text-xs font-medium text-[#57534E]">
            Fastest judge demo: run Sample 1 (Baner Kirana Bill) right now.
          </span>
          <button
            type="button"
            onClick={onRunFirstSample}
            className="min-h-[44px] rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-bold text-[#FAF6EE] hover:bg-[#332E2A]"
          >
            Run Sample 1 Live &rarr;
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {result.voice_context_summary && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3">
          <Mic className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
              Voice &amp; Context Summary
            </span>
            <p className="mt-0.5 text-sm font-medium text-[#451A03]">
              {result.voice_context_summary}
            </p>
          </div>
        </div>
      )}

      <section aria-label="Margin leak alerts" className="ledger-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1C1917]">
              Margin Leak &amp; CFO Alerts
            </h2>
            <p className="text-xs text-[#57534E]">
              Bill Total: <strong className="font-mono-num text-[#1C1917]">₹{result.summary_metrics.total_bill_inr.toLocaleString("en-IN")}</strong>{" "}
              &middot; Verified Leakage:{" "}
              <strong className="font-mono-num text-[#B91C1C]">
                ₹{result.summary_metrics.total_leakage_detected_inr.toLocaleString("en-IN")}
              </strong>
            </p>
          </div>
          <span className="font-mono-num rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#15803D]">
            Save ₹{result.summary_metrics.monthly_projected_savings_inr.toLocaleString("en-IN")}/mo
          </span>
        </div>

        {result.margin_alerts.length === 0 ? (
          <div className="mt-3 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-sm font-medium text-[#14532D]">
            All matched SKU prices are at or below Pune wholesale baseline rates. Zero leakage detected.
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            {result.margin_alerts.map((alert, index) => (
              <div
                key={`${alert.category}-${index}`}
                className="flex flex-col gap-2 rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${severityBadgeStyles(alert.severity)}`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {alert.severity}
                    </span>
                    <span className="text-xs font-bold text-[#1C1917]">
                      {categoryLabel(alert.category)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#1C1917]">{alert.plain_explanation}</p>
                </div>
                <div className="font-mono-num shrink-0 rounded-lg bg-[#FFFDF9] px-3 py-1.5 text-right border border-[#E2D9C8]">
                  <span className="block text-[10px] font-semibold uppercase text-[#57534E]">
                    Impact
                  </span>
                  <span className="text-base font-bold text-[#B91C1C]">
                    ₹{alert.rupee_impact.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Line-item audit table" className="ledger-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#1C1917]">
            Verified Line-Item Audit
          </h2>
          <span className="font-mono-num text-xs font-semibold text-[#57534E]">
            {result.extracted_items.length} SKUs parsed
          </span>
        </div>

        <div className="mt-3 overflow-x-auto rounded-xl border border-[#E2D9C8]">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead className="bg-[#F2ECE0] text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
              <tr>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Billed ₹</th>
                <th className="px-3 py-2.5 text-right">Baseline ₹</th>
                <th className="px-3 py-2.5 text-right">Delta %</th>
                <th className="px-3 py-2.5 text-right">Overcharge ₹</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D9C8] bg-[#FFFDF9]">
              {result.extracted_items.map((item, idx) => {
                const isHike = item.overcharge_inr > 0;
                const isDiscount =
                  item.price_delta_pct !== null && item.price_delta_pct < 0;
                return (
                  <tr key={`${item.sku_name}-${idx}`} className={isHike ? "bg-[#FEF2F2]/55" : ""}>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#1C1917]">{item.sku_name}</div>
                      <div className="text-[11px] text-[#57534E]">
                        {item.canonical_sku_id
                          ? `Matched · ${(item.confidence * 100).toFixed(0)}% OCR`
                          : `Unlisted SKU · ${(item.confidence * 100).toFixed(0)}% OCR`}
                      </div>
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-[#1C1917]">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right font-semibold text-[#1C1917]">
                      ₹{item.billed_unit_price_inr.toFixed(0)}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-[#57534E]">
                      {item.baseline_unit_price_inr !== null
                        ? `₹${item.baseline_unit_price_inr.toFixed(0)}`
                        : "—"}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right font-bold">
                      {item.price_delta_pct === null ? (
                        <span className="text-[#8A8277]">N/A</span>
                      ) : isHike ? (
                        <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[#B91C1C]">
                          +{item.price_delta_pct.toFixed(1)}%
                        </span>
                      ) : isDiscount ? (
                        <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[#15803D]">
                          {item.price_delta_pct.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[#57534E]">0.0%</span>
                      )}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right font-bold">
                      {isHike ? (
                        <span className="text-[#B91C1C]">₹{item.overcharge_inr.toFixed(0)}</span>
                      ) : (
                        <span className="text-[#57534E]">₹0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="One-click WhatsApp action hub" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="ledger-card flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#15803D]" />
              <h3 className="text-sm font-bold text-[#1C1917]">
                Customer Flash-Sale Broadcast
              </h3>
            </div>
            <p className="mt-2 whitespace-pre-line rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3 text-sm text-[#1C1917]">
              {result.whatsapp_actions.customer_flash_sale_text}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                copyMessage("customer", result.whatsapp_actions.customer_flash_sale_text)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] px-3.5 text-xs font-bold text-[#1C1917] hover:border-[#1C1917]"
            >
              {copiedTarget === "customer" ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Text
                </>
              )}
            </button>
            <a
              href={result.whatsapp_actions.customer_wa_deeplink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-xs font-bold text-white hover:bg-[#166534]"
            >
              Send on WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="ledger-card flex flex-col justify-between rounded-2xl p-4">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#C84B17]" />
              <h3 className="text-sm font-bold text-[#1C1917]">
                Supplier Rate-Dispute Pushback
              </h3>
            </div>
            <p className="mt-2 whitespace-pre-line rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3 text-sm text-[#1C1917]">
              {result.whatsapp_actions.supplier_pushback_text}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                copyMessage("supplier", result.whatsapp_actions.supplier_pushback_text)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] px-3.5 text-xs font-bold text-[#1C1917] hover:border-[#1C1917]"
            >
              {copiedTarget === "supplier" ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Text
                </>
              )}
            </button>
            <a
              href={result.whatsapp_actions.supplier_wa_deeplink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C84B17] px-4 text-xs font-bold text-[#FAF6EE] hover:bg-[#A83B0F]"
            >
              Send Pushback on WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      <section aria-label="WhatsApp promo poster studio" className="ledger-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#C84B17]" />
              <h3 className="font-display text-lg font-bold text-[#1C1917]">
                WhatsApp Promo Poster Studio
              </h3>
            </div>
            <p className="text-xs text-[#57534E]">
              1:1 high-contrast Pune retail flash-sale circular powered by Gemini Nano Banana 2.1
            </p>
          </div>
          <button
            type="button"
            disabled={isGeneratingPoster}
            onClick={onGeneratePoster}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-bold text-[#FAF6EE] hover:bg-[#332E2A] disabled:opacity-60"
          >
            {isGeneratingPoster ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Poster...
              </>
            ) : (
              "Generate Flash-Sale Poster (Nano Banana 2.1)"
            )}
          </button>
        </div>

        {posterError && (
          <p className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
            {posterError}
          </p>
        )}

        {poster && (
          <div className="mt-4 flex flex-col items-start gap-4 rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-4 sm:flex-row sm:items-center">
            <img
              src={poster.image_data_url}
              alt="Generated WhatsApp flash-sale poster"
              className="w-full max-w-[320px] rounded-xl border border-[#E2D9C8] bg-white shadow-sm"
            />
            <div className="flex flex-col gap-2.5">
              <span className="inline-flex w-fit items-center rounded-full border border-[#D8CEBC] bg-[#FFFDF9] px-2.5 py-0.5 text-[11px] font-bold text-[#1C1917]">
                {poster.poster_source === "gemini-nano-banana-2.1"
                  ? "Rendered live by gemini-nano-banana-2.1"
                  : "Graceful crisp SVG fallback (model quota/offline)"}
              </span>
              <p className="text-xs text-[#57534E]">
                Sized 1:1 for WhatsApp Status &amp; neighborhood customer groups.
              </p>
              <a
                href={poster.image_data_url}
                download={
                  poster.mime_type === "image/svg+xml"
                    ? "dukaan-cfo-offer-poster.svg"
                    : "dukaan-cfo-offer-poster.png"
                }
                className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534]"
              >
                <Download className="h-4 w-4" />
                Download Poster
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
