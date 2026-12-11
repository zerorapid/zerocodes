import type {
  QRCodeRecord,
  QRContentType,
  QRShapeStyle,
} from "./storage/types";

const ANALYTICS_KEY = "onlycodes.analytics.v1";

export type ExportFormat = "png" | "svg" | "copy" | "zip" | "pdf";

export interface UsageAnalytics {
  totalExports: number;
  exportsByFormat: Record<ExportFormat, number>;
  exportsByCodeId: Record<string, number>;
  lastExportedAt: string | null;
}

const DEFAULT_ANALYTICS: UsageAnalytics = {
  totalExports: 0,
  exportsByFormat: {
    png: 0,
    svg: 0,
    copy: 0,
    zip: 0,
    pdf: 0,
  },
  exportsByCodeId: {},
  lastExportedAt: null,
};

export function loadAnalytics(): UsageAnalytics {
  try {
    const raw = window.localStorage.getItem(ANALYTICS_KEY);
    if (!raw) return { ...DEFAULT_ANALYTICS, exportsByFormat: { ...DEFAULT_ANALYTICS.exportsByFormat }, exportsByCodeId: {} };
    const parsed = JSON.parse(raw) as Partial<UsageAnalytics>;
    return {
      totalExports: typeof parsed.totalExports === "number" ? parsed.totalExports : 0,
      exportsByFormat: {
        ...DEFAULT_ANALYTICS.exportsByFormat,
        ...(parsed.exportsByFormat ?? {}),
      },
      exportsByCodeId:
        parsed.exportsByCodeId && typeof parsed.exportsByCodeId === "object"
          ? parsed.exportsByCodeId
          : {},
      lastExportedAt: parsed.lastExportedAt ?? null,
    };
  } catch {
    return { ...DEFAULT_ANALYTICS, exportsByFormat: { ...DEFAULT_ANALYTICS.exportsByFormat }, exportsByCodeId: {} };
  }
}

export function recordExportEvent(
  format: ExportFormat,
  codeIds: string[] = []
): UsageAnalytics {
  const current = loadAnalytics();
  const nextByCode = { ...current.exportsByCodeId };
  for (const id of codeIds) {
    if (!id) continue;
    nextByCode[id] = (nextByCode[id] ?? 0) + 1;
  }

  const next: UsageAnalytics = {
    totalExports: current.totalExports + 1,
    exportsByFormat: {
      ...current.exportsByFormat,
      [format]: (current.exportsByFormat[format] ?? 0) + 1,
    },
    exportsByCodeId: nextByCode,
    lastExportedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(ANALYTICS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return next;
}

export function resetAnalytics(): UsageAnalytics {
  const fresh: UsageAnalytics = {
    totalExports: 0,
    exportsByFormat: { png: 0, svg: 0, copy: 0, zip: 0, pdf: 0 },
    exportsByCodeId: {},
    lastExportedAt: null,
  };
  try {
    window.localStorage.setItem(ANALYTICS_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}

export interface LibraryAnalyticsSummary {
  totalCodes: number;
  withLogoCount: number;
  customColorCount: number;
  totalBackendScans: number | null;
  byType: Record<QRContentType, number>;
  byShape: Record<QRShapeStyle, number>;
  dailyCreated: { dateKey: string; label: string; count: number }[];
  topExportedCodes: { record: QRCodeRecord; exportCount: number }[];
}

export function computeLibraryAnalytics(
  records: QRCodeRecord[],
  usage: UsageAnalytics
): LibraryAnalyticsSummary {
  const byType: Record<QRContentType, number> = {
    url: 0,
    text: 0,
    wifi: 0,
    vcard: 0,
  };
  const byShape: Record<QRShapeStyle, number> = {
    classic: 0,
    pixel: 0,
    dotted: 0,
    rounded: 0,
  };

  let withLogoCount = 0;
  let customColorCount = 0;
  let hasAnyBackendScan = false;
  let scanSum = 0;

  for (const r of records) {
    byType[r.contentType] = (byType[r.contentType] ?? 0) + 1;
    const shape = r.shape || "classic";
    byShape[shape] = (byShape[shape] ?? 0) + 1;

    if (r.logoDataUrl) withLogoCount += 1;
    if (
      r.fillImageDataUrl ||
      r.foregroundColor.toLowerCase() !== "#1d1d1f" ||
      (r.backgroundColor && r.backgroundColor.toLowerCase() !== "#ffffff")
    ) {
      customColorCount += 1;
    }

    if (typeof r.scanCount === "number") {
      hasAnyBackendScan = true;
      scanSum += r.scanCount;
    }
  }

  // Last 7 days creation activity
  const today = new Date();
  const dailyCreated: { dateKey: string; label: string; count: number }[] = [];
  const countByDateKey = new Map<string, number>();

  for (const r of records) {
    const d = new Date(r.createdAt);
    if (!Number.isNaN(d.getTime())) {
      const key = d.toISOString().slice(0, 10);
      countByDateKey.set(key, (countByDateKey.get(key) ?? 0) + 1);
    }
  }

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    dailyCreated.push({
      dateKey,
      label,
      count: countByDateKey.get(dateKey) ?? 0,
    });
  }

  const topExportedCodes = records
    .map((record) => ({
      record,
      exportCount: usage.exportsByCodeId[record.id] ?? 0,
    }))
    .filter((entry) => entry.exportCount > 0 || typeof entry.record.scanCount === "number")
    .sort((a, b) => {
      const aScore = a.exportCount + (a.record.scanCount ?? 0);
      const bScore = b.exportCount + (b.record.scanCount ?? 0);
      return bScore - aScore;
    })
    .slice(0, 5);

  return {
    totalCodes: records.length,
    withLogoCount,
    customColorCount,
    totalBackendScans: hasAnyBackendScan ? scanSum : null,
    byType,
    byShape,
    dailyCreated,
    topExportedCodes,
  };
}
