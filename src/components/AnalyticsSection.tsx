import { motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { AnimatedBarChartIcon } from "@/src/components/AnimatedIcons";
import {
  computeLibraryAnalytics,
  type UsageAnalytics,
} from "@/src/lib/analytics";
import { contentTypeLabel, shapeStyleLabel } from "@/src/lib/qrUtils";
import type {
  BackendDriver,
  QRCodeRecord,
  QRContentType,
  QRShapeStyle,
} from "@/src/lib/storage/types";

interface AnalyticsSectionProps {
  records: QRCodeRecord[];
  usage: UsageAnalytics;
  backendDriver: BackendDriver;
  onResetUsage: () => void;
}

const TYPE_KEYS: QRContentType[] = ["url", "text", "wifi", "vcard"];
const SHAPE_KEYS: QRShapeStyle[] = ["dotted", "pixel", "rounded", "classic"];

export function AnalyticsSection({
  records,
  usage,
  backendDriver,
  onResetUsage,
}: AnalyticsSectionProps) {
  const reduced = useReducedMotion();
  const summary = computeLibraryAnalytics(records, usage);
  const maxDaily = Math.max(1, ...summary.dailyCreated.map((d) => d.count));

  return (
    <section id="analytics" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#1D1D1F] flex items-center gap-2">
            <AnimatedBarChartIcon className="h-4 w-4 text-[#972093]" />
            <span>Analytics</span>
          </h2>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {summary.totalBackendScans !== null
              ? "Library composition, export activity, and backend scan metrics."
              : "Real library composition and export activity across your saved codes."}
          </p>
        </div>

        {usage.totalExports > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetUsage}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset export counters</span>
          </Button>
        )}
      </div>

      {/* Top 4-Column Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[#6E6E73]">Saved Codes</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F] tabular-nums">
              {summary.totalCodes}
            </p>
            <p className="mt-1 text-xs text-[#86868B]">Permanent · No expiry</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[#6E6E73]">Total Exports</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F] tabular-nums">
              {usage.totalExports}
            </p>
            <p className="mt-1 text-xs text-[#86868B] tabular-nums">
              {usage.exportsByFormat.png} PNG · {usage.exportsByFormat.svg} SVG ·{" "}
              {usage.exportsByFormat.zip + usage.exportsByFormat.pdf} Batch
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[#6E6E73]">Branded with Logo</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F] tabular-nums">
              {summary.withLogoCount}
            </p>
            <p className="mt-1 text-xs text-[#86868B] tabular-nums">
              {summary.customColorCount} custom color{" "}
              {summary.customColorCount === 1 ? "theme" : "themes"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[#6E6E73]">
              {summary.totalBackendScans !== null ? "Backend Scans" : "Tracking Mode"}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F] tabular-nums">
              {summary.totalBackendScans !== null
                ? summary.totalBackendScans
                : backendDriver === "rest"
                ? "REST API"
                : "Direct"}
            </p>
            <p className="mt-1 text-xs text-[#86868B]">
              {summary.totalBackendScans !== null
                ? "Synced from connected backend"
                : "Fixed offline matrix (zero redirect)"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 7-Day Creation Activity */}
        <Card className="lg:col-span-5">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">
                Created Last 7 Days
              </h3>
              <span className="text-xs text-[#86868B] tabular-nums">
                {summary.dailyCreated.reduce((acc, d) => acc + d.count, 0)} total
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
              {summary.dailyCreated.map((day) => {
                const heightPct =
                  day.count === 0 ? 6 : Math.max(14, (day.count / maxDaily) * 100);
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end gap-2 h-full"
                  >
                    <span className="text-[11px] font-medium text-[#6E6E73] tabular-nums">
                      {day.count > 0 ? day.count : ""}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <motion.div
                        initial={reduced ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          height: `${heightPct}%`,
                          transformOrigin: "bottom",
                        }}
                        className={`w-full max-w-[26px] rounded-md ${
                          day.count > 0 ? "bg-[#972093]" : "bg-[#EFEFF2]"
                        }`}
                        title={`${day.dateKey}: ${day.count} created`}
                      />
                    </div>
                    <span className="text-[11px] text-[#86868B]">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Content Types & Shapes */}
        <Card className="lg:col-span-4">
          <CardContent className="p-6 space-y-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              Types & Shapes
            </h3>

            <div className="space-y-3">
              {TYPE_KEYS.map((typeKey) => {
                const count = summary.byType[typeKey];
                const pct =
                  summary.totalCodes > 0
                    ? Math.round((count / summary.totalCodes) * 100)
                    : 0;
                return (
                  <div key={typeKey} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#1D1D1F] font-medium">
                        {contentTypeLabel(typeKey)}
                      </span>
                      <span className="text-[#6E6E73] tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EFEFF2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#972093] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E5E5EA] grid grid-cols-4 gap-2 text-center">
              {SHAPE_KEYS.map((shapeKey) => (
                <div key={shapeKey} className="py-1">
                  <p className="text-sm font-semibold text-[#1D1D1F] tabular-nums">
                    {summary.byShape[shapeKey]}
                  </p>
                  <p className="text-[11px] text-[#86868B]">
                    {shapeStyleLabel(shapeKey)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Exported / Scanned Codes */}
        <Card className="lg:col-span-3">
          <CardContent className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              Most Used Codes
            </h3>

            {summary.topExportedCodes.length === 0 ? (
              <p className="text-xs text-[#6E6E73] leading-relaxed pt-2">
                Export, copy, or batch-download any saved QR code to see its usage activity here.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E5EA]">
                {summary.topExportedCodes.map(({ record, exportCount }) => (
                  <div
                    key={record.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1D1D1F] truncate">
                        {record.label}
                      </p>
                      <p className="text-[11px] text-[#86868B]">
                        {contentTypeLabel(record.contentType)}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#972093] tabular-nums shrink-0">
                      {typeof record.scanCount === "number"
                        ? `${record.scanCount} scans`
                        : `${exportCount} ${exportCount === 1 ? "export" : "exports"}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
