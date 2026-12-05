import type {
  AnalyzeSlipResponse,
  GeneratePosterRequest,
  GeneratePosterResponse,
  LedgerResponse,
  ShopLanguage,
} from "../types/api";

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

export async function fetchLedger(): Promise<LedgerResponse> {
  const res = await fetch("/api/v1/ledger");
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return (await res.json()) as LedgerResponse;
}

export async function analyzeSupplierSlip(params: {
  billImage: File;
  voiceNote?: Blob | null;
  voiceFileName?: string;
  shopLanguage: ShopLanguage;
  contextNote?: string;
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

  const res = await fetch("/api/v1/analyze-slip", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return (await res.json()) as AnalyzeSlipResponse;
}

export async function generatePromoPoster(
  payload: GeneratePosterRequest
): Promise<GeneratePosterResponse> {
  const res = await fetch("/api/v1/generate-poster", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return (await res.json()) as GeneratePosterResponse;
}
