import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Copy,
  FileDown,
  Mic,
  Plus,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { inr, pct } from "../lib/format";
import type { AnalyzeSlipResponse, ExtractedItem, MarginAlert } from "../types/api";

const LOW_CONFIDENCE = 0.8;

export function Verdict(props: {
  result: AnalyzeSlipResponse;
  label: string;
  onSendDispute: () => void;
}) {
  const m = props.result.summary_metrics;
  const items = props.result.extracted_items;
  const hikes = items.filter((i) => i.overcharge_inr > 0).length;
  const leaking = m.total_leakage_detected_inr > 0;

  return (
    <section aria-labelledby="verdict-title" className="surface rise overflow-hidden">
      <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`stamp ${leaking ? "text-leak" : "text-save"}`}>
              {leaking ? "Overcharged" : "Clean bill"}
            </span>
            <span className="truncate text-sm text-ink-3">{props.label}</span>
          </div>
          <h2 id="verdict-title" className="mt-4">
            <span className="sr-only">Verdict: </span>
            <span
              className={`num block text-[44px] font-semibold leading-none tracking-tight sm:text-[56px] ${
                leaking ? "text-leak" : "text-save"
              }`}
            >
              {inr(m.total_leakage_detected_inr)}
            </span>
            <span className="font-display mt-2 block text-xl font-medium text-ink">
              {leaking ? "paid extra on this bill" : "nothing overcharged on this bill"}
            </span>
          </h2>
          <p className="mt-2 max-w-[52ch] text-[15px] text-ink-2">
            Bill total <span className="num font-semibold text-ink">{inr(m.total_bill_inr)}</span>
            {" · "}
            {hikes} of {items.length} items above your baseline rate
          </p>
        </div>

        {leaking && (
          <div className="shrink-0 sm:w-[240px]">
            <div className="rounded-xl border border-save/30 bg-save-wash px-4 py-3">
              <p className="text-xs font-semibold text-save">If this keeps happening</p>
              <p className="num mt-0.5 text-2xl font-semibold text-save-strong">
                {inr(m.monthly_projected_savings_inr)}
                <span className="font-sans text-sm font-medium"> /month</span>
              </p>
            </div>
            <button
              type="button"
              onClick={props.onSendDispute}
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-save px-4 text-[15px] font-semibold text-white hover:bg-save-strong"
            >
              Dispute on WhatsApp
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function RateCell({ item }: { item: ExtractedItem }) {
  const hike = item.overcharge_inr > 0;
  const base = item.baseline_unit_price_inr;
  if (base === null) {
    return (
      <span className="num text-sm">
        {inr(item.billed_unit_price_inr)}
        <span className="ml-2 font-sans text-xs text-ink-3">no baseline</span>
      </span>
    );
  }
  if (hike) {
    return (
      <span
        className="inline-flex items-baseline gap-2"
        aria-label={`Billed ${inr(item.billed_unit_price_inr)}, baseline ${inr(base)}`}
      >
        <s className="num text-sm text-ink-2 decoration-leak decoration-2">{inr(item.billed_unit_price_inr)}</s>
        <span className="hand text-lg leading-none text-leak">{inr(base)}</span>
      </span>
    );
  }
  return (
    <span className="num text-sm">
      {inr(item.billed_unit_price_inr)}
      <span className="ml-2 font-sans text-xs text-ink-3">base {inr(base)}</span>
    </span>
  );
}

function DeltaPill({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-ink-3">n/a</span>;
  const cls =
    value > 0.05
      ? "bg-leak-wash text-leak"
      : value < -0.05
        ? "bg-save-wash text-save"
        : "bg-sunk text-ink-2";
  return <span className={`num rounded px-1.5 py-0.5 text-xs font-semibold ${cls}`}>{pct(value)}</span>;
}

export function LineItems({ result }: { result: AnalyzeSlipResponse }) {
  const [onlyHikes, setOnlyHikes] = useState(false);
  const items = result.extracted_items;
  const hikeCount = items.filter((i) => i.overcharge_inr > 0).length;
  const shown = useMemo(
    () => (onlyHikes ? items.filter((i) => i.overcharge_inr > 0) : items),
    [items, onlyHikes]
  );

  return (
    <section aria-labelledby="items-title" className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5">
        <div>
          <h3 id="items-title" className="font-display text-xl font-semibold">
            Line by line
          </h3>
          <p className="text-sm text-ink-2">
            Red pen shows the rate you normally pay.
          </p>
        </div>
        {hikeCount > 0 && hikeCount < items.length && (
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line-strong px-3 text-sm font-semibold has-[:checked]:border-leak has-[:checked]:bg-leak-wash has-[:checked]:text-leak">
            <input
              type="checkbox"
              checked={onlyHikes}
              onChange={(e) => setOnlyHikes(e.target.checked)}
              className="size-4"
            />
            Only overcharged ({hikeCount})
          </label>
        )}
      </div>

      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1fr)_170px_76px_92px] gap-4 border-y border-line bg-paper px-5 py-2 sm:grid"
      >
        <span className="eyebrow">Item</span>
        <span className="eyebrow">Rate</span>
        <span className="eyebrow text-right">Change</span>
        <span className="eyebrow text-right">Extra</span>
      </div>

      <ul className="ruled divide-y divide-line border-t border-line sm:border-t-0">
        {shown.map((item, idx) => {
          const hike = item.overcharge_inr > 0;
          const unsure = item.confidence < LOW_CONFIDENCE;
          return (
            <li
              key={`${item.sku_name}-${idx}`}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_170px_76px_92px] ${
                hike ? "bg-leak-wash/50" : "bg-card/70"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.sku_name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
                  <span className="num">
                    {item.quantity} {item.unit}
                  </span>
                  {!item.canonical_sku_id && (
                    <span className="rounded bg-sunk px-1.5 py-0.5 text-ink-2">Not in rate card</span>
                  )}
                  {unsure && (
                    <span className="inline-flex items-center gap-1 rounded bg-warn-wash px-1.5 py-0.5 font-semibold text-warn">
                      <AlertTriangle className="size-3" />
                      Unclear writing, re-check ({Math.round(item.confidence * 100)}%)
                    </span>
                  )}
                </p>
              </div>
              <div className="order-last col-span-2 flex items-center gap-3 sm:order-none sm:col-span-1">
                <RateCell item={item} />
                <span className="sm:hidden">
                  <DeltaPill value={item.price_delta_pct} />
                </span>
              </div>
              <div className="hidden text-right sm:block">
                <DeltaPill value={item.price_delta_pct} />
              </div>
              <p className={`num text-right text-[15px] font-semibold ${hike ? "text-leak" : "text-ink-3"}`}>
                {hike ? `+${inr(item.overcharge_inr)}` : "₹0"}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-4 border-t-2 border-ink/80 bg-card px-5 py-3">
        <span className="text-sm font-semibold">
          Total <span className="num font-normal text-ink-2">{inr(result.summary_metrics.total_bill_inr)}</span>
        </span>
        <span className="num text-[15px] font-semibold text-leak">
          +{inr(result.summary_metrics.total_leakage_detected_inr)} extra
        </span>
      </div>
    </section>
  );
}

const ALERT_META: Record<MarginAlert["category"], { label: string; Icon: typeof Clock }> = {
  price_creep: { label: "Rate hike", Icon: TrendingUp },
  expiry_risk: { label: "Expiring stock", Icon: Clock },
  udhaar_leak: { label: "Udhaar pending", Icon: Wallet },
};

const SEVERITY_ORDER: Record<MarginAlert["severity"], number> = { high: 0, medium: 1, low: 2 };

export function AlertsList({ alerts }: { alerts: MarginAlert[] }) {
  if (alerts.length === 0) return null;
  const sorted = [...alerts].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return (
    <section aria-labelledby="alerts-title" className="surface p-5">
      <h3 id="alerts-title" className="font-display text-xl font-semibold">
        Needs your attention
      </h3>
      <ul className="mt-3 divide-y divide-line">
        {sorted.map((a, i) => {
          const { label, Icon } = ALERT_META[a.category];
          const tone =
            a.severity === "high" ? "text-leak" : a.severity === "medium" ? "text-warn" : "text-ink-2";
          return (
            <li key={`${a.category}-${i}`} className="flex gap-3 py-3 first:pt-1 last:pb-0">
              <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-sunk ${tone}`}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-semibold">{label}</span>
                  <span className={`text-xs font-semibold uppercase tracking-wide ${tone}`}>{a.severity}</span>
                </p>
                <p className="mt-0.5 text-[15px] text-ink-2">{a.plain_explanation}</p>
              </div>
              <p className="num shrink-0 text-[15px] font-semibold">{inr(a.rupee_impact)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HeardNote({ summary }: { summary: string }) {
  if (!summary.trim()) return null;
  return (
    <section aria-label="What we understood from your note" className="flex gap-3 rounded-xl border border-line bg-paper px-4 py-3">
      <Mic className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
      <div>
        <p className="eyebrow">What we understood</p>
        <p className="mt-0.5 text-[15px]">{summary}</p>
      </div>
    </section>
  );
}

export function ProvenanceBar(props: {
  onCopySummary: () => void;
  onDownloadCsv: () => void;
  onNewBill: () => void;
}) {
  return (
    <footer className="flex flex-col gap-3 rounded-xl border border-dashed border-line-strong px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm text-ink-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-save" aria-hidden />
        Items read by Gemini. Every rupee figure recomputed in Python against your baseline rates.
      </p>
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={props.onCopySummary} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold hover:bg-sunk">
          <Copy className="size-4" />
          Copy summary
        </button>
        <button type="button" onClick={props.onDownloadCsv} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold hover:bg-sunk">
          <FileDown className="size-4" />
          CSV
        </button>
        <button type="button" onClick={props.onNewBill} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-accent-strong hover:bg-accent-wash">
          <Plus className="size-4" />
          New bill
        </button>
      </div>
    </footer>
  );
}
