import { useCallback, useEffect, useRef, useState } from "react";
import { ActionCenter, loadSupplierPhone, saveSupplierPhone, type ActionTab } from "./components/ActionCenter";
import { Composer } from "./components/Composer";
import { AlertsList, HeardNote, LineItems, ProvenanceBar, Verdict } from "./components/ResultView";
import { HistorySheet, RateCardSheet } from "./components/Sheets";
import { AuditProgress, EmptyState, ErrorPanel } from "./components/StatusPanels";
import { TopBar } from "./components/TopBar";
import { ToastHost, useToast } from "./components/ui/Toast";
import { SAMPLE_BILL_PRESETS } from "./data/samples";
import { ApiClientError, analyzeSupplierSlip, describeApiError, fetchLedger } from "./lib/api";
import { auditSummaryText, auditToCsv, downloadText } from "./lib/exporters";
import { kb } from "./lib/format";
import { loadHistory, newAuditRecord, saveHistory, totals, type AuditRecord } from "./lib/history";
import { ImagePrepError, prepareBillImage } from "./lib/image";
import { whatsappLink } from "./lib/whatsapp";
import type { LedgerResponse, SampleBillPreset, ShopLanguage } from "./types/api";

const DEFAULT_SHOP_NAME = "Shree Ganesh Kirana & General Stores, Baner";

interface AuditError {
  code: string;
  title: string;
  hint: string;
}

interface AuditInput {
  file: File;
  language: ShopLanguage;
  note: string;
  audio: Blob | null;
  label: string;
  historyPreview: string | null;
}

export default function App() {
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [language, setLanguage] = useState<ShopLanguage>("hinglish");

  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [auditError, setAuditError] = useState<AuditError | null>(null);
  const [current, setCurrent] = useState<AuditRecord | null>(null);
  const lastInput = useRef<AuditInput | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [tab, setTab] = useState<ActionTab>("supplier");
  const [supplierText, setSupplierText] = useState("");
  const [customerText, setCustomerText] = useState("");
  const [supplierPhone, setSupplierPhone] = useState(loadSupplierPhone);

  const [history, setHistory] = useState<AuditRecord[]>(loadHistory);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rateCardOpen, setRateCardOpen] = useState(false);
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const shopName = ledger?.shop_name ?? DEFAULT_SHOP_NAME;

  useEffect(() => {
    fetchLedger()
      .then(setLedger)
      .catch(() => setLedger(null));
  }, []);

  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveSupplierPhone(supplierPhone), [supplierPhone]);

  useEffect(() => {
    if (!busy) return;
    setElapsed(0);
    const t = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [busy]);

  const replacePreview = useCallback((url: string | null) => {
    setPreviewUrl((prev) => {
      if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
      return url;
    });
  }, []);

  const pickFile = useCallback(
    async (picked: File) => {
      setFileError(null);
      setActiveSampleId(null);
      try {
        const prepared = await prepareBillImage(picked);
        setFile(prepared.file);
        replacePreview(URL.createObjectURL(prepared.file));
        setFileNote(
          prepared.compressed
            ? `${kb(prepared.originalBytes)} → ${kb(prepared.file.size)}, resized for faster upload`
            : null
        );
      } catch (err) {
        setFileError(err instanceof ImagePrepError ? err.message : "Could not open that photo. Try another one.");
      }
    },
    [replacePreview]
  );

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const img = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!img || busy) return;
      e.preventDefault();
      void pickFile(img);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [busy, pickFile]);

  function clearFile() {
    setFile(null);
    replacePreview(null);
    setFileNote(null);
    setActiveSampleId(null);
  }

  function setVoice(blob: Blob | null) {
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    setVoiceBlob(blob);
    setVoiceUrl(blob ? URL.createObjectURL(blob) : null);
  }

  function showRecord(rec: AuditRecord) {
    setCurrent(rec);
    setSupplierText(rec.result.whatsapp_actions.supplier_pushback_text);
    setCustomerText(rec.result.whatsapp_actions.customer_flash_sale_text);
    setTab("supplier");
    setAuditError(null);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  async function runAudit(input: AuditInput) {
    lastInput.current = input;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setAuditError(null);
    try {
      const result = await analyzeSupplierSlip({
        billImage: input.file,
        voiceNote: input.audio,
        shopLanguage: input.language,
        contextNote: input.note,
        signal: controller.signal,
      });
      const rec = newAuditRecord({
        label: input.label,
        previewUrl: input.historyPreview,
        language: input.language,
        result,
      });
      setHistory((prev) => [rec, ...prev]);
      showRecord(rec);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        showToast("Bill check cancelled");
        return;
      }
      const status = err instanceof ApiClientError ? err.status : 0;
      const code = err instanceof ApiClientError ? err.code : "NETWORK_ERROR";
      setAuditError({ code, ...describeApiError(code, status) });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setBusy(false);
      }
    }
  }

  function submit() {
    if (!file) return;
    const sample = SAMPLE_BILL_PRESETS.find((p) => p.id === activeSampleId);
    void runAudit({
      file,
      language,
      note,
      audio: voiceBlob,
      label: sample ? `Sample · ${sample.shortTitle}` : file.name,
      historyPreview: sample ? sample.imageUrl : null,
    });
  }

  async function runSample(preset: SampleBillPreset) {
    setFileError(null);
    try {
      const res = await fetch(preset.imageUrl);
      if (!res.ok) throw new Error(`Sample fetch failed: ${res.status}`);
      const sampleFile = new File([await res.blob()], preset.fileName, { type: "image/png" });
      setFile(sampleFile);
      replacePreview(preset.imageUrl);
      setFileNote(null);
      setActiveSampleId(preset.id);
      setLanguage(preset.defaultLanguage);
      setNote(preset.contextNote);
      setVoice(null);
      await runAudit({
        file: sampleFile,
        language: preset.defaultLanguage,
        note: preset.contextNote,
        audio: null,
        label: `Sample · ${preset.shortTitle}`,
        historyPreview: preset.imageUrl,
      });
    } catch {
      setFileError("Could not load that sample bill. Check your connection and try again.");
    }
  }

  function deleteRecord(id: string) {
    const snapshot = history;
    setHistory((prev) => prev.filter((r) => r.id !== id));
    if (current?.id === id) setCurrent(null);
    showToast("Check deleted", { label: "Undo", run: () => setHistory(snapshot) });
  }

  function clearAll() {
    const snapshot = history;
    setHistory([]);
    setHistoryOpen(false);
    showToast(`Cleared ${snapshot.length} saved checks`, { label: "Undo", run: () => setHistory(snapshot) });
  }

  async function copySummary() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(auditSummaryText(current.result, shopName));
      showToast("Summary copied");
    } catch {
      showToast("Copy was blocked by the browser");
    }
  }

  function newBill() {
    setCurrent(null);
    clearFile();
    setVoice(null);
    setNote("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function sendDispute() {
    window.open(whatsappLink(supplierText, supplierPhone), "_blank", "noopener");
  }

  const t = totals(history);

  function renderRight() {
    if (busy) {
      return (
        <AuditProgress
          previewUrl={previewUrl}
          elapsed={elapsed}
          hasVoice={voiceBlob !== null}
          onCancel={() => abortRef.current?.abort()}
        />
      );
    }
    if (auditError) {
      return (
        <ErrorPanel
          {...auditError}
          canRetry={lastInput.current !== null}
          onRetry={() => lastInput.current && void runAudit(lastInput.current)}
          onDismiss={() => setAuditError(null)}
        />
      );
    }
    if (!current) {
      return (
        <EmptyState
          totals={t}
          last={history[0] ?? null}
          onRunSample={() => void runSample(SAMPLE_BILL_PRESETS[0])}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenRecord={showRecord}
        />
      );
    }
    return (
      <div key={current.id} className="flex flex-col gap-4">
        <Verdict result={current.result} label={current.label} onSendDispute={sendDispute} />
        <HeardNote summary={current.result.voice_context_summary} />
        <LineItems result={current.result} />
        <AlertsList alerts={current.result.margin_alerts} />
        <ActionCenter
          result={current.result}
          language={current.language}
          shopName={shopName}
          tab={tab}
          onTab={setTab}
          supplierText={supplierText}
          onSupplierText={setSupplierText}
          customerText={customerText}
          onCustomerText={setCustomerText}
          supplierPhone={supplierPhone}
          onSupplierPhone={setSupplierPhone}
          onToast={showToast}
        />
        <ProvenanceBar
          onCopySummary={() => void copySummary()}
          onDownloadCsv={() =>
            downloadText(`bill-check-${current.createdAt.slice(0, 10)}.csv`, auditToCsv(current.result), "text/csv")
          }
          onNewBill={newBill}
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <TopBar
        shopName={shopName}
        caughtInr={t.leakageInr}
        historyCount={history.length}
        onOpenRateCard={() => setRateCardOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <main className="mx-auto grid max-w-[1240px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-8">
        <Composer
          file={file}
          previewUrl={previewUrl}
          fileNote={fileNote}
          fileError={fileError}
          voiceUrl={voiceUrl}
          note={note}
          language={language}
          activeSampleId={activeSampleId}
          busy={busy}
          onPickFile={(f) => void pickFile(f)}
          onClearFile={clearFile}
          onVoice={setVoice}
          onNote={setNote}
          onLanguage={setLanguage}
          onSample={(p) => void runSample(p)}
          onSubmit={submit}
        />
        <div ref={resultsRef} className="min-w-0 scroll-mt-20">
          {renderRight()}
        </div>
      </main>

      <HistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        records={history}
        onOpenRecord={(r) => {
          setHistoryOpen(false);
          showRecord(r);
        }}
        onDelete={deleteRecord}
        onClearAll={clearAll}
      />
      <RateCardSheet open={rateCardOpen} onClose={() => setRateCardOpen(false)} ledger={ledger} />
      <ToastHost toast={historyOpen || rateCardOpen ? null : toast} onDismiss={dismissToast} />
    </div>
  );
}
