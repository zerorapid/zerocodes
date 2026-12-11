import type {
  CreateQRRecordInput,
  QRBackendAdapter,
  QRCodeRecord,
  RestBackendConfig,
} from "./types";

function joinUrl(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export class RestApiAdapter implements QRBackendAdapter {
  readonly id = "rest" as const;
  readonly displayName = "Custom REST Backend";
  private config: RestBackendConfig;

  constructor(config: RestBackendConfig) {
    this.config = config;
  }

  private buildHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.config.authToken && this.config.authToken.trim().length > 0) {
      const token = this.config.authToken.trim();
      headers["Authorization"] = token.startsWith("Bearer ")
        ? token
        : `Bearer ${token}`;
    }
    return headers;
  }

  private assertConfigured(): void {
    if (!this.config.baseUrl || !this.config.baseUrl.trim()) {
      throw new Error("Please configure a REST API Base URL in Backend Settings.");
    }
  }

  async list(): Promise<QRCodeRecord[]> {
    this.assertConfigured();
    const res = await fetch(joinUrl(this.config.baseUrl, this.config.listPath), {
      method: "GET",
      headers: this.buildHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Backend list request failed (${res.status}).`);
    }
    const data = await res.json();
    const list: QRCodeRecord[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.data)
      ? data.data
      : [];

    return list
      .map((item) => ({ ...item, expiresAt: null as null }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async create(input: CreateQRRecordInput): Promise<QRCodeRecord> {
    this.assertConfigured();
    const body = {
      ...input,
      expiresAt: null,
    };
    const res = await fetch(joinUrl(this.config.baseUrl, this.config.createPath), {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Backend create request failed (${res.status}).`);
    }
    const created = await res.json();
    return {
      ...(created?.data ?? created),
      expiresAt: null,
    };
  }

  async remove(id: string): Promise<void> {
    this.assertConfigured();
    const path = this.config.deletePathPattern.replace(":id", encodeURIComponent(id));
    const res = await fetch(joinUrl(this.config.baseUrl, path), {
      method: "DELETE",
      headers: this.buildHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Backend delete request failed (${res.status}).`);
    }
  }

  async importBulk(records: QRCodeRecord[]): Promise<QRCodeRecord[]> {
    for (const record of records) {
      await this.create({
        label: record.label,
        contentType: record.contentType,
        payload: record.payload,
        foregroundColor: record.foregroundColor,
        backgroundColor: record.backgroundColor,
        shape: record.shape,
        logoDataUrl: record.logoDataUrl,
        fillImageDataUrl: record.fillImageDataUrl,
        errorCorrection: record.errorCorrection,
      });
    }
    return this.list();
  }

  async testConnection(): Promise<{ ok: boolean; message: string }> {
    try {
      this.assertConfigured();
      const res = await fetch(joinUrl(this.config.baseUrl, this.config.listPath), {
        method: "GET",
        headers: this.buildHeaders(),
      });
      if (!res.ok) {
        return {
          ok: false,
          message: `Endpoint responded with HTTP ${res.status}. Verify URL and CORS headers.`,
        };
      }
      return {
        ok: true,
        message: "Connected successfully to your REST backend.",
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Network error reaching custom backend.",
      };
    }
  }
}
