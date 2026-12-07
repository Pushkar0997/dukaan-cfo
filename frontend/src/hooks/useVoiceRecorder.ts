import { useCallback, useEffect, useRef, useState } from "react";

const MAX_SECONDS = 60;
const MAX_BYTES = 5 * 1024 * 1024;
const LEVEL_BARS = 24;

export interface VoiceRecorderState {
  isRecording: boolean;
  seconds: number;
  levels: number[];
  error: string | null;
  maxSeconds: number;
  start: () => Promise<void>;
  stop: () => void;
}

/**
 * MediaRecorder wrapper with a live input-level meter (so shopkeepers can see the mic is
 * hearing them) and a hard 60 s cap that keeps notes under the 5 MB contract limit.
 */
export function useVoiceRecorder(onRecorded: (blob: Blob) => void): VoiceRecorderState {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(LEVEL_BARS).fill(0));
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const onRecordedRef = useRef(onRecorded);
  onRecordedRef.current = onRecorded;

  const teardown = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
    setLevels(Array(LEVEL_BARS).fill(0));
  }, []);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state === "recording") rec.stop();
    setIsRecording(false);
  }, []);

  useEffect(() => () => {
    const rec = recorderRef.current;
    if (rec && rec.state === "recording") rec.stop();
    teardown();
  }, [teardown]);

  useEffect(() => {
    if (isRecording && seconds >= MAX_SECONDS) stop();
  }, [isRecording, seconds, stop]);

  const start = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser can't record audio. Type a short note instead.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow it in browser settings, or type a note instead.");
      return;
    }
    streamRef.current = stream;
    const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
    const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      teardown();
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      if (blob.size > MAX_BYTES) {
        setError("That note is over 5 MB. Record a shorter one.");
        return;
      }
      if (blob.size > 0) onRecordedRef.current(blob);
    };

    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let lastPaint = 0;
    const tick = (now: number) => {
      rafRef.current = requestAnimationFrame(tick);
      if (now - lastPaint < 90) return;
      lastPaint = now;
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
      const level = Math.min(1, peak / 64);
      setLevels((prev) => [...prev.slice(1), level]);
    };
    rafRef.current = requestAnimationFrame(tick);

    recorderRef.current = recorder;
    recorder.start();
    setSeconds(0);
    setIsRecording(true);
    timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
  }, [teardown]);

  return { isRecording, seconds, levels, error, maxSeconds: MAX_SECONDS, start, stop };
}
