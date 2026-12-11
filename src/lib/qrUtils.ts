import QRCode from "qrcode";
import type {
  QRContentType,
  QRErrorCorrection,
  QRShapeStyle,
} from "./storage/types";

export interface WifiInput {
  ssid: string;
  password: string;
  security: "WPA" | "WEP" | "nopass";
}

export interface VCardInput {
  fullName: string;
  phone: string;
  email: string;
  organization: string;
}

export interface QrRenderOptions {
  color: string;
  backgroundColor?: string;
  shape?: QRShapeStyle;
  logoDataUrl?: string | null;
  fillImageDataUrl?: string | null;
  errorCorrection?: QRErrorCorrection;
}

function escapeWifiField(val: string): string {
  return val.replace(/([\\;,:"])/g, "\\$1");
}

export function buildQRPayload(
  type: QRContentType,
  fields: {
    url: string;
    text: string;
    wifi: WifiInput;
    vcard: VCardInput;
  }
): string {
  switch (type) {
    case "url": {
      const trimmed = fields.url.trim();
      if (!trimmed) return "";
      if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
        return trimmed;
      }
      return `https://${trimmed}`;
    }
    case "text":
      return fields.text.trim();
    case "wifi": {
      const ssid = fields.wifi.ssid.trim();
      if (!ssid) return "";
      const sec = fields.wifi.security;
      const pass = sec === "nopass" ? "" : escapeWifiField(fields.wifi.password);
      return `WIFI:T:${sec};S:${escapeWifiField(ssid)};P:${pass};;`;
    }
    case "vcard": {
      const name = fields.vcard.fullName.trim();
      const phone = fields.vcard.phone.trim();
      const email = fields.vcard.email.trim();
      const org = fields.vcard.organization.trim();
      if (!name && !phone && !email) return "";
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        name ? `FN:${name}` : "",
        org ? `ORG:${org}` : "",
        phone ? `TEL:${phone}` : "",
        email ? `EMAIL:${email}` : "",
        "END:VCARD",
      ].filter(Boolean);
      return lines.join("\n");
    }
  }
}

export function resolveErrorCorrection(options: QrRenderOptions): QRErrorCorrection {
  if (options.logoDataUrl) return "H";
  return options.errorCorrection || "M";
}

export function isFinderModule(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

export function isLogoExclusionZone(
  row: number,
  col: number,
  count: number,
  hasLogo: boolean
): boolean {
  if (!hasLogo) return false;
  const center = count / 2;
  const halfZone = Math.max(2.6, count * 0.14);
  return (
    Math.abs(row + 0.5 - center) < halfZone &&
    Math.abs(col + 0.5 - center) < halfZone
  );
}

export interface QrMatrixData {
  count: number;
  data: Uint8Array | number[];
}

export function createQrMatrix(
  payload: string,
  options: QrRenderOptions
): QrMatrixData | null {
  if (!payload.trim()) return null;
  try {
    const qr = QRCode.create(payload, {
      errorCorrectionLevel: resolveErrorCorrection(options),
    });
    return {
      count: qr.modules.size,
      data: qr.modules.data,
    };
  } catch {
    return null;
  }
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildModuleSvgElements(
  matrix: QrMatrixData,
  options: QrRenderOptions,
  fillColorOverride?: string
): string {
  const { count, data } = matrix;
  const shape = options.shape || "classic";
  const color = fillColorOverride || options.color || "#1D1D1F";
  const hasLogo = Boolean(options.logoDataUrl);
  const elements: string[] = [];

  if (shape === "classic") {
    const pathParts: string[] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!data[r * count + c]) continue;
        if (isLogoExclusionZone(r, c, count, hasLogo)) continue;
        pathParts.push(`M${c},${r}h1v1h-1z`);
      }
    }
    elements.push(`<path d="${pathParts.join("")}" fill="${escapeXmlAttr(color)}" />`);
    return elements.join("");
  }

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!data[r * count + c]) continue;
      if (isLogoExclusionZone(r, c, count, hasLogo)) continue;

      if (shape === "pixel") {
        elements.push(
          `<rect x="${c + 0.11}" y="${r + 0.11}" width="0.78" height="0.78" fill="${escapeXmlAttr(
            color
          )}" />`
        );
      } else if (shape === "dotted") {
        const radius = isFinderModule(r, c, count) ? 0.45 : 0.41;
        elements.push(
          `<circle cx="${c + 0.5}" cy="${r + 0.5}" r="${radius}" fill="${escapeXmlAttr(
            color
          )}" />`
        );
      } else if (shape === "rounded") {
        elements.push(
          `<rect x="${c + 0.05}" y="${r + 0.05}" width="0.9" height="0.9" rx="0.28" fill="${escapeXmlAttr(
            color
          )}" />`
        );
      }
    }
  }

  return elements.join("");
}

export function buildStyledQrSvgString(
  payload: string,
  options: QrRenderOptions,
  pixelSize = 512
): string {
  const matrix = createQrMatrix(payload, options);
  if (!matrix) return "";

  const quietZone = 2;
  const viewBoxSize = matrix.count + quietZone * 2;
  const bg = options.backgroundColor || "#FFFFFF";

  let foregroundSvg = "";
  if (options.fillImageDataUrl) {
    const maskId = "qr-image-mask";
    const maskModules = buildModuleSvgElements(matrix, options, "#FFFFFF");
    foregroundSvg = `<defs><mask id="${maskId}"><rect width="${matrix.count}" height="${matrix.count}" fill="#000000" />${maskModules}</mask></defs><image href="${escapeXmlAttr(
      options.fillImageDataUrl
    )}" x="0" y="0" width="${matrix.count}" height="${matrix.count}" preserveAspectRatio="xMidYMid slice" mask="url(#${maskId})" />`;
  } else {
    foregroundSvg = buildModuleSvgElements(matrix, options);
  }

  let logoSvg = "";
  if (options.logoDataUrl) {
    const badgeSize = matrix.count * 0.26;
    const badgePos = (matrix.count - badgeSize) / 2;
    const pad = badgeSize * 0.14;
    const imgSize = badgeSize - pad * 2;
    const imgPos = badgePos + pad;
    const rx = badgeSize * 0.22;

    logoSvg = `<rect x="${badgePos}" y="${badgePos}" width="${badgeSize}" height="${badgeSize}" rx="${rx}" fill="${escapeXmlAttr(
      bg
    )}" /><image href="${escapeXmlAttr(
      options.logoDataUrl
    )}" x="${imgPos}" y="${imgPos}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid meet" />`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" shape-rendering="${
    options.shape === "classic" || options.shape === "pixel"
      ? "crispEdges"
      : "geometricPrecision"
  }"><rect width="${viewBoxSize}" height="${viewBoxSize}" fill="${escapeXmlAttr(
    bg
  )}" /><g transform="translate(${quietZone}, ${quietZone})">${foregroundSvg}${logoSvg}</g></svg>`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load logo image."));
    img.src = src;
  });
}

export async function renderStyledQrToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  options: QrRenderOptions,
  pixelSize = 1024
): Promise<void> {
  const matrix = createQrMatrix(payload, options);
  if (!matrix) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = pixelSize;
  canvas.height = pixelSize;

  const quietZone = 2;
  const totalModules = matrix.count + quietZone * 2;
  const cell = pixelSize / totalModules;
  const bg = options.backgroundColor || "#FFFFFF";
  const fg = options.color || "#1D1D1F";
  const shape = options.shape || "classic";
  const hasLogo = Boolean(options.logoDataUrl);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pixelSize, pixelSize);

  const drawModules = (targetCtx: CanvasRenderingContext2D, fill: string) => {
    targetCtx.fillStyle = fill;
    for (let r = 0; r < matrix.count; r++) {
      for (let c = 0; c < matrix.count; c++) {
        if (!matrix.data[r * matrix.count + c]) continue;
        if (isLogoExclusionZone(r, c, matrix.count, hasLogo)) continue;

        const x = (c + quietZone) * cell;
        const y = (r + quietZone) * cell;

        if (shape === "classic") {
          targetCtx.fillRect(
            Math.floor(x),
            Math.floor(y),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        } else if (shape === "pixel") {
          const inset = cell * 0.11;
          const size = cell * 0.78;
          targetCtx.fillRect(x + inset, y + inset, size, size);
        } else if (shape === "dotted") {
          const radius =
            cell * (isFinderModule(r, c, matrix.count) ? 0.45 : 0.41);
          targetCtx.beginPath();
          targetCtx.arc(x + cell / 2, y + cell / 2, radius, 0, Math.PI * 2);
          targetCtx.fill();
        } else if (shape === "rounded") {
          const inset = cell * 0.05;
          const size = cell * 0.9;
          drawRoundedRectPath(
            targetCtx,
            x + inset,
            y + inset,
            size,
            size,
            cell * 0.28
          );
          targetCtx.fill();
        }
      }
    }
  };

  if (options.fillImageDataUrl) {
    try {
      const fillImg = await loadImage(options.fillImageDataUrl);
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = pixelSize;
      maskCanvas.height = pixelSize;
      const maskCtx = maskCanvas.getContext("2d");

      if (maskCtx) {
        drawModules(maskCtx, "#000000");
        maskCtx.globalCompositeOperation = "source-in";

        const areaOffset = quietZone * cell;
        const areaSize = matrix.count * cell;
        const scale = Math.max(areaSize / fillImg.width, areaSize / fillImg.height);
        const drawW = fillImg.width * scale;
        const drawH = fillImg.height * scale;
        const drawX = areaOffset + (areaSize - drawW) / 2;
        const drawY = areaOffset + (areaSize - drawH) / 2;

        maskCtx.drawImage(fillImg, drawX, drawY, drawW, drawH);
        ctx.drawImage(maskCanvas, 0, 0);
      } else {
        drawModules(ctx, fg);
      }
    } catch {
      drawModules(ctx, fg);
    }
  } else {
    drawModules(ctx, fg);
  }

  if (options.logoDataUrl) {
    try {
      const img = await loadImage(options.logoDataUrl);
      const badgeCells = matrix.count * 0.26;
      const badgePx = badgeCells * cell;
      const badgeX = (pixelSize - badgePx) / 2;
      const badgeY = (pixelSize - badgePx) / 2;
      const badgeRadius = badgePx * 0.22;

      ctx.fillStyle = bg;
      drawRoundedRectPath(ctx, badgeX, badgeY, badgePx, badgePx, badgeRadius);
      ctx.fill();

      const pad = badgePx * 0.14;
      const maxDim = badgePx - pad * 2;
      const scale = Math.min(maxDim / img.width, maxDim / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (pixelSize - drawW) / 2;
      const drawY = (pixelSize - drawH) / 2;

      ctx.save();
      drawRoundedRectPath(
        ctx,
        badgeX + pad,
        badgeY + pad,
        maxDim,
        maxDim,
        badgeRadius * 0.7
      );
      ctx.clip();
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch {
      // Ignore invalid logo image on export gracefully
    }
  }
}

export async function downloadQrPng(
  payload: string,
  filename: string,
  options: QrRenderOptions
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderStyledQrToCanvas(canvas, payload, options, 1024);
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${sanitizeFilename(filename)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadQrSvg(
  payload: string,
  filename: string,
  options: QrRenderOptions
): Promise<void> {
  const svg = buildStyledQrSvgString(payload, options, 512);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sanitizeFilename(filename)}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyQrPngToClipboard(
  payload: string,
  options: QrRenderOptions
): Promise<boolean> {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    return false;
  }
  const canvas = document.createElement("canvas");
  await renderStyledQrToCanvas(canvas, payload, options, 768);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) return false;
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  return true;
}

export async function optimizeLogoFile(
  file: File,
  maxSize = 240
): Promise<string> {
  if (file.type === "image/svg+xml") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read SVG file."));
      reader.readAsDataURL(file);
    });
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(rawDataUrl);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return rawDataUrl;

  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/png");
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "onlycodes-qr";
}

export function formatQrDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Saved";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function contentTypeLabel(type: QRContentType): string {
  switch (type) {
    case "url":
      return "URL";
    case "text":
      return "Text";
    case "wifi":
      return "Wi-Fi";
    case "vcard":
      return "Contact";
  }
}

export function shapeStyleLabel(shape?: QRShapeStyle): string {
  switch (shape) {
    case "pixel":
      return "Pixel";
    case "dotted":
      return "Dotted";
    case "rounded":
      return "Rounded";
    default:
      return "Classic";
  }
}

function parseHexColor(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const normalize = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * normalize(r) + 0.7152 * normalize(g) + 0.0722 * normalize(b);
}

export function getSafeExternalUrl(payload: string): string | null {
  try {
    const parsed = new URL(payload.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface QrVerificationResult {
  ok: boolean;
  matrixSize: number | null;
  contrastRatio: number | null;
  statusLabel: string;
  details: string;
  safeHref: string | null;
}

export function verifySavedQrCode(
  record: {
    contentType: QRContentType;
    payload: string;
    foregroundColor: string;
    backgroundColor?: string;
    shape?: QRShapeStyle;
    logoDataUrl?: string | null;
    fillImageDataUrl?: string | null;
    errorCorrection: QRErrorCorrection;
  }
): QrVerificationResult {
  const safeHref =
    record.contentType === "url" ? getSafeExternalUrl(record.payload) : null;

  const matrix = createQrMatrix(record.payload, {
    color: record.foregroundColor,
    backgroundColor: record.backgroundColor || "#FFFFFF",
    shape: record.shape || "classic",
    logoDataUrl: record.logoDataUrl,
    fillImageDataUrl: record.fillImageDataUrl,
    errorCorrection: record.errorCorrection,
  });

  if (!matrix) {
    return {
      ok: false,
      matrixSize: null,
      contrastRatio: null,
      statusLabel: "Invalid matrix",
      details: "Payload could not be encoded into a valid QR matrix.",
      safeHref,
    };
  }

  let contrastRatio: number | null = null;
  if (!record.fillImageDataUrl) {
    const fgRgb = parseHexColor(record.foregroundColor);
    const bgRgb = parseHexColor(record.backgroundColor || "#FFFFFF");
    if (fgRgb && bgRgb) {
      const l1 = relativeLuminance(fgRgb);
      const l2 = relativeLuminance(bgRgb);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      contrastRatio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(1));
    }
  }

  if (contrastRatio !== null && contrastRatio < 3.0) {
    return {
      ok: false,
      matrixSize: matrix.count,
      contrastRatio,
      statusLabel: "Low contrast",
      details: `${matrix.count}×${matrix.count} grid · ${contrastRatio}:1 contrast (recommended ≥ 3.0:1).`,
      safeHref,
    };
  }

  if (record.contentType === "url" && !safeHref) {
    return {
      ok: false,
      matrixSize: matrix.count,
      contrastRatio,
      statusLabel: "Check URL",
      details: `${matrix.count}×${matrix.count} grid · URL lacks http:// or https:// scheme.`,
      safeHref: null,
    };
  }

  const contrastText =
    contrastRatio !== null
      ? `${contrastRatio}:1 contrast`
      : "Image-filled modules";

  return {
    ok: true,
    matrixSize: matrix.count,
    contrastRatio,
    statusLabel: "Verified",
    details: `${matrix.count}×${matrix.count} grid · ${contrastText} · Permanent`,
    safeHref,
  };
}

