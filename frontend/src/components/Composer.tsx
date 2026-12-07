import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Mic, Square, Trash2, X } from "lucide-react";
import { SAMPLE_BILL_PRESETS } from "../data/samples";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { clock, kb } from "../lib/format";
import type { SampleBillPreset, ShopLanguage } from "../types/api";

const LANGUAGES: Array<{ code: ShopLanguage; label: string; native: string }> = [
  { code: "hinglish", label: "Hinglish", native: "Pune mix" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "en", label: "English", native: "EN" },
];

interface ComposerProps {
  file: File | null;
  previewUrl: string | null;
  fileNote: string | null;
  fileError: string | null;
  voiceUrl: string | null;
  note: string;
  language: ShopLanguage;
  activeSampleId: string | null;
  busy: boolean;
  onPickFile: (file: File) => void;
  onClearFile: () => void;
  onVoice: (blob: Blob | null) => void;
  onNote: (note: string) => void;
  onLanguage: (lang: ShopLanguage) => void;
  onSample: (preset: SampleBillPreset) => void;
  onSubmit: () => void;
}

export function Composer(props: ComposerProps) {
  const { file, previewUrl, busy } = props;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const recorder = useVoiceRecorder((blob) => props.onVoice(blob));
  const [noteOpen, setNoteOpen] = useState(props.note.length > 0);
  const showNote = noteOpen || props.note.length > 0;

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    if (picked) props.onPickFile(picked);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
    if (dropped) props.onPickFile(dropped);
  }

  return (
    <section aria-labelledby="composer-title" className="surface flex flex-col">
      <div className="px-5 pb-4 pt-5">
        <h2 id="composer-title" className="font-display text-[22px] font-semibold leading-tight">
          Check a supplier bill
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          Photo of the parchi, plus a voice note if you like. Every rate is checked against your
          Pune baseline.
        </p>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={handleInput} />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={handleInput}
      />

      <div className="px-5">
        {previewUrl ? (
          <figure className="overflow-hidden rounded-xl border border-line bg-sunk">
            <img
              src={previewUrl}
              alt="Selected supplier bill"
              className="max-h-64 w-full object-contain"
            />
            <figcaption className="flex items-center gap-2 border-t border-line bg-card px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{file?.name ?? "Supplier bill"}</p>
                <p className="num text-xs text-ink-3">
                  {props.fileNote ?? (file ? kb(file.size) : "")}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-ink hover:bg-sunk disabled:opacity-50"
              >
                Replace
              </button>
              <button
                type="button"
                disabled={busy}
                aria-label="Remove bill photo"
                onClick={props.onClearFile}
                className="grid size-11 place-items-center rounded-lg text-ink-2 hover:bg-leak-wash hover:text-leak disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            </figcaption>
          </figure>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
              dragging ? "border-accent bg-accent-wash" : "border-line-strong bg-paper"
            }`}
          >
            <ImagePlus className="size-7 text-ink-3" aria-hidden />
            <p className="mt-2 text-[15px] font-semibold">Add the bill photo</p>
            <p className="mt-0.5 text-sm text-ink-2">
              <span className="sm:hidden">Use the camera or pick from gallery</span>
              <span className="hidden sm:inline">Drop it here, paste with Ctrl+V, or choose a file</span>
            </p>
            <div className="mt-4 flex w-full flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-card hover:bg-[#35302a] sm:hidden"
              >
                <Camera className="size-4" />
                Take photo
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink"
              >
                Choose file
              </button>
            </div>
          </div>
        )}
        {props.fileError && (
          <p role="alert" className="mt-2 text-sm font-medium text-leak">
            {props.fileError}
          </p>
        )}
      </div>

      <div className="mt-4 px-5">
        <p className="eyebrow">No bill handy? Try a real parchi</p>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {SAMPLE_BILL_PRESETS.map((preset) => {
            const active = props.activeSampleId === preset.id;
            return (
              <li key={preset.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => props.onSample(preset)}
                  aria-pressed={active}
                  className={`group block w-full overflow-hidden rounded-lg border text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active ? "border-accent ring-1 ring-accent" : "border-line hover:border-ink"
                  }`}
                >
                  <img
                    src={preset.imageUrl}
                    alt=""
                    loading="lazy"
                    className="h-16 w-full object-cover object-top sm:h-20"
                  />
                  <span className="block border-t border-line bg-card px-2 py-1.5">
                    <span className="block truncate text-xs font-semibold">{preset.shortTitle}</span>
                    <span className="block truncate text-[11px] text-ink-3">{preset.subtitle}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-5 border-t border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Voice note <span className="font-normal text-ink-3">· optional</span></p>
            <p className="text-xs text-ink-2">Say what's expiring or who owes udhaar, in any language.</p>
          </div>
        </div>

        {recorder.isRecording ? (
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-leak/40 bg-leak-wash px-3 py-2">
            <span className="num w-10 text-sm font-semibold text-leak">{clock(recorder.seconds)}</span>
            <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
              {recorder.levels.map((lv, i) => (
                <span
                  key={i}
                  className="w-full rounded-full bg-leak"
                  style={{ height: `${Math.max(10, lv * 100)}%`, opacity: 0.35 + lv * 0.65 }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={recorder.stop}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-leak px-3 text-sm font-semibold text-white hover:bg-[#8f1c13]"
            >
              <Square className="size-3.5 fill-current" />
              Stop
            </button>
          </div>
        ) : props.voiceUrl ? (
          <div className="mt-3 flex items-center gap-2">
            <audio controls src={props.voiceUrl} className="h-11 min-w-0 flex-1" />
            <button
              type="button"
              disabled={busy}
              aria-label="Delete voice note"
              onClick={() => props.onVoice(null)}
              className="grid size-11 place-items-center rounded-lg text-ink-2 hover:bg-leak-wash hover:text-leak"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void recorder.start()}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink disabled:opacity-50"
          >
            <Mic className="size-4 text-accent" />
            Record (up to {recorder.maxSeconds}s)
          </button>
        )}
        {recorder.error && <p className="mt-2 text-sm text-warn">{recorder.error}</p>}

        {showNote ? (
          <div className="mt-3">
            <div className="flex items-center justify-between">
              <label htmlFor="context-note" className="text-sm font-semibold">
                Typed note
              </label>
              <button
                type="button"
                onClick={() => {
                  props.onNote("");
                  setNoteOpen(false);
                }}
                aria-label="Remove typed note"
                className="grid size-9 place-items-center rounded-md text-ink-3 hover:bg-sunk hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
            <textarea
              id="context-note"
              rows={3}
              value={props.note}
              onChange={(e) => props.onNote(e.target.value)}
              placeholder="e.g. 10 dahi cups expire tonight, Kulkarni udhaar ₹1,850 pending"
              className="mt-1 w-full resize-y rounded-lg border border-line-strong bg-card px-3 py-2 text-sm placeholder:text-ink-3 focus:border-accent focus:outline-none"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="mt-2 min-h-11 text-sm font-semibold text-accent-strong underline decoration-line-strong underline-offset-4 hover:decoration-accent"
          >
            Or type a note instead
          </button>
        )}
      </div>

      <fieldset className="border-t border-line px-5 py-4">
        <legend className="sr-only">Language for alerts and WhatsApp messages</legend>
        <p className="text-sm font-semibold" aria-hidden>
          Write messages in
        </p>
        <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-sunk p-1">
          {LANGUAGES.map((lang) => (
            <label
              key={lang.code}
              className="flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-md px-1 text-center has-[:checked]:bg-card has-[:checked]:shadow-[0_1px_2px_rgba(29,26,22,0.12)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="radio"
                name="shop-language"
                value={lang.code}
                checked={props.language === lang.code}
                onChange={() => props.onLanguage(lang.code)}
                className="sr-only"
              />
              <span className="text-[13px] font-semibold leading-tight">{lang.label}</span>
              <span className="text-[11px] leading-tight text-ink-3">{lang.native}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="sticky bottom-0 rounded-b-[14px] border-t border-line bg-card/95 px-5 py-4 backdrop-blur-sm">
        <button
          type="button"
          disabled={!file || busy}
          onClick={props.onSubmit}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[15px] font-semibold text-white transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-sunk disabled:text-ink-3"
        >
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Checking bill…
            </>
          ) : (
            "Check this bill"
          )}
        </button>
        {!file && !busy && (
          <p className="mt-2 text-center text-xs text-ink-3">Add a bill photo or pick a sample to start</p>
        )}
      </div>
    </section>
  );
}
