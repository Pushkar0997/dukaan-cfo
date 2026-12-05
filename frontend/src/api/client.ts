import type {
  AnalyzeSlipResponse,
  ErrorResponse,
  GeneratePosterRequest,
  GeneratePosterResponse,
  LedgerResponse,
  ShopLanguage,
} from "../types/api";

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;

  constructor(status: number, errorCode: string, message: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }
  let code = "HTTP_ERROR";
  let message = `Request failed (${response.status})`;
  try {
    const body = (await response.json()) as Partial<ErrorResponse>;
    if (body.error_code) code = body.error_code;
    if (body.message) message = body.message;
  } catch {
    // Fallback to HTTP status text when response body is non-JSON.
  }
  throw new ApiError(response.status, code, message);
}

export async function fetchLedger(): Promise<LedgerResponse> {
  const response = await fetch("/api/v1/ledger");
  return parseJsonOrThrow<LedgerResponse>(response);
}

export async function analyzeSlip(
  billImage: File,
  shopLanguage: ShopLanguage,
  voiceNote: File | null
): Promise<AnalyzeSlipResponse> {
  const formData = new FormData();
  formData.append("bill_image", billImage);
  formData.append("shop_language", shopLanguage);
  if (voiceNote) {
    formData.append("voice_note", voiceNote);
  }

  const response = await fetch("/api/v1/analyze-slip", {
    method: "POST",
    body: formData,
  });
  return parseJsonOrThrow<AnalyzeSlipResponse>(response);
}

export async function generatePoster(
  payload: GeneratePosterRequest
): Promise<GeneratePosterResponse> {
  const response = await fetch("/api/v1/generate-poster", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<GeneratePosterResponse>(response);
}
