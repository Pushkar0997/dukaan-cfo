import { useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, Loader2, RotateCcw, Share2 } from "lucide-react";
import { ApiClientError, generatePromoPoster } from "../lib/api";
import { isValidIndianMobile, whatsappLink } from "../lib/whatsapp";
import type { AnalyzeSlipResponse, GeneratePosterResponse, PosterItem, ShopLanguage } from "../types/api";

export type ActionTab = "supplier" | "customers" | "poster";

const TABS: Array<{ id: ActionTab; label: string }> = [
  { id: "supplier", label: "Supplier dispute" },
  { id: "customers", label: "Customer offer" },
  { id: "poster", label: "Poster" },
];

const PHONE_KEY = "dukaancfo.supplierPhone";

interface ActionCenterProps {
  result: AnalyzeSlipResponse;
  language: ShopLanguage;
  shopName: string;
  tab: ActionTab;
  onTab: (tab: ActionTab) => void;
  supplierText: string;
  onSupplierText: (text: string) => void;
  customerText: string;
  onCustomerText: (text: string) => void;
  supplierPhone: string;
  onSupplierPhone: (phone: string) => void;
  onToast: (text: string) => void;
}

export function loadSupplierPhone(): string {
  return window.localStorage.getItem(PHONE_KEY) ?? "";
}

export function saveSupplierPhone(phone: string): void {
  window.localStorage.setItem(PHONE_KEY, phone);
}

export function ActionCenter(props: ActionCenterProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function onTabKey(e: React.KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    props.onTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <section id="actions" aria-labelledby="actions-title" className="surface scroll-mt-20 overflow-hidden">
      <div className="px-5 pt-5">
        <h3 id="actions-title" className="font-display text-xl font-semibold">
          Take action
        </h3>
        <p className="text-sm text-ink-2">Drafts are editable. Nothing is sent until you press send in WhatsApp.</p>
      </div>
      <div role="tablist" aria-label="Actions" className="mt-4 flex gap-1 overflow-x-auto border-b border-line px-5">
        {TABS.map((t, i) => {
          const selected = props.tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => props.onTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 text-sm font-semibold transition-colors ${
                selected ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div id={`panel-${props.tab}`} role="tabpanel" aria-labelledby={`tab-${props.tab}`} className="p-5">
        {props.tab === "supplier" && (
          <MessageEditor
            id="supplier-msg"
            label="Message to supplier"
            text={props.supplierText}
            original={props.result.whatsapp_actions.supplier_pushback_text}
            onText={props.onSupplierText}
            phone={props.supplierPhone}
            onPhone={props.onSupplierPhone}
            sendLabel="Open in WhatsApp"
            onToast={props.onToast}
          />
        )}
        {props.tab === "customers" && (
          <MessageEditor
            id="customer-msg"
            label="Broadcast to customers"
            text={props.customerText}
            original={props.result.whatsapp_actions.customer_flash_sale_text}
            onText={props.onCustomerText}
            sendLabel="Pick chat or group in WhatsApp"
            onToast={props.onToast}
          />
        )}
        {props.tab === "poster" && (
          <PosterPanel result={props.result} language={props.language} shopName={props.shopName} onToast={props.onToast} />
        )}
      </div>
    </section>
  );
}

function MessageEditor(props: {
  id: string;
  label: string;
  text: string;
  original: string;
  onText: (t: string) => void;
  phone?: string;
  onPhone?: (p: string) => void;
  sendLabel: string;
  onToast: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const edited = props.text !== props.original;
  const phoneOk = props.phone === undefined || isValidIndianMobile(props.phone);

  async function copy() {
    try {
      await navigator.clipboard.writeText(props.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      props.onToast("Copy was blocked by the browser. Select the text and copy it manually.");
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={props.id} className="text-sm font-semibold">
          {props.label}
        </label>
        {edited && (
          <button
            type="button"
            onClick={() => props.onText(props.original)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-ink-2 hover:bg-sunk hover:text-ink"
          >
            <RotateCcw className="size-3.5" />
            Undo my edits
          </button>
        )}
      </div>
      <textarea
        id={props.id}
        value={props.text}
        onChange={(e) => props.onText(e.target.value)}
        rows={6}
        className="mt-1.5 w-full resize-y rounded-xl border border-line-strong bg-[#f7fbf5] px-4 py-3 text-[15px] leading-relaxed focus:border-save focus:outline-none"
      />
      {props.onPhone && (
        <div className="mt-3">
          <label htmlFor={`${props.id}-phone`} className="text-sm font-semibold">
            Supplier's WhatsApp number <span className="font-normal text-ink-3">· optional, saved on this phone</span>
          </label>
          <input
            id={`${props.id}-phone`}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98XXXXXXXX"
            value={props.phone ?? ""}
            onChange={(e) => props.onPhone?.(e.target.value)}
            aria-invalid={!phoneOk}
            aria-describedby={`${props.id}-phone-hint`}
            className="num mt-1 w-full max-w-[260px] rounded-lg border border-line-strong bg-card px-3 py-2 text-[15px] focus:border-accent focus:outline-none aria-[invalid=true]:border-leak"
          />
          <p id={`${props.id}-phone-hint`} className={`mt-1 text-xs ${phoneOk ? "text-ink-3" : "text-leak"}`}>
            {phoneOk ? "With a number, WhatsApp opens that chat directly." : "Enter a 10-digit Indian mobile number."}
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={whatsappLink(props.text, phoneOk ? props.phone : undefined)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-save px-4 text-[15px] font-semibold text-white hover:bg-save-strong sm:flex-none"
        >
          {props.sendLabel}
          <ExternalLink className="size-4" />
        </a>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold hover:border-ink"
        >
          {copied ? <Check className="size-4 text-save" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function posterItemsFrom(result: AnalyzeSlipResponse): PosterItem[] {
  const items = result.extracted_items.slice(0, 4).map((item) => {
    const base = item.baseline_unit_price_inr ?? item.billed_unit_price_inr;
    return {
      name: item.sku_name,
      mrp_inr: Math.round(item.billed_unit_price_inr),
      offer_price_inr: Math.max(10, Math.round(base * 0.92)),
      unit: item.unit,
    };
  });
  return items.length > 0 ? items : [{ name: "Fresh kirana staples", offer_price_inr: 99, unit: "pack" }];
}

function PosterPanel(props: {
  result: AnalyzeSlipResponse;
  language: ShopLanguage;
  shopName: string;
  onToast: (text: string) => void;
}) {
  const [headline, setHeadline] = useState(
    props.language === "mr" ? "आज संध्याकाळी खास ताजा स्टॉक ऑफर!" : "Aaj evening fresh stock flash sale!"
  );
  const [poster, setPoster] = useState<GeneratePosterResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ext = poster?.mime_type === "image/svg+xml" ? "svg" : poster?.mime_type === "image/jpeg" ? "jpg" : "png";

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await generatePromoPoster({
        offer_headline: headline.trim(),
        items: posterItemsFrom(props.result),
        language: props.language,
        shop_name: props.shopName,
      });
      setPoster(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not make the poster. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!poster) return;
    const blob = await (await fetch(poster.image_data_url)).blob();
    const file = new File([blob], `offer-poster.${ext}`, { type: poster.mime_type });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Shop offer" });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          props.onToast("Sharing failed. Download the poster and share it from your gallery.");
        }
      }
    } else {
      props.onToast("This browser can't share images directly. Use Download instead.");
    }
  }

  const headlineOk = headline.trim().length >= 3 && headline.trim().length <= 120;

  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
      <div>
        <label htmlFor="poster-headline" className="text-sm font-semibold">
          Offer headline
        </label>
        <input
          id="poster-headline"
          value={headline}
          maxLength={120}
          onChange={(e) => setHeadline(e.target.value)}
          className="mt-1 w-full rounded-lg border border-line-strong bg-card px-3 py-2 text-[15px] focus:border-accent focus:outline-none"
        />
        <p className="mt-1 text-xs text-ink-3">
          Square poster for WhatsApp Status, with up to 4 items from this bill at about 8% below baseline.
        </p>
        <button
          type="button"
          disabled={busy || !headlineOk}
          onClick={() => void generate()}
          className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-ink px-4 text-[15px] font-semibold text-card hover:bg-[#35302a] disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Making poster…" : poster ? "Make another" : "Make poster"}
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-leak">
            {error}
          </p>
        )}
      </div>

      <div>
        {poster ? (
          <figure>
            <img
              src={poster.image_data_url}
              alt="Generated offer poster"
              className="aspect-square w-full rounded-xl border border-line bg-white object-contain"
            />
            <figcaption className="mt-2 text-xs text-ink-3">
              {poster.poster_source === "gemini-nano-banana-2.1"
                ? "Drawn by Gemini Nano Banana 2.1"
                : "Simple template poster (image model unavailable right now)"}
            </figcaption>
            <div className="mt-2 flex gap-2">
              <a
                href={poster.image_data_url}
                download={`offer-poster.${ext}`}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line-strong text-sm font-semibold hover:border-ink"
              >
                <Download className="size-4" />
                Download
              </a>
              <button
                type="button"
                onClick={() => void share()}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-save text-sm font-semibold text-white hover:bg-save-strong"
              >
                <Share2 className="size-4" />
                Share
              </button>
            </div>
          </figure>
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-xl border border-dashed border-line-strong bg-paper p-6 text-center text-sm text-ink-3">
            {busy ? "Drawing your poster…" : "Your poster preview appears here"}
          </div>
        )}
      </div>
    </div>
  );
}
