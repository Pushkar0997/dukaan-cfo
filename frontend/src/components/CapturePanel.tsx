import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import type { ShopLanguage } from "../types/api";

interface CapturePanelProps {
  selectedFile: File | null;
  previewUrl: string | null;
  voiceBlob: Blob | null;
  voiceUrl: string | null;
  shopLanguage: ShopLanguage;
  contextNote: string;
  isAnalyzing: boolean;
  loadingStage: number;
  onFileSelect: (file: File | null) => void;
  onVoiceChange: (blob: Blob | null, url: string | null) => void;
  onLanguageChange: (lang: ShopLanguage) => void;
  onContextNoteChange: (note: string) => void;
  onSubmitAudit: () => void;
}

const LANGUAGES: Array<{ code: ShopLanguage; label: string; native: string }> = [
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "hinglish", label: "Hinglish", native: "Pune Mix" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "en", label: "English", native: "EN" },
];

const LOADING_STEPS = [
  "Reading handwritten parchi...",
  "Fusing voice note & context...",
  "Verifying ₹ margin math...",
];

export function CapturePanel({
  selectedFile,
  previewUrl,
  voiceBlob,
  voiceUrl,
  shopLanguage,
  contextNote,
  isAnalyzing,
  loadingStage,
  onFileSelect,
  onVoiceChange,
  onLanguageChange,
  onContextNoteChange,
  onSubmitAudit,
}: CapturePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      }
    };
  }, []);

  async function startRecording() {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError("Microphone API is unavailable in this browser. Type a quick note below instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mimeType = recorder.mimeType || "audio/webm";
        const recorded = new Blob(chunksRef.current, { type: mimeType });
        const objectUrl = URL.createObjectURL(recorded);
        onVoiceChange(recorded, objectUrl);
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMicError("Microphone permission denied. You can still upload a bill or add a quick note.");
    }
  }

  function stopRecording() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  }

  function handleClearVoice() {
    if (voiceUrl) {
      URL.revokeObjectURL(voiceUrl);
    }
    onVoiceChange(null, null);
    setRecordSeconds(0);
  }

  function formatSeconds(sec: number): string {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  return (
    <section
      aria-label="Bill and voice capture panel"
      className="ledger-card flex flex-col gap-4 rounded-2xl p-4 sm:p-5"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-[#1C1917]">
          1. Capture Supplier Parchi
        </h2>
        <p className="mt-0.5 text-xs text-[#57534E]">
          Snap handwritten Marathi, Hindi, or English wholesale bills (JPEG/PNG/WEBP, max 10 MB)
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Upload or capture supplier bill photo"
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          onFileSelect(picked);
        }}
      />

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#F2ECE0]">
          <img
            src={previewUrl}
            alt="Selected supplier bill preview"
            className="max-h-72 w-full object-contain bg-[#EAE2D3]"
          />
          <div className="flex items-center justify-between gap-2 border-t border-[#E2D9C8] bg-[#FFFDF9] px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#1C1917]">
                {selectedFile?.name ?? "Supplier bill image"}
              </p>
              <p className="font-mono-num text-[11px] text-[#57534E]">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(0)} KB` : "Ready"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] rounded-lg border border-[#E2D9C8] bg-[#FAF6EE] px-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#C84B17]"
              >
                Replace
              </button>
              <button
                type="button"
                aria-label="Remove bill image"
                onClick={() => {
                  onFileSelect(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[148px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D3C7B2] bg-[#FAF6EE] px-4 py-6 text-center transition-colors hover:border-[#C84B17] hover:bg-[#FFF5F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B17]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C84B17] text-[#FAF6EE]">
            <Camera className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold text-[#1C1917]">
            Snap / Upload Bill Photo
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-[#57534E]">
            <Upload className="h-3.5 w-3.5" />
            Opens rear camera on mobile or file picker on desktop
          </span>
        </button>
      )}

      <div className="rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              2. Optional Voice Note (Native Audio)
            </h3>
            <p className="text-[11px] text-[#57534E]">
              Speak expiring milk/curd stock or pending udhaar in Marathi/Hindi
            </p>
          </div>
          {isRecording && (
            <span className="font-mono-num rounded-full bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold text-[#B91C1C] border border-[#FECACA]">
              REC {formatSeconds(recordSeconds)}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1C1917] bg-[#1C1917] px-3.5 py-2 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#332E2A]"
            >
              <Mic className="h-4 w-4 text-[#F59E0B]" />
              {voiceBlob ? "Record New Note" : "Record Voice Note (5-15s)"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#B91C1C] bg-[#B91C1C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#991B1B]"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop Recording ({formatSeconds(recordSeconds)})
            </button>
          )}

          {voiceBlob && (
            <button
              type="button"
              onClick={handleClearVoice}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#57534E] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Audio
            </button>
          )}
        </div>

        {micError && (
          <p className="mt-2 text-xs font-medium text-[#B45309]">{micError}</p>
        )}

        {voiceUrl && (
          <div className="mt-3">
            <audio controls src={voiceUrl} className="h-9 w-full" />
          </div>
        )}

        <div className="mt-3">
          <label
            htmlFor="shopkeeper-note"
            className="block text-[11px] font-semibold text-[#57534E]"
          >
            Quick Context Note (optional — auto-filled for sample presets)
          </label>
          <textarea
            id="shopkeeper-note"
            rows={2}
            value={contextNote}
            onChange={(e) => onContextNoteChange(e.target.value)}
            placeholder="e.g., 10 dahi cups expiring tonight at 9 PM, Kulkarni udhaar ₹1,850 pending..."
            className="mt-1 w-full rounded-lg border border-[#D8CEBC] bg-[#FFFDF9] px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#8A8277] focus:border-[#C84B17] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          3. Alert &amp; WhatsApp Language
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LANGUAGES.map((lang) => {
            const selected = shopLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`min-h-[44px] rounded-xl border px-2.5 py-1.5 text-center transition-colors ${
                  selected
                    ? "border-[#C84B17] bg-[#C84B17] text-[#FAF6EE]"
                    : "border-[#E2D9C8] bg-[#FAF6EE] text-[#1C1917] hover:border-[#C84B17]"
                }`}
              >
                <span className="block text-xs font-bold">{lang.label}</span>
                <span
                  className={`block text-[10px] ${
                    selected ? "text-[#FDE6DC]" : "text-[#57534E]"
                  }`}
                >
                  {lang.native}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={!selectedFile || isAnalyzing}
        onClick={onSubmitAudit}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#C84B17] px-4 py-3 text-sm font-bold text-[#FAF6EE] shadow-sm transition-colors hover:bg-[#A83B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B17] disabled:cursor-not-allowed disabled:bg-[#C7BEB0]"
      >
        {isAnalyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {LOADING_STEPS[loadingStage] ?? LOADING_STEPS[0]}
          </>
        ) : (
          "Audit Bill with Gemini 4 Hydrogen"
        )}
      </button>

      {isAnalyzing && (
        <ol className="space-y-1.5 rounded-xl border border-[#E2D9C8] bg-[#FAF6EE] p-3">
          {LOADING_STEPS.map((label, idx) => {
            const done = idx < loadingStage;
            const current = idx === loadingStage;
            return (
              <li
                key={label}
                className={`flex items-center gap-2 text-xs ${
                  done
                    ? "font-semibold text-[#15803D]"
                    : current
                      ? "font-bold text-[#C84B17]"
                      : "text-[#8A8277]"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : current ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#D3C7B2]" />
                )}
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
