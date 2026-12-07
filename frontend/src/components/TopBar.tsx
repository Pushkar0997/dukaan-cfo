import { BookOpen, History } from "lucide-react";
import { inr } from "../lib/format";

export function TopBar(props: {
  shopName: string;
  caughtInr: number;
  historyCount: number;
  onOpenRateCard: () => void;
  onOpenHistory: () => void;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden
            className="grid size-9 shrink-0 rotate-[-4deg] place-items-center rounded-md border-2 border-accent font-display text-lg font-bold text-accent"
          >
            ₹
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-tight">DukaanCFO</p>
            <p className="truncate text-xs text-ink-3">{props.shopName}</p>
          </div>
        </div>

        {props.caughtInr > 0 && (
          <p className="hidden text-right md:block">
            <span className="eyebrow block">Caught so far</span>
            <span className="num text-sm font-semibold text-leak">{inr(props.caughtInr)}</span>
          </p>
        )}

        <nav aria-label="Shop tools" className="flex items-center gap-1">
          <button
            type="button"
            onClick={props.onOpenRateCard}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-sunk"
          >
            <BookOpen className="size-4" aria-hidden />
            <span className="hidden sm:inline">Rate card</span>
            <span className="sr-only sm:hidden">Rate card</span>
          </button>
          <button
            type="button"
            onClick={props.onOpenHistory}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-sunk"
          >
            <History className="size-4" aria-hidden />
            <span className="hidden sm:inline">History</span>
            <span className="sr-only sm:hidden">History</span>
            {props.historyCount > 0 && (
              <span className="num rounded-full bg-ink px-1.5 text-[11px] leading-5 text-card">{props.historyCount}</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
