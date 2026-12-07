import type {
  AnalyzeSlipResponse,
  GeneratePosterRequest,
  GeneratePosterResponse,
  LedgerResponse,
  ShopLanguage,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  try {
    const data = (await res.json()) as {
      error_code?: string;
      message?: string;
      detail?: string;
    };
    const code = data.error_code ?? `HTTP_${res.status}`;
    const message =
      data.message ?? data.detail ?? `Request failed with status ${res.status}.`;
    return new ApiClientError(res.status, code, message);
  } catch {
    return new ApiClientError(
      res.status,
      `HTTP_${res.status}`,
      `Request failed with status ${res.status}.`
    );
  }
}

/** Shopkeeper-readable explanation for each failure mode in the API contract. */
export function describeApiError(code: string, status: number): { title: string; hint: string } {
  if (status === 413 || code.includes("TOO_LARGE")) {
    return {
      title: "That file is too big",
      hint: "Bill photos must be under 10 MB and voice notes under 5 MB. Retake the photo closer, or record a shorter note.",
    };
  }
  if (status === 400) {
    return {
      title: "We couldn't read that file",
      hint: "Use a JPEG, PNG or WEBP photo of the bill. Voice notes can be MP3, WAV, OGG, M4A or WEBM.",
    };
  }
  if (status === 504) {
    return {
      title: "Reading the bill took too long",
      hint: "Gemini did not answer within 30 seconds. This is usually temporary, so try again in a moment.",
    };
  }
  if (status === 502 || status === 503) {
    return {
      title: "The AI service is busy",
      hint: "We retried twice and still got no answer. Your photo is kept, so you can retry right away.",
    };
  }
  if (status === 0) {
    return {
      title: "You seem to be offline",
      hint: "Check mobile data or Wi-Fi, then retry. Your photo and note are still here.",
    };
  }
  return {
    title: "Something went wrong checking this bill",
    hint: "Retry once. If it keeps failing, try a clearer photo.",
  };
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("application/json")) {
    throw new ApiClientError(
      503,
      "BACKEND_UNAVAILABLE",
      "Static hosting cannot run Python AI inference without a backend URL."
    );
  }
  return (await res.json()) as T;
}

export async function fetchLedger(): Promise<LedgerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/ledger`);
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return parseJsonResponse<LedgerResponse>(res);
}

export async function analyzeSupplierSlip(params: {
  billImage: File;
  voiceNote?: Blob | null;
  voiceFileName?: string;
  shopLanguage: ShopLanguage;
  contextNote?: string;
  signal?: AbortSignal;
}): Promise<AnalyzeSlipResponse> {
  const form = new FormData();
  form.append("bill_image", params.billImage);
  if (params.voiceNote) {
    const ext = params.voiceFileName ?? "voice-note.webm";
    form.append("voice_note", params.voiceNote, ext);
  }
  form.append("shop_language", params.shopLanguage);
  if (params.contextNote && params.contextNote.trim().length > 0) {
    form.append("context_note", params.contextNote.trim());
  }

  const res = await fetch(`${API_BASE}/api/v1/analyze-slip`, {
    method: "POST",
    body: form,
    signal: params.signal,
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return parseJsonResponse<AnalyzeSlipResponse>(res);
}

export async function generatePromoPoster(
  payload: GeneratePosterRequest
): Promise<GeneratePosterResponse> {
  const res = await fetch(`${API_BASE}/api/v1/generate-poster`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return parseJsonResponse<GeneratePosterResponse>(res);
}
