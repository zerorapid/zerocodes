import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  AnimatedArchiveIcon,
  AnimatedCopyIcon,
  AnimatedDownloadIcon,
  AnimatedPdfIcon,
  AnimatedPlusIcon,
  AnimatedQrIcon,
  AnimatedSelectIcon,
  AnimatedTrashIcon,
  AnimatedTypeIcon,
} from "@/src/components/AnimatedIcons";
import { BatchExportDialog } from "@/src/components/BatchExportDialog";
import { QrPreviewSvg } from "@/src/components/QrPreviewSvg";
import { exportCodesAsPdf, exportCodesAsZip } from "@/src/lib/batchExport";
import type { ExportFormat } from "@/src/lib/analytics";
import {
  contentTypeLabel,
  downloadQrPng,
  downloadQrSvg,
  formatQrDate,
  shapeStyleLabel,
  verifySavedQrCode,
  type QrVerificationResult,
} from "@/src/lib/qrUtils";
import type { QRCodeRecord, QRContentType } from "@/src/lib/storage/types";

interface SavedCodesLibraryProps {
  records: QRCodeRecord[];
  loading: boolean;
  error: string | null;
  onDelete: (id: string) => Promise<void>;
  onImport: (records: QRCodeRecord[]) => Promise<void>;
  onRecordExport: (format: ExportFormat, codeIds?: string[]) => void;
}

const FILTER_OPTIONS: { value: "all" | QRContentType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "url", label: "URL" },
  { value: "text", label: "Text" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "vcard", label: "Contact" },
];

export function SavedCodesLibrary({
  records,
  loading,
  error,
  onDelete,
  onImport,
  onRecordExport,
}: SavedCodesLibraryProps) {
  const reduced = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | QRContentType>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [inspectRecord, setInspectRecord] = useState<QRCodeRecord | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState<"zip" | "pdf" | null>(null);
  const [verificationMap, setVerificationMap] = useState<
    Record<string, QrVerificationResult>
  >({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((item) => {
      if (typeFilter !== "all" && item.contentType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.payload.toLowerCase().includes(q)
      );
    });
  }, [records, query, typeFilter]);

  const activeSelectedIds = useMemo(() => {
    const valid = new Set(records.map((r) => r.id));
    return Array.from(selectedIds).filter((id) => valid.has(id));
  }, [records, selectedIds]);

  const exportTargetRecords = useMemo(() => {
    if (activeSelectedIds.length > 0) {
      const selectedSet = new Set(activeSelectedIds);
      return records.filter((r) => selectedSet.has(r.id));
    }
    return filtered;
  }, [activeSelectedIds, records, filtered]);

  const allFilteredSelected =
    filtered.length > 0 &&
    filtered.every((r) => activeSelectedIds.includes(r.id));

  const verifiedSummary = useMemo(() => {
    const entries = exportTargetRecords
      .map((r) => verificationMap[r.id])
      .filter(Boolean);
    if (entries.length === 0) return null;
    const passed = entries.filter((e) => e.ok).length;
    return { total: entries.length, passed, warnings: entries.length - passed };
  }, [exportTargetRecords, verificationMap]);

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((r) => r.id)));
    }
  };

  const handleBulkZip = async () => {
    if (exportTargetRecords.length === 0) return;
    setBulkBusy("zip");
    try {
      await exportCodesAsZip(exportTargetRecords, { format: "both" });
      onRecordExport(
        "zip",
        exportTargetRecords.map((r) => r.id)
      );
      toast.success(
        `Bulk ZIP downloaded (${exportTargetRecords.length} ${
          exportTargetRecords.length === 1 ? "code" : "codes"
        }).`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk ZIP failed.");
    } finally {
      setBulkBusy(null);
    }
  };

  const handleBulkPdf = async () => {
    if (exportTargetRecords.length === 0) return;
    setBulkBusy("pdf");
    try {
      await exportCodesAsPdf(exportTargetRecords, {
        perPage: 6,
        includePayload: true,
      });
      onRecordExport(
        "pdf",
        exportTargetRecords.map((r) => r.id)
      );
      toast.success(
        `Bulk PDF downloaded (${exportTargetRecords.length} ${
          exportTargetRecords.length === 1 ? "code" : "codes"
        }).`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk PDF failed.");
    } finally {
      setBulkBusy(null);
    }
  };

  const handleVerifyTargets = () => {
    if (exportTargetRecords.length === 0) return;
    const nextMap: Record<string, QrVerificationResult> = { ...verificationMap };
    let passed = 0;
    for (const rec of exportTargetRecords) {
      const res = verifySavedQrCode(rec);
      nextMap[rec.id] = res;
      if (res.ok) passed += 1;
    }
    setVerificationMap(nextMap);

    if (passed === exportTargetRecords.length) {
      toast.success(
        `Verified all ${passed} permanent ${passed === 1 ? "code" : "codes"}.`
      );
    } else {
      toast.warning(
        `Verified ${passed} of ${exportTargetRecords.length} codes. Check highlighted contrast or URL warnings.`
      );
    }
  };

  const handleAddSampleCodes = async () => {
    const now = new Date().toISOString();
    const samples: QRCodeRecord[] = [
      {
        id: `sample_web_${Date.now()}`,
        label: "Company Website",
        contentType: "url",
        payload: "https://example.com",
        foregroundColor: "#1D1D1F",
        backgroundColor: "#FFFFFF",
        shape: "dotted",
        errorCorrection: "M",
        createdAt: now,
        expiresAt: null,
      },
      {
        id: `sample_wifi_${Date.now() + 1}`,
        label: "Studio Guest Wi-Fi",
        contentType: "wifi",
        payload: "WIFI:T:WPA;S:StudioGuest;P:onlycodes2026;;",
        foregroundColor: "#972093",
        backgroundColor: "#F0F7FF",
        shape: "rounded",
        errorCorrection: "M",
        createdAt: now,
        expiresAt: null,
      },
      {
        id: `sample_note_${Date.now() + 2}`,
        label: "Asset Tag #104",
        contentType: "text",
        payload: "ASSET-TAG-2026-104",
        foregroundColor: "#1D1D1F",
        backgroundColor: "#FFFFFF",
        shape: "pixel",
        errorCorrection: "M",
        createdAt: now,
        expiresAt: null,
      },
    ];
    await onImport(samples);
    toast.success("Added 3 sample codes to test bulk download & verification.");
  };

  const handleCopyPayload = async (record: QRCodeRecord) => {
    try {
      await navigator.clipboard.writeText(record.payload);
      setCopiedId(record.id);
      onRecordExport("copy", [record.id]);
      toast.success("Copied to clipboard.");
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      toast.error("Unable to copy.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (inspectRecord?.id === id) setInspectRecord(null);
      toast.success("QR code deleted.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete QR code."
      );
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `onlycodes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${records.length} QR codes.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        toast.error("Invalid backup file. Expected a JSON array.");
        return;
      }
      await onImport(parsed);
      toast.success("Imported QR codes into active storage.");
    } catch {
      toast.error("Could not parse JSON backup file.");
    } finally {
      e.target.value = "";
    }
  };

  const inspectVerification = inspectRecord
    ? verifySavedQrCode(inspectRecord)
    : null;

  return (
    <section id="saved-codes" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#1D1D1F]">
            Saved QR Codes
          </h2>
          <p className="mt-1 text-sm text-[#6E6E73] tabular-nums">
            {records.length} {records.length === 1 ? "code" : "codes"} · Permanent until deleted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={records.length === 0}
            onClick={handleExportJson}
          >
            <AnimatedDownloadIcon className="h-3.5 w-3.5" />
            <span>Backup JSON</span>
          </Button>
        </div>
      </div>

      {/* Bulk Download & Verification Bar */}
      {records.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[#E5E5EA] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6E6E73]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={toggleSelectAllFiltered}
            >
              <AnimatedSelectIcon className="h-3.5 w-3.5" />
              <span>{allFilteredSelected ? "Clear Selection" : "Select All"}</span>
            </Button>
            <span className="tabular-nums">
              {activeSelectedIds.length > 0
                ? `${activeSelectedIds.length} selected for bulk actions`
                : `Bulk scope: all ${exportTargetRecords.length} shown`}
            </span>
            {verifiedSummary && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                    verifiedSummary.warnings === 0
                      ? "text-[#15803D]"
                      : "text-[#D97706]"
                  }`}
                >
                  {verifiedSummary.warnings === 0 ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {verifiedSummary.passed}/{verifiedSummary.total} verified
                  </span>
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportTargetRecords.length === 0}
              onClick={handleVerifyTargets}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#972093]" />
              <span>Verify Codes</span>
            </Button>

            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={exportTargetRecords.length === 0 || bulkBusy !== null}
              onClick={handleBulkZip}
            >
              <AnimatedArchiveIcon className="h-3.5 w-3.5" />
              <span>
                {bulkBusy === "zip" ? "Zipping..." : "Bulk Download ZIP"}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportTargetRecords.length === 0 || bulkBusy !== null}
              onClick={handleBulkPdf}
            >
              <AnimatedPdfIcon className="h-3.5 w-3.5 text-[#972093]" />
              <span>
                {bulkBusy === "pdf" ? "Building PDF..." : "Bulk Download PDF"}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={exportTargetRecords.length === 0}
              onClick={() => setBatchModalOpen(true)}
              aria-label="Custom batch export options"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Options</span>
            </Button>
          </div>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868B]" />
          <Input
            placeholder="Search saved codes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-[#EFEFF2] p-1 self-start md:self-auto">
          {FILTER_OPTIONS.map((opt) => {
            const active = typeFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-white text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* States */}
      {error && (
        <Card>
          <CardContent className="p-6 text-sm text-[#D92D20]">
            {error}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((skeleton) => (
            <Card key={skeleton}>
              <CardContent className="p-5 flex items-center gap-4 animate-pulse">
                <div className="h-20 w-20 rounded-xl bg-[#EFEFF2] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 rounded bg-[#EFEFF2]" />
                  <div className="h-3 w-52 rounded bg-[#EFEFF2]" />
                  <div className="h-3 w-28 rounded bg-[#EFEFF2]" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="h-11 w-11 rounded-2xl bg-[#F0F0F3] text-[#6E6E73] flex items-center justify-center mb-3">
              <AnimatedQrIcon className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[#1D1D1F]">
              {records.length === 0 ? "No saved QR codes yet" : "No matching QR codes"}
            </p>
            <p className="mt-1 text-xs text-[#6E6E73] max-w-sm">
              {records.length === 0
                ? "Create a QR code above or load 3 sample codes to test bulk ZIP/PDF downloads and verification."
                : "Try clearing your search or switching the filter."}
            </p>
            {records.length === 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={handleAddSampleCodes}
              >
                <AnimatedPlusIcon className="h-3.5 w-3.5" />
                <span>Load Sample Codes</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence initial={false}>
            {filtered.map((record) => {
              const isConfirming = confirmDeleteId === record.id;
              const isSelected = activeSelectedIds.includes(record.id);
              const recordBg = record.backgroundColor || "#FFFFFF";
              const recordShape = record.shape || "classic";
              const verification = verificationMap[record.id];

              return (
                <motion.div
                  key={record.id}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Card
                    className={`transition-colors ${
                      isSelected
                        ? "border-[#972093] ring-1 ring-[#972093]/20"
                        : "hover:border-[#D2D2D7]"
                    }`}
                  >
                    <CardContent className="p-4 sm:p-5 flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => setInspectRecord(record)}
                        className="shrink-0 rounded-xl border border-[#E5E5EA] p-1.5 hover:border-[#972093] transition-colors cursor-pointer"
                        style={{ backgroundColor: recordBg }}
                        aria-label={`Inspect ${record.label}`}
                      >
                        <QrPreviewSvg
                          payload={record.payload}
                          color={record.foregroundColor}
                          backgroundColor={recordBg}
                          shape={recordShape}
                          logoDataUrl={record.logoDataUrl}
                          fillImageDataUrl={record.fillImageDataUrl}
                          errorCorrection={record.errorCorrection}
                          size={72}
                        />
                      </button>

                      <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#6E6E73] shrink-0">
                                <AnimatedTypeIcon type={record.contentType} />
                              </span>
                              <h3 className="text-sm font-semibold text-[#1D1D1F] truncate">
                                {record.label}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleSelectId(record.id)}
                              aria-label={
                                isSelected
                                  ? `Deselect ${record.label}`
                                  : `Select ${record.label} for batch export`
                              }
                              aria-pressed={isSelected}
                              className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                isSelected
                                  ? "border-[#972093] bg-[#972093] text-white"
                                  : "border-[#D2D2D7] bg-white hover:border-[#86868B]"
                              }`}
                            >
                              {isSelected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                            </button>
                          </div>

                          <p className="mt-1 text-xs font-mono text-[#6E6E73] truncate">
                            {record.payload}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#86868B] tabular-nums">
                            <span>{contentTypeLabel(record.contentType)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{shapeStyleLabel(recordShape)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatQrDate(record.createdAt)}</span>
                            {typeof record.scanCount === "number" && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{record.scanCount} scans</span>
                              </>
                            )}
                          </div>

                          {verification && (
                            <p
                              className={`mt-1.5 inline-flex items-center gap-1 text-xs tabular-nums ${
                                verification.ok
                                  ? "text-[#15803D]"
                                  : "text-[#D97706]"
                              }`}
                            >
                              {verification.ok ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span>
                                {verification.statusLabel} · {verification.details}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={async () => {
                              await downloadQrPng(record.payload, record.label, {
                                color: record.foregroundColor,
                                backgroundColor: recordBg,
                                shape: recordShape,
                                logoDataUrl: record.logoDataUrl,
                                fillImageDataUrl: record.fillImageDataUrl,
                                errorCorrection: record.errorCorrection,
                              });
                              onRecordExport("png", [record.id]);
                            }}
                          >
                            <AnimatedDownloadIcon className="h-3.5 w-3.5" />
                            <span>PNG</span>
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={async () => {
                              await downloadQrSvg(record.payload, record.label, {
                                color: record.foregroundColor,
                                backgroundColor: recordBg,
                                shape: recordShape,
                                logoDataUrl: record.logoDataUrl,
                                fillImageDataUrl: record.fillImageDataUrl,
                                errorCorrection: record.errorCorrection,
                              });
                              onRecordExport("svg", [record.id]);
                            }}
                          >
                            <AnimatedDownloadIcon className="h-3.5 w-3.5" />
                            <span>SVG</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyPayload(record)}
                          >
                            <AnimatedCopyIcon
                              copied={copiedId === record.id}
                              className="h-3.5 w-3.5"
                            />
                            <span>{copiedId === record.id ? "Copied" : "Copy"}</span>
                          </Button>

                          {isConfirming ? (
                            <div className="ml-auto flex items-center gap-1">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(record.id)}
                              >
                                Delete
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="ml-auto text-[#6E6E73] hover:text-[#D92D20]"
                              onClick={() => setConfirmDeleteId(record.id)}
                              aria-label={`Delete ${record.label}`}
                            >
                              <AnimatedTrashIcon className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Full Preview & Verification Modal */}
      <Dialog
        open={Boolean(inspectRecord)}
        onOpenChange={(open) => {
          if (!open) setInspectRecord(null);
        }}
      >
        <DialogContent className="max-w-md">
          {inspectRecord && inspectVerification && (
            <>
              <DialogHeader>
                <DialogTitle>{inspectRecord.label}</DialogTitle>
                <DialogDescription>
                  {contentTypeLabel(inspectRecord.contentType)} ·{" "}
                  {shapeStyleLabel(inspectRecord.shape)} · Created{" "}
                  {formatQrDate(inspectRecord.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4 flex flex-col items-center gap-4">
                <div
                  className="p-4 rounded-2xl border border-[#E5E5EA]"
                  style={{
                    backgroundColor: inspectRecord.backgroundColor || "#FFFFFF",
                  }}
                >
                  <QrPreviewSvg
                    payload={inspectRecord.payload}
                    color={inspectRecord.foregroundColor}
                    backgroundColor={inspectRecord.backgroundColor || "#FFFFFF"}
                    shape={inspectRecord.shape || "classic"}
                    logoDataUrl={inspectRecord.logoDataUrl}
                    fillImageDataUrl={inspectRecord.fillImageDataUrl}
                    errorCorrection={inspectRecord.errorCorrection}
                    size={240}
                  />
                </div>

                <div
                  className={`w-full flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs tabular-nums ${
                    inspectVerification.ok
                      ? "border-[#16A34A]/25 bg-[#16A34A]/5 text-[#15803D]"
                      : "border-[#D97706]/30 bg-[#D97706]/5 text-[#B45309]"
                  }`}
                >
                  {inspectVerification.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {inspectVerification.statusLabel} · {inspectVerification.details}
                  </span>
                </div>

                <p className="w-full rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs font-mono text-[#1D1D1F] break-all">
                  {inspectRecord.payload}
                </p>

                <div className="w-full grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      await downloadQrPng(inspectRecord.payload, inspectRecord.label, {
                        color: inspectRecord.foregroundColor,
                        backgroundColor:
                          inspectRecord.backgroundColor || "#FFFFFF",
                        shape: inspectRecord.shape || "classic",
                        logoDataUrl: inspectRecord.logoDataUrl,
                        fillImageDataUrl: inspectRecord.fillImageDataUrl,
                        errorCorrection: inspectRecord.errorCorrection,
                      });
                      onRecordExport("png", [inspectRecord.id]);
                    }}
                  >
                    <AnimatedDownloadIcon className="h-4 w-4" />
                    <span>Download PNG</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      await downloadQrSvg(inspectRecord.payload, inspectRecord.label, {
                        color: inspectRecord.foregroundColor,
                        backgroundColor:
                          inspectRecord.backgroundColor || "#FFFFFF",
                        shape: inspectRecord.shape || "classic",
                        logoDataUrl: inspectRecord.logoDataUrl,
                        fillImageDataUrl: inspectRecord.fillImageDataUrl,
                        errorCorrection: inspectRecord.errorCorrection,
                      });
                      onRecordExport("svg", [inspectRecord.id]);
                    }}
                  >
                    <AnimatedDownloadIcon className="h-4 w-4" />
                    <span>Download SVG</span>
                  </Button>
                </div>

                {inspectVerification.safeHref && (
                  <a
                    href={inspectVerification.safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#D2D2D7] bg-white px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#972093]" />
                    <span>Test Destination Link</span>
                  </a>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <BatchExportDialog
        open={batchModalOpen}
        onOpenChange={setBatchModalOpen}
        records={exportTargetRecords}
        onExportComplete={onRecordExport}
      />
    </section>
  );
}
