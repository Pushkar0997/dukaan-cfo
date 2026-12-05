import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Receipt } from "lucide-react";
import type { LedgerResponse } from "../types/api";

interface BaselineLedgerDrawerProps {
  ledger: LedgerResponse | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "All SKUs",
  oil_ghee: "Oil & Ghee",
  pulses_grains: "Pulses & Grains",
  dairy_perishable: "Dairy & Perishable",
  packaged_fmcg: "Packaged FMCG",
};

export function BaselineLedgerDrawer({ ledger }: BaselineLedgerDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  if (!ledger) {
    return null;
  }

  const filteredSkus =
    activeCategory === "all"
      ? ledger.baseline_skus
      : ledger.baseline_skus.filter((sku) => sku.category === activeCategory);

  return (
    <section
      aria-label="Pune wholesale baseline ledger"
      className="ledger-card overflow-hidden rounded-2xl"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#FAF6EE]"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 text-[#C84B17]" />
          <div>
            <span className="block text-sm font-bold text-[#1C1917]">
              Pune Kirana Baseline Ledger &amp; Recent Audit History
            </span>
            <span className="text-xs text-[#57534E]">
              {ledger.baseline_skus.length} wholesale baseline SKUs &middot;{" "}
              {ledger.historical_invoices.length} audited invoices
            </span>
          </div>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D9C8] bg-[#FAF6EE] text-[#1C1917]">
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#E2D9C8] p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveCategory(key)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold ${
                  activeCategory === key
                    ? "border-[#1C1917] bg-[#1C1917] text-[#FAF6EE]"
                    : "border-[#E2D9C8] bg-[#FAF6EE] text-[#57534E] hover:border-[#1C1917]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-[#E2D9C8]">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead className="bg-[#F2ECE0] text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
                  <tr>
                    <th className="px-3 py-2">Baseline SKU</th>
                    <th className="px-3 py-2">Local Aliases</th>
                    <th className="px-3 py-2 text-right">Unit</th>
                    <th className="px-3 py-2 text-right">Rate (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2D9C8] bg-[#FFFDF9]">
                  {filteredSkus.map((sku) => (
                    <tr key={sku.canonical_sku_id}>
                      <td className="px-3 py-2 font-semibold text-[#1C1917]">
                        {sku.display_name}
                      </td>
                      <td className="px-3 py-2 text-[#57534E]">
                        {sku.aliases.slice(0, 3).join(", ")}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right text-[#57534E]">
                        {sku.unit}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-bold text-[#1C1917]">
                        ₹{sku.baseline_unit_price_inr.toFixed(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                <Receipt className="h-3.5 w-3.5 text-[#C84B17]" />
                Recent Audited Invoices
              </div>
              <div className="mt-3 space-y-2.5">
                {ledger.historical_invoices.map((inv) => (
                  <div
                    key={inv.invoice_id}
                    className="rounded-lg border border-[#E2D9C8] bg-[#FFFDF9] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num font-bold text-[#1C1917]">
                        {inv.invoice_id}
                      </span>
                      <span className="text-[11px] text-[#57534E]">{inv.date_iso}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[#57534E]">{inv.supplier_name}</p>
                    <div className="font-mono-num mt-1.5 flex items-center justify-between border-t border-[#F2ECE0] pt-1.5 text-[11px]">
                      <span className="text-[#57534E]">
                        Bill ₹{inv.total_inr.toLocaleString("en-IN")}
                      </span>
                      <span className="font-bold text-[#B91C1C]">
                        Leak ₹{inv.leakage_detected_inr.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
