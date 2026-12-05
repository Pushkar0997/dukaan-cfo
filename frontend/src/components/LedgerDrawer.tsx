import { Receipt, X } from "lucide-react";

import type { LedgerResponse } from "../types/api";

interface LedgerDrawerProps {
  ledger: LedgerResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

export function LedgerDrawer({ ledger, isOpen, onClose }: LedgerDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-[#FAF6EE] shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              {ledger?.shop_name ?? "Baseline Ledger"}
            </h2>
            <p className="text-xs text-stone-500">
              {ledger ? `${ledger.city} • ${ledger.baseline_skus.length} Tracked SKUs` : "Loading..."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ledger"
            className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {ledger ? (
            <>
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Baseline Wholesale Rates (INR)
                </h3>
                <div className="space-y-2">
                  {ledger.baseline_skus.map((sku) => (
                    <div
                      key={sku.canonical_sku_id}
                      className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{sku.display_name}</p>
                        <p className="text-[11px] text-stone-500">
                          Aliases: {sku.aliases.slice(0, 3).join(", ")}
                        </p>
                      </div>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#15803D]">
                        ₹{sku.baseline_unit_price_inr}/{sku.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Recent Audited Invoices
                </h3>
                <div className="space-y-2">
                  {ledger.historical_invoices.map((inv) => (
                    <div
                      key={inv.invoice_id}
                      className="rounded-xl border border-stone-200 bg-white p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-stone-900">
                        <span className="inline-flex items-center gap-1">
                          <Receipt className="h-3.5 w-3.5 text-[#D9531E]" />
                          {inv.invoice_id}
                        </span>
                        <span className="text-stone-500">{inv.date_iso}</span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600">{inv.supplier_name}</p>
                      <div className="mt-1.5 flex items-center justify-between text-xs">
                        <span className="text-stone-700">Total: ₹{inv.total_inr}</span>
                        <span className="font-semibold text-red-700">
                          Leakage: ₹{inv.leakage_detected_inr}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-stone-500">Loading baseline ledger...</p>
          )}
        </div>
      </div>
    </div>
  );
}
