import { FileSpreadsheet, Sparkles } from "lucide-react";
import { SAMPLE_BILL_PRESETS } from "../data/samples";
import type { SampleBillPreset } from "../types/api";

interface SampleBillsBarProps {
  activeSampleId: string | null;
  isAnalyzing: boolean;
  onSelectSample: (preset: SampleBillPreset) => void;
}

export function SampleBillsBar({
  activeSampleId,
  isAnalyzing,
  onSelectSample,
}: SampleBillsBarProps) {
  return (
    <section
      aria-label="Live sample supplier bills"
      className="ledger-card rounded-2xl p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C84B17]" />
          <h2 className="text-sm font-bold text-[#1C1917]">
            1-Click Live Sample Bills
          </h2>
          <span className="rounded-md bg-[#F2ECE0] px-2 py-0.5 text-[11px] font-semibold text-[#57534E]">
            Runs live Gemini 4 Hydrogen inference
          </span>
        </div>
        <span className="text-xs text-[#57534E]">
          Fetches real PNG parchi &amp; audits against Pune baseline rates
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {SAMPLE_BILL_PRESETS.map((preset) => {
          const isActive = activeSampleId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={isAnalyzing}
              onClick={() => onSelectSample(preset)}
              className={`group flex min-h-[56px] w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B17] disabled:cursor-not-allowed disabled:opacity-60 ${
                isActive
                  ? "border-[#C84B17] bg-[#FFF5F0]"
                  : "border-[#E2D9C8] bg-[#FAF6EE] hover:border-[#C84B17] hover:bg-[#FFFDF9]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  isActive
                    ? "border-[#C84B17] bg-[#C84B17] text-[#FAF6EE]"
                    : "border-[#E2D9C8] bg-[#FFFDF9] text-[#C84B17] group-hover:bg-[#C84B17] group-hover:text-[#FAF6EE]"
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-[#1C1917]">
                  {preset.shortTitle}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-[#57534E]">
                  {preset.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
