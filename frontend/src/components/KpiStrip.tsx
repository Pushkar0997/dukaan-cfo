import { IndianRupee, ShieldCheck, Store, TrendingUp } from "lucide-react";

interface KpiStripProps {
  shopName: string;
  city: string;
  leakageTodayInr: number;
  monthlySavingsInr: number;
  auditCount: number;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function KpiStrip({
  shopName,
  city,
  leakageTodayInr,
  monthlySavingsInr,
  auditCount,
}: KpiStripProps) {
  const roiMultiple =
    monthlySavingsInr >= 299 ? Math.round((monthlySavingsInr / 299) * 10) / 10 : null;

  return (
    <header className="border-b border-[#E2D9C8] bg-[#FFFDF9]">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#FAF6EE]">
                  <Store className="h-3.5 w-3.5 text-[#F59E0B]" />
                  DukaanCFO
                </span>
                <span className="rounded-full border border-[#D8CEBC] bg-[#F2ECE0] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
                  Gemini 4 Hydrogen + Nano Banana 2.1
                </span>
              </div>
              <h1 className="font-display mt-1.5 text-xl font-bold tracking-tight text-[#1C1917] sm:text-2xl">
                {shopName}
              </h1>
              <p className="text-xs font-medium text-[#57534E]">
                {city}, Maharashtra &middot; Wholesale Parchi Margin Guard
                {auditCount > 0 ? ` · ${auditCount} bill audited this session` : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:w-auto">
            <div className="ledger-recessed rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                <IndianRupee className="h-3.5 w-3.5 text-[#B91C1C]" />
                Leakage Caught Today
              </div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[#B91C1C] sm:text-2xl">
                ₹{formatInr(leakageTodayInr)}
              </div>
            </div>

            <div className="ledger-recessed rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                <TrendingUp className="h-3.5 w-3.5 text-[#15803D]" />
                Projected Monthly
              </div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[#15803D] sm:text-2xl">
                ₹{formatInr(monthlySavingsInr)}
              </div>
            </div>

            <div className="col-span-2 flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 sm:col-span-1">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#15803D]" />
              <div>
                <div className="text-xs font-bold text-[#14532D]">
                  {roiMultiple
                    ? `${roiMultiple}x Monthly SaaS ROI`
                    : "Pays back ₹299/mo SaaS on Day 1"}
                </div>
                <div className="text-[11px] text-[#166534]">
                  {roiMultiple
                    ? "Covers ₹299/mo subscription on Day 1"
                    : "1 overcharged parchi = full month paid"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
