import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  AnimatedArchiveIcon,
  AnimatedPdfIcon,
} from "@/src/components/AnimatedIcons";
import {
  exportCodesAsPdf,
  exportCodesAsZip,
  type ZipExportFormat,
} from "@/src/lib/batchExport";
import type { ExportFormat } from "@/src/lib/analytics";
import type { QRCodeRecord } from "@/src/lib/storage/types";

interface BatchExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  records: QRCodeRecord[];
  onExportComplete: (format: ExportFormat, codeIds: string[]) => void;
}

export function BatchExportDialog({
  open,
  onOpenChange,
  records,
  onExportComplete,
}: BatchExportDialogProps) {
  const [tab, setTab] = useState<"zip" | "pdf">("zip");
  const [zipFormat, setZipFormat] = useState<ZipExportFormat>("both");
  const [pdfPerPage, setPdfPerPage] = useState<4 | 6>(6);
  const [includePayload, setIncludePayload] = useState(true);
  const [exporting, setExporting] = useState(false);

  const handleRunExport = async () => {
    if (records.length === 0) return;
    setExporting(true);
    try {
      const ids = records.map((r) => r.id);
      if (tab === "zip") {
        await exportCodesAsZip(records, { format: zipFormat });
        onExportComplete("zip", ids);
        toast.success(
          `Downloaded ZIP with ${records.length} QR ${
            records.length === 1 ? "code" : "codes"
          }.`
        );
      } else {
        await exportCodesAsPdf(records, {
          perPage: pdfPerPage,
          includePayload,
        });
        onExportComplete("pdf", ids);
        toast.success(
          `Downloaded PDF sheet with ${records.length} QR ${
            records.length === 1 ? "code" : "codes"
          }.`
        );
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Batch export failed."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Batch Export</DialogTitle>
          <DialogDescription className="tabular-nums">
            Export {records.length} {records.length === 1 ? "QR code" : "QR codes"} with your chosen shapes, colors, and logos.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "zip" | "pdf")}
          className="mt-2"
        >
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="zip">
              <AnimatedArchiveIcon className="h-3.5 w-3.5" />
              <span>ZIP Archive</span>
            </TabsTrigger>
            <TabsTrigger value="pdf">
              <AnimatedPdfIcon className="h-3.5 w-3.5" />
              <span>Combined PDF</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="zip" className="space-y-4">
            <div className="space-y-2">
              <Label>Included Files</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: "png", label: "PNG Only" },
                    { value: "svg", label: "SVG Only" },
                    { value: "both", label: "PNG + SVG" },
                  ] as { value: ZipExportFormat; label: string }[]
                ).map((opt) => {
                  const active = zipFormat === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setZipFormat(opt.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "border-[#972093] bg-[#972093]/[0.06] text-[#972093]"
                          : "border-[#E5E5EA] bg-white text-[#1D1D1F] hover:border-[#D2D2D7]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#6E6E73]">
                Includes a <code className="font-mono text-[#1D1D1F]">manifest.json</code> index alongside your QR image files.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="pdf" className="space-y-4">
            <div className="space-y-2">
              <Label>Print Sheet Layout (A4)</Label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 4, label: "4 per page (2 × 2)" },
                    { value: 6, label: "6 per page (2 × 3)" },
                  ] as { value: 4 | 6; label: string }[]
                ).map((opt) => {
                  const active = pdfPerPage === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPdfPerPage(opt.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "border-[#972093] bg-[#972093]/[0.06] text-[#972093]"
                          : "border-[#E5E5EA] bg-white text-[#1D1D1F] hover:border-[#D2D2D7]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] px-4 py-3">
              <div>
                <p className="text-xs font-medium text-[#1D1D1F]">
                  Show encoded link/text below code
                </p>
                <p className="text-[11px] text-[#6E6E73]">
                  Prints the payload URL or note beneath each label.
                </p>
              </div>
              <Switch
                checked={includePayload}
                onCheckedChange={setIncludePayload}
                aria-label="Include payload captions in PDF"
              />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={exporting || records.length === 0}
            onClick={handleRunExport}
          >
            {tab === "zip" ? (
              <AnimatedArchiveIcon className="h-4 w-4" />
            ) : (
              <AnimatedPdfIcon className="h-4 w-4" />
            )}
            <span>
              {exporting
                ? "Preparing..."
                : tab === "zip"
                ? "Download ZIP"
                : "Download PDF"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
