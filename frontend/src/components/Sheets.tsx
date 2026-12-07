import { useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { inr, relativeTime } from "../lib/format";
import { totals, type AuditRecord } from "../lib/history";
import type { LedgerResponse } from "../types/api";
import { Sheet } from "./ui/Sheet";

export function HistorySheet(props: {
  open: boolean;
  onClose: () => void;
  records: AuditRecord[];
  onOpenRecord: (rec: AuditRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}) {
  const t = totals(props.records);
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Past checks" subtitle="Saved on this device only">
      {props.records.length === 0 ? (
        <div className="p-6 text-center">
          <p className="font-semibold">No bills checked yet</p>
          <p className="mt-1 text-sm text-ink-2">Every bill you check is saved here so you can reopen it later.</p>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 border-b border-line">
            <div className="px-5 py-4">
              <dt className="eyebrow">Caught so far</dt>
              <dd className="num mt-1 text-2xl font-semibold text-leak">{inr(t.leakageInr)}</dd>
            </div>
            <div className="border-l border-line px-5 py-4">
              <dt className="eyebrow">Bills checked</dt>
              <dd className="num mt-1 text-2xl font-semibold">{t.bills}</dd>
            </div>
          </dl>
          <ul className="divide-y divide-line">
            {props.records.map((r) => {
              const leak = r.result.summary_metrics.total_leakage_detected_inr;
              return (
                <li key={r.id} className="flex items-center gap-2 px-3 py-1">
                  <button
                    type="button"
                    onClick={() => props.onOpenRecord(r)}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-sunk"
                  >
                    {r.previewUrl ? (
                      <img src={r.previewUrl} alt="" className="size-11 shrink-0 rounded-md border border-line object-cover object-top" />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-md border border-line bg-paper text-xs text-ink-3">
                        bill
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{r.label}</span>
                      <span className="num block text-xs text-ink-3">
                        {relativeTime(r.createdAt)} · {inr(r.result.summary_metrics.total_bill_inr)}
                      </span>
                    </span>
                    <span className={`num shrink-0 text-sm font-semibold ${leak > 0 ? "text-leak" : "text-save"}`}>
                      {leak > 0 ? `+${inr(leak)}` : "clean"}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete check: ${r.label}`}
                    onClick={() => props.onDelete(r.id)}
                    className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-leak-wash hover:text-leak"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line p-5">
            <button
              type="button"
              onClick={props.onClearAll}
              className="min-h-11 rounded-lg px-3 text-sm font-semibold text-leak hover:bg-leak-wash"
            >
              Clear all history
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

const CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "oil_ghee", label: "Oil & ghee" },
  { key: "pulses_grains", label: "Pulses & grains" },
  { key: "dairy_perishable", label: "Dairy" },
  { key: "packaged_fmcg", label: "Packaged" },
];

export function RateCardSheet(props: { open: boolean; onClose: () => void; ledger: LedgerResponse | null }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const skus = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (props.ledger?.baseline_skus ?? []).filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (!q) return true;
      return [s.display_name, ...s.aliases].some((n) => n.toLowerCase().includes(q));
    });
  }, [props.ledger, query, category]);

  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      title="Your rate card"
      subtitle="The baseline rates every bill is checked against"
    >
      {!props.ledger ? (
        <p className="p-6 text-sm text-ink-2">Rate card could not be loaded. Check your connection and reopen.</p>
      ) : (
        <div className="p-5">
          <label htmlFor="rate-search" className="sr-only">
            Search items
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              id="rate-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: tel, dal, Amul…"
              className="min-h-11 w-full rounded-lg border border-line-strong bg-card pl-9 pr-3 text-[15px] focus:border-accent focus:outline-none"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={category === c.key}
                onClick={() => setCategory(c.key)}
                className="min-h-9 rounded-full border border-line-strong px-3 text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-card"
              >
                {c.label}
              </button>
            ))}
          </div>

          <table className="mt-4 w-full border-collapse text-left text-sm">
            <caption className="sr-only">Baseline rates</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="eyebrow py-2 pr-2">Item</th>
                <th scope="col" className="eyebrow py-2 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {skus.map((s) => (
                <tr key={s.canonical_sku_id}>
                  <td className="py-2.5 pr-2">
                    <span className="block font-semibold">{s.display_name}</span>
                    <span className="block text-xs text-ink-3">{s.aliases.slice(0, 3).join(" · ")}</span>
                  </td>
                  <td className="num py-2.5 text-right font-semibold">
                    {inr(s.baseline_unit_price_inr)}
                    <span className="block font-sans text-xs font-normal text-ink-3">per {s.unit}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {skus.length === 0 && <p className="py-6 text-center text-sm text-ink-2">No items match “{query}”.</p>}

          {props.ledger.historical_invoices.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold">Earlier supplier invoices</h2>
              <ul className="mt-2 divide-y divide-line">
                {props.ledger.historical_invoices.map((inv) => (
                  <li key={inv.invoice_id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{inv.supplier_name}</span>
                      <span className="num block text-xs text-ink-3">
                        {inv.invoice_id} · {inv.date_iso}
                      </span>
                    </span>
                    <span className="num shrink-0 text-right">
                      {inr(inv.total_inr)}
                      <span className="block text-xs font-semibold text-leak">+{inr(inv.leakage_detected_inr)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
