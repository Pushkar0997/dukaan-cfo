import { useEffect, useState } from "react";
import { BaselineLedgerDrawer } from "./components/BaselineLedgerDrawer";
import { CapturePanel } from "./components/CapturePanel";
import { KpiStrip } from "./components/KpiStrip";
import { ResultsDashboard } from "./components/ResultsDashboard";
import { SampleBillsBar } from "./components/SampleBillsBar";
import { SAMPLE_BILL_PRESETS } from "./data/samples";
import {
  ApiClientError,
  analyzeSupplierSlip,
  fetchLedger,
  generatePromoPoster,
} from "./lib/api";
import type {
  AnalyzeSlipResponse,
  GeneratePosterResponse,
  LedgerResponse,
  PosterItem,
  SampleBillPreset,
  ShopLanguage,
} from "./types/api";

const DEFAULT_SHOP_NAME = "Shree Ganesh Kirana & General Stores, Baner";

export default function App() {
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [shopLanguage, setShopLanguage] = useState<ShopLanguage>("hinglish");
  const [contextNote, setContextNote] = useState<string>("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [auditError, setAuditError] = useState<{ code: string; message: string } | null>(
    null
  );
  const [result, setResult] = useState<AnalyzeSlipResponse | null>(null);

  const [sessionLeakageInr, setSessionLeakageInr] = useState(0);
  const [sessionAuditCount, setSessionAuditCount] = useState(0);

  const [poster, setPoster] = useState<GeneratePosterResponse | null>(null);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);

  useEffect(() => {
    void loadLedger();
  }, []);

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingStage(0);
      return;
    }
    const t1 = window.setTimeout(() => setLoadingStage(1), 1600);
    const t2 = window.setTimeout(() => setLoadingStage(2), 3400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isAnalyzing]);

  async function loadLedger() {
    try {
      const data = await fetchLedger();
      setLedger(data);
    } catch {
      // Keep UI interactive even if baseline fetch retries later
    }
  }

  function handleFileSelect(file: File | null) {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setActiveSampleId(null);
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    setAuditError(null);
  }

  async function runAudit(params: {
    file: File;
    language: ShopLanguage;
    note: string;
    audio: Blob | null;
  }) {
    setIsAnalyzing(true);
    setAuditError(null);
    setPoster(null);
    setPosterError(null);
    try {
      const response = await analyzeSupplierSlip({
        billImage: params.file,
        voiceNote: params.audio,
        shopLanguage: params.language,
        contextNote: params.note,
      });
      setResult(response);
      setSessionLeakageInr(
        (prev) => prev + response.summary_metrics.total_leakage_detected_inr
      );
      setSessionAuditCount((prev) => prev + 1);
      void loadLedger();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setAuditError({ code: err.code, message: err.message });
      } else {
        setAuditError({
          code: "NETWORK_ERROR",
          message: "Could not reach DukaanCFO API. Check connection and retry.",
        });
      }
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleSelectSample(preset: SampleBillPreset) {
    setActiveSampleId(preset.id);
    setShopLanguage(preset.defaultLanguage);
    setContextNote(preset.contextNote);
    setAuditError(null);

    try {
      const res = await fetch(preset.imageUrl);
      if (!res.ok) {
        throw new Error("Could not load sample bill PNG.");
      }
      const blob = await res.blob();
      const file = new File([blob], preset.fileName, { type: "image/png" });
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(file);
      setPreviewUrl(preset.imageUrl);
      await runAudit({
        file,
        language: preset.defaultLanguage,
        note: preset.contextNote,
        audio: null,
      });
    } catch {
      setAuditError({
        code: "SAMPLE_LOAD_FAILED",
        message: "Failed to load the sample parchi image. Please retry.",
      });
    }
  }

  function handleSubmitAudit() {
    if (!selectedFile) {
      return;
    }
    void runAudit({
      file: selectedFile,
      language: shopLanguage,
      note: contextNote,
      audio: voiceBlob,
    });
  }

  async function handleGeneratePoster() {
    if (!result) {
      return;
    }
    setIsGeneratingPoster(true);
    setPosterError(null);
    try {
      const posterItems: PosterItem[] = result.extracted_items
        .slice(0, 4)
        .map((item) => {
          const base = item.baseline_unit_price_inr ?? item.billed_unit_price_inr;
          const discounted = Math.max(10, Math.round(base * 0.92));
          return {
            name: item.sku_name,
            mrp_inr: Math.round(item.billed_unit_price_inr),
            offer_price_inr: discounted,
            unit: item.unit,
          };
        });

      const headline =
        shopLanguage === "mr"
          ? "आज संध्याकाळी खास ताजा स्टॉक ऑफर!"
          : "Aaj Evening Fresh Stock Flash Sale!";

      const generated = await generatePromoPoster({
        offer_headline: headline,
        items:
          posterItems.length > 0
            ? posterItems
            : [{ name: "Fresh Kirana Staples", offer_price_inr: 99, unit: "pack" }],
        language: shopLanguage,
        shop_name: ledger?.shop_name ?? DEFAULT_SHOP_NAME,
      });
      setPoster(generated);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setPosterError(`${err.code}: ${err.message}`);
      } else {
        setPosterError("Could not generate poster right now. Please retry.");
      }
    } finally {
      setIsGeneratingPoster(false);
    }
  }

  const displayedLeakage =
    result?.summary_metrics.total_leakage_detected_inr ?? sessionLeakageInr;
  const displayedMonthly =
    result?.summary_metrics.monthly_projected_savings_inr ?? sessionLeakageInr * 4;

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1C1917]">
      <KpiStrip
        shopName={ledger?.shop_name ?? DEFAULT_SHOP_NAME}
        city={ledger?.city ?? "Pune"}
        leakageTodayInr={displayedLeakage}
        monthlySavingsInr={displayedMonthly}
        auditCount={sessionAuditCount}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6">
        <SampleBillsBar
          activeSampleId={activeSampleId}
          isAnalyzing={isAnalyzing}
          onSelectSample={(preset) => void handleSelectSample(preset)}
        />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <CapturePanel
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              voiceBlob={voiceBlob}
              voiceUrl={voiceUrl}
              shopLanguage={shopLanguage}
              contextNote={contextNote}
              isAnalyzing={isAnalyzing}
              loadingStage={loadingStage}
              onFileSelect={handleFileSelect}
              onVoiceChange={(blob, url) => {
                setVoiceBlob(blob);
                setVoiceUrl(url);
              }}
              onLanguageChange={setShopLanguage}
              onContextNoteChange={setContextNote}
              onSubmitAudit={handleSubmitAudit}
            />
          </div>

          <div className="lg:col-span-7">
            <ResultsDashboard
              result={result}
              isAnalyzing={isAnalyzing}
              loadingStage={loadingStage}
              error={auditError}
              poster={poster}
              isGeneratingPoster={isGeneratingPoster}
              posterError={posterError}
              onRetryAudit={handleSubmitAudit}
              onRunFirstSample={() => void handleSelectSample(SAMPLE_BILL_PRESETS[0])}
              onGeneratePoster={() => void handleGeneratePoster()}
            />
          </div>
        </div>

        <BaselineLedgerDrawer ledger={ledger} />
      </main>
    </div>
  );
}
