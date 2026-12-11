import type {
  CreateQRRecordInput,
  QRBackendAdapter,
  QRCodeRecord,
} from "./types";

const STORAGE_KEY = "onlycodes.qr_records.v1";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `qr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readLocalRecords(): QRCodeRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      expiresAt: null,
    }));
  } catch {
    return [];
  }
}

function writeLocalRecords(records: QRCodeRecord[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export class LocalStorageAdapter implements QRBackendAdapter {
  readonly id = "local" as const;
  readonly displayName = "Browser Local Storage";

  async list(): Promise<QRCodeRecord[]> {
    const records = readLocalRecords();
    return records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async create(input: CreateQRRecordInput): Promise<QRCodeRecord> {
    const next: QRCodeRecord = {
      ...input,
      id: generateId(),
      createdAt: new Date().toISOString(),
      expiresAt: null,
    };
    const existing = readLocalRecords();
    writeLocalRecords([next, ...existing]);
    return next;
  }

  async remove(id: string): Promise<void> {
    const existing = readLocalRecords();
    const filtered = existing.filter((item) => item.id !== id);
    writeLocalRecords(filtered);
  }

  async importBulk(records: QRCodeRecord[]): Promise<QRCodeRecord[]> {
    const existing = readLocalRecords();
    const existingIds = new Set(existing.map((r) => r.id));
    const merged = [
      ...records
        .filter((r) => r && r.payload && !existingIds.has(r.id))
        .map((r) => ({
          ...r,
          id: r.id || generateId(),
          createdAt: r.createdAt || new Date().toISOString(),
          expiresAt: null as null,
        })),
      ...existing,
    ];
    writeLocalRecords(merged);
    return merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async testConnection(): Promise<{ ok: boolean; message: string }> {
    try {
      const probeKey = "__onlycodes_probe__";
      window.localStorage.setItem(probeKey, "1");
      window.localStorage.removeItem(probeKey);
      return {
        ok: true,
        message: "Local browser storage is active. Saved codes stay permanently until deleted.",
      };
    } catch {
      return {
        ok: false,
        message: "Browser local storage is unavailable in this context.",
      };
    }
  }
}
