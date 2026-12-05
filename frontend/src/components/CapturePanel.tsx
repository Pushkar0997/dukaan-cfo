import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Mic, Sparkles, Square, Upload, X } from "lucide-react";

import type { ShopLanguage } from "../types/api";

interface CapturePanelProps {
  language: ShopLanguage;
  onLanguageChange: (lang: ShopLanguage) => void;
  onAnalyze: (billImage: File, voiceNote: File | null) => Promise<void>;
  isLoading: boolean;
}

const LANGUAGES: ReadonlyArray<{ id: ShopLanguage; label: string }> = [
  { id: "hinglish", label: "Hinglish" },
  { id: "mr", label: "मराठी" },
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
];

export function CapturePanel({
  language,
  onLanguageChange,
  onAnalyze,
  isLoading,
}: CapturePanelProps) {
  const [billFile, setBillFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    if (!billFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(billFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [billFile]);

  const handleBillSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file) {
      setBillFile(file);
    }
  };

  const handleVoiceSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file) {
      setVoiceFile(file);
      setRecordError(null);
    }
  };

  const toggleRecording = async () => {
    setRecordError(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordError("Mic recording not supported in this browser. Upload an audio clip instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const recordedFile = new File([blob], "voice_note.webm", { type: mimeType });
        setVoiceFile(recordedFile);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setRecordError("Microphone permission denied. You can still upload an audio file.");
    }
  };

  const handleSubmit = async () => {
    if (!billFile || isLoading) return;
    await onAnalyze(billFile, voiceFile);
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-stone-900">1. Snap Parchi &amp; Speak</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Output language">
          {LANGUAGES.map((lang) => {
            const active = language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onLanguageChange(lang.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-[#D9531E] text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-[#FAF6EE]/70 p-4 text-center transition hover:border-[#D9531E]">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleBillSelect}
            className="hidden"
          />
          {previewUrl ? (
            <div className="relative w-full">
              <img
                src={previewUrl}
                alt="Supplier slip preview"
                className="mx-auto max-h-40 rounded-lg object-contain"
              />
              <span className="mt-2 block truncate text-xs font-medium text-stone-700">
                {billFile?.name}
              </span>
            </div>
          ) : (
            <>
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#D9531E]/10 text-[#D9531E]">
                <Camera className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-stone-900">Upload / Snap Parchi</span>
              <span className="mt-0.5 text-xs text-stone-500">
                Handwritten Marathi/Hinglish bill (max 10 MB)
              </span>
            </>
          )}
        </label>

        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-[#FAF6EE]/50 p-4">
          <div>
            <p className="text-sm font-semibold text-stone-900">Optional Voice Note</p>
            <p className="mt-0.5 text-xs text-stone-500">
              Mention expiring milk/paneer or overdue udhaar (max 5 MB).
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleRecording()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                isRecording
                  ? "bg-red-600 text-white"
                  : "bg-stone-900 text-white hover:bg-stone-800"
              }`}
            >
              {isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {isRecording ? "Stop Recording" : "Record Voice"}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">
              <Upload className="h-3.5 w-3.5" />
              Audio File
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm"
                onChange={handleVoiceSelect}
                className="hidden"
              />
            </label>
          </div>

          {voiceFile && (
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
              <span className="truncate font-medium">{voiceFile.name}</span>
              <button
                type="button"
                onClick={() => setVoiceFile(null)}
                aria-label="Remove voice note"
                className="ml-2 text-emerald-700 hover:text-emerald-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {recordError && <p className="mt-2 text-xs text-red-600">{recordError}</p>}
        </div>
      </div>

      <button
        type="button"
        disabled={!billFile || isLoading}
        onClick={() => void handleSubmit()}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9531E] px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#bf4516] disabled:cursor-not-allowed disabled:bg-stone-300"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking Margin Leaks with Gemini...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Detect Overcharges &amp; Draft WhatsApp Actions
          </>
        )}
      </button>
    </section>
  );
}
