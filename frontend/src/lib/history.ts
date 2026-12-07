import type { AnalyzeSlipResponse, ShopLanguage } from "../types/api";

const STORAGE_KEY = "dukaancfo.audits.v1";
const MAX_ENTRIES = 25;

export interface AuditRecord {
  id: string;
  createdAt: string;
  label: string;
  /** Only stored for bundled sample bills; user photos stay on the device session only. */
  previewUrl: string | null;
  language: ShopLanguage;
  result: AnalyzeSlipResponse;
}

function isAuditRecord(value: unknown): value is AuditRecord {
  if (typeof value !== "object" || value === null) return false;
  const rec = value as Partial<AuditRecord>;
  return (
    typeof rec.id === "string" &&
    typeof rec.createdAt === "string" &&
    typeof rec.label === "string" &&
    typeof rec.result === "object" &&
    rec.result !== null &&
    Array.isArray(rec.result.extracted_items)
  );
}

export function loadHistory(): AuditRecord[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isAuditRecord) : [];
  } catch {
    // Corrupt or foreign data under our key: drop it rather than crash the app.
    window.localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function saveHistory(records: AuditRecord[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_ENTRIES)));
}

export function newAuditRecord(params: Omit<AuditRecord, "id" | "createdAt">): AuditRecord {
  return {
    ...params,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
}

export interface HistoryTotals {
  bills: number;
  leakageInr: number;
  billedInr: number;
}

export function totals(records: AuditRecord[]): HistoryTotals {
  return records.reduce<HistoryTotals>(
    (acc, r) => ({
      bills: acc.bills + 1,
      leakageInr: acc.leakageInr + r.result.summary_metrics.total_leakage_detected_inr,
      billedInr: acc.billedInr + r.result.summary_metrics.total_bill_inr,
    }),
    { bills: 0, leakageInr: 0, billedInr: 0 }
  );
}
