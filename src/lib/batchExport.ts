import JSZip from "jszip";
import { jsPDF } from "jspdf";
import {
  buildStyledQrSvgString,
  contentTypeLabel,
  formatQrDate,
  renderStyledQrToCanvas,
  sanitizeFilename,
  shapeStyleLabel,
  type QrRenderOptions,
} from "./qrUtils";
import type { QRCodeRecord } from "./storage/types";

export type ZipExportFormat = "png" | "svg" | "both";

function uniqueSlug(base: string, seen: Map<string, number>): string {
  const clean = sanitizeFilename(base);
  const count = seen.get(clean) ?? 0;
  seen.set(clean, count + 1);
  return count === 0 ? clean : `${clean}-${count + 1}`;
}

function getRecordRenderOptions(record: QRCodeRecord): QrRenderOptions {
  return {
    color: record.foregroundColor,
    backgroundColor: record.backgroundColor || "#FFFFFF",
    shape: record.shape || "classic",
    logoDataUrl: record.logoDataUrl,
    fillImageDataUrl: record.fillImageDataUrl,
    errorCorrection: record.logoDataUrl ? "H" : record.errorCorrection || "M",
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportCodesAsZip(
  records: QRCodeRecord[],
  options: { format: ZipExportFormat }
): Promise<void> {
  if (records.length === 0) return;

  const zip = new JSZip();
  const seenSlugs = new Map<string, number>();
  const manifest: {
    filename: string;
    label: string;
    contentType: string;
    shape: string;
    payload: string;
    createdAt: string;
    expiresAt: null;
  }[] = [];

  for (const record of records) {
    const slug = uniqueSlug(record.label, seenSlugs);
    const renderOpts = getRecordRenderOptions(record);

    if (options.format === "png" || options.format === "both") {
      const canvas = document.createElement("canvas");
      await renderStyledQrToCanvas(canvas, record.payload, renderOpts, 1024);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (blob) {
        const folderPrefix = options.format === "both" ? "png/" : "";
        zip.file(`${folderPrefix}${slug}.png`, blob);
      }
    }

    if (options.format === "svg" || options.format === "both") {
      const svg = buildStyledQrSvgString(record.payload, renderOpts, 512);
      const folderPrefix = options.format === "both" ? "svg/" : "";
      zip.file(`${folderPrefix}${slug}.svg`, svg);
    }

    manifest.push({
      filename: slug,
      label: record.label,
      contentType: record.contentType,
      shape: record.shape || "classic",
      payload: record.payload,
      createdAt: record.createdAt,
      expiresAt: null,
    });
  }

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  const zipBlob = await zip.generateAsync({ type: "blob" });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(zipBlob, `onlycodes-batch-${dateStamp}.zip`);
}

export async function exportCodesAsPdf(
  records: QRCodeRecord[],
  options: { perPage: 4 | 6; includePayload: boolean }
): Promise<void> {
  if (records.length === 0) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 16;
  const headerTop = 14;
  const gridTop = 26;
  const bottomMargin = 14;

  const cols = 2;
  const rows = options.perPage === 4 ? 2 : 3;
  const gapX = 10;
  const gapY = 10;

  const cellWidth = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols;
  const cellHeight =
    (pageHeight - gridTop - bottomMargin - gapY * (rows - 1)) / rows;

  const totalPages = Math.ceil(records.length / options.perPage);

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    if (pageIdx > 0) doc.addPage();

    // Clean Apple-like page header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(29, 29, 31);
    doc.text("OnlyCodes", marginX, headerTop);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 115);
    const metaText = `Page ${pageIdx + 1} of ${totalPages}  ·  ${records.length} permanent ${
      records.length === 1 ? "code" : "codes"
    }`;
    doc.text(metaText, pageWidth - marginX, headerTop, { align: "right" });

    doc.setDrawColor(229, 229, 234);
    doc.setLineWidth(0.3);
    doc.line(marginX, headerTop + 4, pageWidth - marginX, headerTop + 4);

    const slice = records.slice(
      pageIdx * options.perPage,
      (pageIdx + 1) * options.perPage
    );

    for (let i = 0; i < slice.length; i++) {
      const record = slice[i];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const x = marginX + col * (cellWidth + gapX);
      const y = gridTop + row * (cellHeight + gapY);

      // Card outline
      doc.setDrawColor(229, 229, 234);
      doc.setFillColor(255, 255, 255);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, y, cellWidth, cellHeight, 4, 4, "FD");

      // Render high-res QR PNG
      const canvas = document.createElement("canvas");
      await renderStyledQrToCanvas(
        canvas,
        record.payload,
        getRecordRenderOptions(record),
        768
      );
      const imgData = canvas.toDataURL("image/png");

      const qrSize = Math.min(cellWidth - 20, cellHeight - (options.includePayload ? 30 : 22));
      const qrX = x + (cellWidth - qrSize) / 2;
      const qrY = y + 6;

      doc.addImage(imgData, "PNG", qrX, qrY, qrSize, qrSize);

      // Label
      const textCenterX = x + cellWidth / 2;
      const labelY = qrY + qrSize + 6.5;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(29, 29, 31);
      const clippedLabel =
        record.label.length > 28
          ? `${record.label.slice(0, 27)}…`
          : record.label;
      doc.text(clippedLabel, textCenterX, labelY, { align: "center" });

      // Sub-metadata
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(110, 110, 115);
      const subMeta = `${contentTypeLabel(record.contentType)} · ${shapeStyleLabel(
        record.shape
      )} · ${formatQrDate(record.createdAt)}`;
      doc.text(subMeta, textCenterX, labelY + 4.5, { align: "center" });

      if (options.includePayload) {
        doc.setFont("courier", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(134, 134, 139);
        const flatPayload = record.payload.replace(/\s+/g, " ");
        const clippedPayload =
          flatPayload.length > 36
            ? `${flatPayload.slice(0, 35)}…`
            : flatPayload;
        doc.text(clippedPayload, textCenterX, labelY + 9, { align: "center" });
      }
    }
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`onlycodes-sheet-${dateStamp}.pdf`);
}
