import { ArrowRight, Check, History, Loader2, RefreshCw } from "lucide-react";
import { inr, relativeTime } from "../lib/format";
import type { AuditRecord, HistoryTotals } from "../lib/history";

const STAGES = [
  { label: "Reading the handwritten parchi", after: 0 },
  { label: "Matching items to your baseline rates", after: 4 },
  { label: "Listening to the voice note and note", after: 8 },
  { label: "Recomputing every ₹ in Python", after: 12 },
];

export function AuditProgress(props: {
  previewUrl: string | null;
  elapsed: number;
  hasVoice: boolean;
  onCancel: () => void;
}) {
  const stages = props.hasVoice ? STAGES : STAGES.filter((s) => !s.label.startsWith("Listening"));
  const current = stages.reduce((idx, s, i) => (props.elapsed >= s.after ? i : idx), 0);

  return (
    <section aria-label="Checking bill" aria-busy="true" className="surface rise overflow-hidden">
      <div className="grid gap-0 sm:grid-cols-[minmax(0,220px)_1fr]">
        <div className="scan-frame border-b border-line bg-sunk sm:border-b-0 sm:border-r">
          {props.previewUrl ? (
            <img src={props.previewUrl} alt="Bill being read" className="h-56 w-full object-cover object-top sm:h-full" />
          ) : (
            <div className="h-56" />
          )}
        </div>
        <div className="p-5 sm:p-6">
          <p className="eyebrow">Checking bill</p>
          <h2 className="font-display mt-1 text-2xl font-semibold">Reading every line…</h2>
          <p className="mt-1 text-sm text-ink-2">
            <span className="num font-semibold text-ink">{props.elapsed}s</span> elapsed · usually
            10–20s
          </p>

          <ol className="mt-5 space-y-3">
            {stages.map((s, i) => {
              const done = i < current;
              const active = i === current;
              return (
                <li key={s.label} className="flex items-center gap-3 text-sm">
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                      done
                        ? "border-save bg-save text-white"
                        : active
                          ? "border-accent text-accent"
                          : "border-line-strong text-ink-3"
                    }`}
                  >
                    {done ? (
                      <Check className="size-3.5" />
                    ) : active ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <span className="num text-[11px]">{i + 1}</span>
                    )}
                  </span>
                  <span className={done ? "text-ink-2" : active ? "font-semibold text-ink" : "text-ink-3"}>
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <button
            type="button"
            onClick={props.onCancel}
            className="mt-6 min-h-11 rounded-lg border border-line-strong px-4 text-sm font-semibold hover:border-ink"
          >
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}

export function ErrorPanel(props: {
  code: string;
  title: string;
  hint: string;
  canRetry: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  return (
    <section role="alert" className="surface rise border-leak/40 p-5 sm:p-6">
      <span className="num inline-block rounded bg-leak-wash px-2 py-0.5 text-xs font-semibold text-leak">
        {props.code}
      </span>
      <h2 className="font-display mt-2 text-2xl font-semibold">{props.title}</h2>
      <p className="mt-1 max-w-[60ch] text-[15px] text-ink-2">{props.hint}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {props.canRetry && (
          <button
            type="button"
            onClick={props.onRetry}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-card hover:bg-[#35302a]"
          >
            <RefreshCw className="size-4" />
            Try again
          </button>
        )}
        <button
          type="button"
          onClick={props.onDismiss}
          className="min-h-11 rounded-lg border border-line-strong px-4 text-sm font-semibold hover:border-ink"
        >
          Dismiss
        </button>
      </div>
    </section>
  );
}

const HOW_IT_WORKS = [
  { n: "01", title: "Read", body: "Gemini reads the handwritten items, quantities and rates, plus your voice note." },
  { n: "02", title: "Verify", body: "Python recomputes each rupee against your Pune baseline. No AI arithmetic is trusted." },
  { n: "03", title: "Act", body: "Send a polite rate dispute to the supplier, or a clearance offer to customers." },
];

export function EmptyState(props: {
  totals: HistoryTotals;
  last: AuditRecord | null;
  onRunSample: () => void;
  onOpenHistory: () => void;
  onOpenRecord: (rec: AuditRecord) => void;
}) {
  const hasHistory = props.totals.bills > 0;
  return (
    <section aria-labelledby="empty-title" className="surface rise overflow-hidden">
      <div className="p-6 sm:p-8">
        <p className="eyebrow">For kirana and small shops in Pune</p>
        <h2 id="empty-title" className="font-display mt-2 max-w-[20ch] text-[32px] font-semibold leading-[1.1] sm:text-[40px]">
          Catch the supplier's silent rate hike before you pay.
        </h2>
        <p className="mt-3 max-w-[56ch] text-[15px] text-ink-2">
          Wholesalers change rates on the parchi without telling you. DukaanCFO checks every line
          against what you normally pay and tells you exactly how many rupees went extra.
        </p>
        {!hasHistory && (
          <button
            type="button"
            onClick={props.onRunSample}
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-card hover:bg-[#35302a]"
          >
            Check a sample Baner bill
            <ArrowRight className="size-4" />
          </button>
        )}
      </div>

      <ol className="grid border-t border-line sm:grid-cols-3">
        {HOW_IT_WORKS.map((step, i) => (
          <li
            key={step.n}
            className={`px-6 py-5 sm:px-8 ${i > 0 ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}
          >
            <span className="num text-xs font-semibold text-accent">{step.n}</span>
            <p className="mt-1 font-semibold">{step.title}</p>
            <p className="mt-1 text-sm text-ink-2">{step.body}</p>
          </li>
        ))}
      </ol>

      {hasHistory && (
        <div className="border-t border-line bg-paper/60 px-6 py-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <dl className="flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="eyebrow">Overcharges caught</dt>
                <dd className="num mt-1 text-2xl font-semibold text-leak">{inr(props.totals.leakageInr)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Bills checked</dt>
                <dd className="num mt-1 text-2xl font-semibold">{props.totals.bills}</dd>
              </div>
              <div>
                <dt className="eyebrow">Value audited</dt>
                <dd className="num mt-1 text-2xl font-semibold">{inr(props.totals.billedInr)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={props.onOpenHistory}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink"
            >
              <History className="size-4" />
              All checks
            </button>
          </div>
          {props.last && (
            <button
              type="button"
              onClick={() => props.last && props.onOpenRecord(props.last)}
              className="mt-4 flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-card px-4 py-3 text-left hover:border-ink"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">Last: {props.last.label}</span>
                <span className="block text-xs text-ink-3">{relativeTime(props.last.createdAt)}</span>
              </span>
              <span className="num shrink-0 text-sm font-semibold text-leak">
                {inr(props.last.result.summary_metrics.total_leakage_detected_inr)} extra
              </span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
