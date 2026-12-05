import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";

import { ApiError, analyzeSlip, fetchLedger, generatePoster } from "./api/client";
import { CapturePanel } from "./components/CapturePanel";
import { LedgerDrawer } from "./components/LedgerDrawer";
import { ResultsDashboard } from "./components/ResultsDashboard";
import type {
  AnalyzeSlipResponse,
  GeneratePosterResponse,
  LedgerResponse,
  PosterItem,
  ShopLanguage,
} from "./types/api";

export default function App() {
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [language, setLanguage] = useState<ShopLanguage>("hinglish");

  const [analysis, setAnalysis] = useState<AnalyzeSlipResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [poster, setPoster] = useState<GeneratePosterResponse | null>(null);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);

  useEffect(() => {
    void fetchLedger()
      .then(setLedger)
      .catch(() => {
        // Ledger drawer shows loading fallback if backend is unreachable.
      });
  }, []);

  const handleAnalyze = async (billImage: File, voiceNote: File | null) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    setPoster(null);
    setPosterError(null);

    try {
      const result = await analyzeSlip(billImage, language, voiceNote);
      setAnalysis(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setAnalyzeError(`${err.errorCode}: ${err.message}`);
      } else {
        setAnalyzeError("Could not analyze slip. Please check your connection and try again.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGeneratePoster = async (offerHeadline: string, items: PosterItem[]) => {
    setIsGeneratingPoster(true);
    setPosterError(null);
    try {
      const result = await generatePoster({
        offer_headline: offerHeadline,
        items,
        language,
        shop_name: ledger?.shop_name ?? "Shree Ganesh Kirana & General Stores",
      });
      setPoster(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setPosterError(`${err.errorCode}: ${err.message}`);
      } else {
        setPosterError("Poster generation failed. Please try again.");
      }
    } finally {
      setIsGeneratingPoster(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6EE] pb-12 text-[#1C1917]">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#D9531E] px-2 py-0.5 text-xs font-bold text-white">
                DukaanCFO
              </span>
              <span className="text-xs font-medium text-stone-500">Pune Edition</span>
            </div>
            <p className="mt-0.5 text-xs text-stone-600">
              {ledger?.shop_name ?? "Voice & Vision Margin-Leak Agent"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLedgerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#D9531E]" />
            Baseline Ledger
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-5">
        <CapturePanel
          language={language}
          onLanguageChange={setLanguage}
          onAnalyze={handleAnalyze}
          isLoading={isAnalyzing}
        />

        {analyzeError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {analyzeError}
          </div>
        )}

        {analysis && (
          <ResultsDashboard
            analysis={analysis}
            shopName={ledger?.shop_name ?? "Shree Ganesh Kirana & General Stores"}
            language={language}
            onGeneratePoster={handleGeneratePoster}
            poster={poster}
            isGeneratingPoster={isGeneratingPoster}
            posterError={posterError}
          />
        )}
      </main>

      <LedgerDrawer ledger={ledger} isOpen={ledgerOpen} onClose={() => setLedgerOpen(false)} />
    </div>
  );
}
