export type QRContentType = "url" | "text" | "wifi" | "vcard";

export type QRErrorCorrection = "L" | "M" | "Q" | "H";

export type QRShapeStyle = "classic" | "pixel" | "dotted" | "rounded";

export interface QRCodeRecord {
  id: string;
  label: string;
  contentType: QRContentType;
  /** Fixed, permanent payload encoded directly in the QR matrix. */
  payload: string;
  foregroundColor: string;
  backgroundColor?: string;
  shape?: QRShapeStyle;
  logoDataUrl?: string | null;
  fillImageDataUrl?: string | null;
  errorCorrection: QRErrorCorrection;
  /** ISO timestamp when created. Permanent (expiresAt is always null). */
  createdAt: string;
  expiresAt: null;
  /** Optional scan metrics populated when connected to a tracking-enabled REST backend. */
  scanCount?: number;
  lastScannedAt?: string | null;
}

export type CreateQRRecordInput = Omit<QRCodeRecord, "id" | "createdAt" | "expiresAt">;

export type BackendDriver = "local" | "rest";

export interface RestBackendConfig {
  baseUrl: string;
  authToken?: string;
  listPath: string;
  createPath: string;
  deletePathPattern: string;
}

export interface BackendConnectionConfig {
  driver: BackendDriver;
  rest: RestBackendConfig;
}

/**
 * Implement this interface to connect OnlyCodes to any custom backend
 * (Supabase, Firebase, Express, FastAPI, Rails, etc.) after downloading.
 */
export interface QRBackendAdapter {
  readonly id: BackendDriver;
  readonly displayName: string;
  list(): Promise<QRCodeRecord[]>;
  create(input: CreateQRRecordInput): Promise<QRCodeRecord>;
  remove(id: string): Promise<void>;
  importBulk(records: QRCodeRecord[]): Promise<QRCodeRecord[]>;
  testConnection(): Promise<{ ok: boolean; message: string }>;
}
