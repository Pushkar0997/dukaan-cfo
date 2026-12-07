import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

const AUTO_DISMISS_MS = 5000;

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const counter = useRef(0);
  const show = useCallback((text: string, action?: { label: string; run: () => void }) => {
    counter.current += 1;
    setToast({ id: counter.current, text, actionLabel: action?.label, onAction: action?.run });
  }, []);
  const dismiss = useCallback(() => setToast(null), []);
  return { toast, show, dismiss };
}

/**
 * Single-slot toast in the top layer (popover="manual"), plus a persistent live region
 * so screen readers hear the message. Auto-dismiss pauses while focus is inside it.
 */
export function ToastHost({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [focusInside, setFocusInside] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !toast) return;
    if (typeof el.showPopover === "function" && !el.matches(":popover-open")) {
      el.showPopover();
    }
    return () => {
      if (typeof el.hidePopover === "function" && el.matches(":popover-open")) el.hidePopover();
    };
  }, [toast]);

  useEffect(() => {
    if (!toast || focusInside) return;
    const t = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(t);
  }, [toast, focusInside, onDismiss]);

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {toast ? `${toast.text}${toast.actionLabel ? ". Actions available" : ""}` : ""}
      </p>
      {toast && (
        <div
          key={toast.id}
          ref={ref}
          popover="manual"
          className="toast"
          onFocus={() => setFocusInside(true)}
          onBlur={() => setFocusInside(false)}
        >
          <div
            role="region"
            aria-label="Notifications"
            className="rise flex min-w-0 items-center gap-3 rounded-xl bg-ink py-2 pl-4 pr-2 text-sm text-card shadow-[0_8px_24px_rgba(29,26,22,0.24)] sm:max-w-[420px]"
          >
            <span className="min-w-0 flex-1">{toast.text}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss();
                }}
                className="min-h-11 rounded-lg px-3 font-semibold text-[#f8b48f] hover:bg-white/10"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={onDismiss}
              className="grid size-11 place-items-center rounded-lg text-card/70 hover:bg-white/10 hover:text-card"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
