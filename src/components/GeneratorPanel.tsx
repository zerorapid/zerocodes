import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { Card, CardContent } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/src/components/ui/tabs";
import {
  AnimatedCloseIcon,
  AnimatedCopyIcon,
  AnimatedDownloadIcon,
  AnimatedImageIcon,
  AnimatedPaletteIcon,
  AnimatedPlusIcon,
  AnimatedShapeGlyph,
  AnimatedTypeIcon,
} from "@/src/components/AnimatedIcons";
import { QrPreviewSvg } from "@/src/components/QrPreviewSvg";
import {
  buildQRPayload,
  copyQrPngToClipboard,
  downloadQrPng,
  downloadQrSvg,
  optimizeLogoFile,
  type VCardInput,
  type WifiInput,
} from "@/src/lib/qrUtils";
import type {
  CreateQRRecordInput,
  QRContentType,
  QRShapeStyle,
} from "@/src/lib/storage/types";

const SHAPE_OPTIONS: { value: QRShapeStyle; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "pixel", label: "Pixel" },
  { value: "dotted", label: "Dotted" },
  { value: "rounded", label: "Rounded" },
];

const FG_COLOR_PRESETS = [
  { name: "Graphite", hex: "#1D1D1F" },
  { name: "Zero Plum", hex: "#972093" },
  { name: "Indigo", hex: "#4F46E5" },
  { name: "Emerald", hex: "#15803D" },
  { name: "Crimson", hex: "#E11D48" },
  { name: "Amber", hex: "#D97706" },
];

const BG_COLOR_PRESETS = [
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Soft Snow", hex: "#F5F5F7" },
  { name: "Warm Cream", hex: "#FAF7F2" },
  { name: "Sky Tint", hex: "#F0F7FF" },
  { name: "Mint Tint", hex: "#F2FBF6" },
];

interface GeneratorPanelProps {
  onSaveCode: (input: CreateQRRecordInput) => Promise<void>;
  saving: boolean;
  onRecordExport?: (format: "png" | "svg" | "copy") => void;
}

export function GeneratorPanel({
  onSaveCode,
  saving,
  onRecordExport,
}: GeneratorPanelProps) {
  const reduced = useReducedMotion();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const fillImageInputRef = useRef<HTMLInputElement>(null);

  const [contentType, setContentType] = useState<QRContentType>("url");
  const [label, setLabel] = useState("");
  const [urlValue, setUrlValue] = useState("https://apple.com");
  const [textValue, setTextValue] = useState("");
  const [wifiValue, setWifiValue] = useState<WifiInput>({
    ssid: "",
    password: "",
    security: "WPA",
  });
  const [vcardValue, setVcardValue] = useState<VCardInput>({
    fullName: "",
    phone: "",
    email: "",
    organization: "",
  });

  const [shape, setShape] = useState<QRShapeStyle>("dotted");
  const [fgColor, setFgColor] = useState("#1D1D1F");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string>("");
  const [fillImageDataUrl, setFillImageDataUrl] = useState<string | null>(null);
  const [fillImageName, setFillImageName] = useState<string>("");
  const [copiedImage, setCopiedImage] = useState(false);

  const payload = buildQRPayload(contentType, {
    url: urlValue,
    text: textValue,
    wifi: wifiValue,
    vcard: vcardValue,
  });

  const derivedTitle =
    label.trim() ||
    (contentType === "url"
      ? urlValue.trim().replace(/^https?:\/\//, "").split("/")[0] || "Website Link"
      : contentType === "wifi"
      ? wifiValue.ssid.trim() || "Wi-Fi Network"
      : contentType === "vcard"
      ? vcardValue.fullName.trim() || "Contact Card"
      : textValue.trim().slice(0, 32) || "Plain Text");

  const effectiveErrorCorrection = logoDataUrl ? "H" : "M";

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a PNG, JPG, SVG, or WebP image.");
      e.target.value = "";
      return;
    }
    try {
      const optimized = await optimizeLogoFile(file, 240);
      setLogoDataUrl(optimized);
      setLogoName(file.name);
      toast.success("Center logo added.");
    } catch {
      toast.error("Could not load that logo.");
    } finally {
      e.target.value = "";
    }
  };

  const handleFillImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a PNG, JPG, SVG, or WebP image.");
      e.target.value = "";
      return;
    }
    try {
      const optimized = await optimizeLogoFile(file, 640);
      setFillImageDataUrl(optimized);
      setFillImageName(file.name);
      toast.success("QR code pattern filled with image.");
    } catch {
      toast.error("Could not load that image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    if (!payload) {
      toast.error("Enter content to generate a QR code first.");
      return;
    }
    try {
      await onSaveCode({
        label: derivedTitle,
        contentType,
        payload,
        foregroundColor: fgColor,
        backgroundColor: bgColor,
        shape,
        logoDataUrl,
        fillImageDataUrl,
        errorCorrection: effectiveErrorCorrection,
      });
      toast.success("Saved permanently to your library.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save QR code."
      );
    }
  };

  const renderOptions = {
    color: fgColor,
    backgroundColor: bgColor,
    shape,
    logoDataUrl,
    fillImageDataUrl,
    errorCorrection: effectiveErrorCorrection as "H" | "M",
  };

  const handleDownloadPng = async () => {
    if (!payload) return;
    await downloadQrPng(payload, derivedTitle, renderOptions);
    onRecordExport?.("png");
    toast.success("Downloaded PNG (1024 × 1024).");
  };

  const handleDownloadSvg = async () => {
    if (!payload) return;
    await downloadQrSvg(payload, derivedTitle, renderOptions);
    onRecordExport?.("svg");
    toast.success("Downloaded vector SVG.");
  };

  const handleCopyImage = async () => {
    if (!payload) return;
    try {
      const ok = await copyQrPngToClipboard(payload, renderOptions);
      if (ok) {
        setCopiedImage(true);
        onRecordExport?.("copy");
        toast.success("QR image copied to clipboard.");
        setTimeout(() => setCopiedImage(false), 1800);
      } else {
        await navigator.clipboard.writeText(payload);
        setCopiedImage(true);
        onRecordExport?.("copy");
        toast.success("QR payload copied to clipboard.");
        setTimeout(() => setCopiedImage(false), 1800);
      }
    } catch {
      toast.error("Clipboard permission unavailable.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Simple Apple Input & Style Studio */}
      <Card className="lg:col-span-7">
        <CardContent className="p-6 sm:p-8 flex flex-col justify-between h-full gap-6">
          <div className="space-y-5">
            <Tabs
              value={contentType}
              onValueChange={(v) => setContentType(v as QRContentType)}
            >
              <TabsList id="tour-content-tabs" className="grid grid-cols-4 w-full">
                <TabsTrigger value="url">
                  <AnimatedTypeIcon type="url" />
                  <span>URL</span>
                </TabsTrigger>
                <TabsTrigger value="text">
                  <AnimatedTypeIcon type="text" />
                  <span>Text</span>
                </TabsTrigger>
                <TabsTrigger value="wifi">
                  <AnimatedTypeIcon type="wifi" />
                  <span>Wi-Fi</span>
                </TabsTrigger>
                <TabsTrigger value="vcard">
                  <AnimatedTypeIcon type="vcard" />
                  <span>Contact</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="url" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="qr-url">Link</Label>
                  <Input
                    id="qr-url"
                    type="url"
                    placeholder="https://example.com"
                    value={urlValue}
                    onChange={(e) => setUrlValue(e.target.value)}
                  />
                </div>
              </TabsContent>

              <TabsContent value="text" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="qr-text">Text</Label>
                  <Textarea
                    id="qr-text"
                    placeholder="Enter any message, note, or code..."
                    value={textValue}
                    onChange={(e) => setTextValue(e.target.value)}
                  />
                </div>
              </TabsContent>

              <TabsContent value="wifi" className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="wifi-ssid">Network Name</Label>
                    <Input
                      id="wifi-ssid"
                      placeholder="Studio Guest"
                      value={wifiValue.ssid}
                      onChange={(e) =>
                        setWifiValue((prev) => ({ ...prev, ssid: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wifi-security">Security</Label>
                    <Select
                      value={wifiValue.security}
                      onValueChange={(v) =>
                        setWifiValue((prev) => ({
                          ...prev,
                          security: v as WifiInput["security"],
                        }))
                      }
                    >
                      <SelectTrigger id="wifi-security">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="WPA">WPA / WPA2 / WPA3</SelectItem>
                        <SelectItem value="WEP">WEP</SelectItem>
                        <SelectItem value="nopass">Open</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {wifiValue.security !== "nopass" && (
                  <div className="space-y-2">
                    <Label htmlFor="wifi-password">Password</Label>
                    <Input
                      id="wifi-password"
                      type="text"
                      placeholder="Enter Wi-Fi password"
                      value={wifiValue.password}
                      onChange={(e) =>
                        setWifiValue((prev) => ({
                          ...prev,
                          password: e.target.value,
                        }))
                      }
                    />
                  </div>
                )}
              </TabsContent>

              <TabsContent value="vcard" className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="vc-name">Full Name</Label>
                    <Input
                      id="vc-name"
                      placeholder="Alex Rivera"
                      value={vcardValue.fullName}
                      onChange={(e) =>
                        setVcardValue((prev) => ({
                          ...prev,
                          fullName: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vc-org">Company</Label>
                    <Input
                      id="vc-org"
                      placeholder="Design Studio"
                      value={vcardValue.organization}
                      onChange={(e) =>
                        setVcardValue((prev) => ({
                          ...prev,
                          organization: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vc-phone">Phone</Label>
                    <Input
                      id="vc-phone"
                      type="tel"
                      placeholder="+1 415 555 0140"
                      value={vcardValue.phone}
                      onChange={(e) =>
                        setVcardValue((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vc-email">Email</Label>
                    <Input
                      id="vc-email"
                      type="email"
                      placeholder="alex@studio.com"
                      value={vcardValue.email}
                      onChange={(e) =>
                        setVcardValue((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="space-y-2">
              <Label htmlFor="qr-label">Name (optional)</Label>
              <Input
                id="qr-label"
                placeholder="e.g. Reception Wi-Fi, Product Link"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
          </div>

          {/* Clean Visual Style Controls: Shape, Colors, Image Fill & Center Logo */}
          <div id="qr-customize" className="pt-5 border-t border-[#E5E5EA] space-y-5">
            {/* Shape Selector */}
            <div id="tour-shapes" className="space-y-2.5">
              <Label>QR Shape</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SHAPE_OPTIONS.map((opt) => {
                  const active = shape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setShape(opt.value)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#972093] ${
                        active
                          ? "border-[#972093] bg-[#972093]/[0.06] text-[#972093] shadow-[0_1px_2px_rgba(151,32,147,0.1)]"
                          : "border-[#E5E5EA] bg-white text-[#1D1D1F] hover:border-[#D2D2D7] hover:bg-[#FAFAFC]"
                      }`}
                    >
                      <AnimatedShapeGlyph shape={opt.value} active={active} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colors & Media Wrap for Tour */}
            <div id="tour-colors-media" className="space-y-5">
            {/* Colors Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="inline-flex items-center gap-1.5">
                  <AnimatedPaletteIcon className="h-3.5 w-3.5 text-[#6E6E73]" />
                  <span>
                    QR Color{fillImageDataUrl ? " (using image)" : ""}
                  </span>
                </Label>
                <div className="flex items-center gap-2 flex-wrap">
                  {FG_COLOR_PRESETS.map((preset) => {
                    const active =
                      !fillImageDataUrl &&
                      fgColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          setFgColor(preset.hex);
                          if (fillImageDataUrl) {
                            setFillImageDataUrl(null);
                            setFillImageName("");
                          }
                        }}
                        title={preset.name}
                        aria-label={`Set QR color ${preset.name}`}
                        className={`h-7 w-7 rounded-full border transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#972093] focus-visible:ring-offset-2 ${
                          active
                            ? "scale-110 border-[#972093] ring-2 ring-[#972093]/25"
                            : "border-black/10 hover:scale-105"
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    );
                  })}
                  <label
                    title="Custom QR color"
                    className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#D2D2D7] bg-white text-xs font-medium text-[#6E6E73] hover:border-[#86868B] overflow-hidden"
                  >
                    <span className="sr-only">Custom QR color</span>
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => {
                        setFgColor(e.target.value);
                        if (fillImageDataUrl) {
                          setFillImageDataUrl(null);
                          setFillImageName("");
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <span>+</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Background</Label>
                <div className="flex items-center gap-2 flex-wrap">
                  {BG_COLOR_PRESETS.map((preset) => {
                    const active = bgColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => setBgColor(preset.hex)}
                        title={preset.name}
                        aria-label={`Set background ${preset.name}`}
                        className={`h-7 w-7 rounded-full border transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#972093] focus-visible:ring-offset-2 ${
                          active
                            ? "scale-110 border-[#972093] ring-2 ring-[#972093]/25"
                            : "border-[#D2D2D7] hover:scale-105"
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    );
                  })}
                  <label
                    title="Custom background color"
                    className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#D2D2D7] bg-white text-xs font-medium text-[#6E6E73] hover:border-[#86868B] overflow-hidden"
                  >
                    <span className="sr-only">Custom background color</span>
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <span>+</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Distinct Controls: Center Logo vs Full QR Image Fill */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. Center Logo */}
              <div className="space-y-2">
                <Label>Center Logo</Label>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                {logoDataUrl ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] px-3 py-1.5 h-10">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={logoDataUrl}
                        alt="Center logo preview"
                        className="h-6 w-6 rounded-md object-contain bg-white border border-[#E5E5EA] shrink-0"
                      />
                      <span className="text-xs font-medium text-[#1D1D1F] truncate">
                        {logoName || "Center Logo"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 shrink-0"
                      onClick={() => {
                        setLogoDataUrl(null);
                        setLogoName("");
                      }}
                      aria-label="Remove center logo"
                    >
                      <AnimatedCloseIcon />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-center"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <AnimatedImageIcon className="h-4 w-4 text-[#972093]" />
                    <span>Add Logo</span>
                  </Button>
                )}
              </div>

              {/* 2. Full QR Image Fill */}
              <div className="space-y-2">
                <Label>QR Pattern Image</Label>
                <input
                  ref={fillImageInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleFillImageUpload}
                />
                {fillImageDataUrl ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#972093]/40 bg-[#972093]/[0.04] px-3 py-1.5 h-10">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={fillImageDataUrl}
                        alt="QR fill image preview"
                        className="h-6 w-6 rounded-md object-cover bg-white border border-[#E5E5EA] shrink-0"
                      />
                      <span className="text-xs font-medium text-[#1D1D1F] truncate">
                        {fillImageName || "Pattern Image"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 shrink-0"
                      onClick={() => {
                        setFillImageDataUrl(null);
                        setFillImageName("");
                      }}
                      aria-label="Remove QR pattern image"
                    >
                      <AnimatedCloseIcon />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-center"
                    onClick={() => fillImageInputRef.current?.click()}
                  >
                    <AnimatedImageIcon className="h-4 w-4 text-[#972093]" />
                    <span>Add Image</span>
                  </Button>
                )}
              </div>
            </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Right: Live Preview & Export */}
      <Card className="lg:col-span-5">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center justify-between h-full gap-6">
          <div className="w-full flex items-center justify-between text-xs text-[#6E6E73]">
            <span>Preview</span>
            <span>Permanent · No expiry</span>
          </div>

          <motion.div
            key={`${shape}-${fgColor}-${bgColor}-${Boolean(logoDataUrl)}-${Boolean(
              fillImageDataUrl
            )}-${Boolean(payload)}`}
            initial={reduced ? false : { opacity: 0.85, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center justify-center py-2"
          >
            <div
              className="p-4 rounded-2xl border border-[#E5E5EA] shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-colors"
              style={{ backgroundColor: bgColor }}
            >
              <QrPreviewSvg
                payload={payload}
                color={fgColor}
                backgroundColor={bgColor}
                shape={shape}
                logoDataUrl={logoDataUrl}
                fillImageDataUrl={fillImageDataUrl}
                errorCorrection={effectiveErrorCorrection}
                size={232}
              />
            </div>
            {payload && (
              <p className="mt-3 max-w-[260px] truncate text-xs font-mono text-[#6E6E73]">
                {payload}
              </p>
            )}
          </motion.div>

          <div id="tour-preview-actions" className="w-full space-y-2.5">
            <Button
              type="button"
              className="w-full"
              size="lg"
              disabled={!payload || saving}
              onClick={handleSave}
            >
              <AnimatedPlusIcon />
              <span>{saving ? "Saving..." : "Save Permanent Code"}</span>
            </Button>

            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!payload}
                onClick={handleDownloadPng}
              >
                <AnimatedDownloadIcon className="h-3.5 w-3.5" />
                <span>PNG</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!payload}
                onClick={handleDownloadSvg}
              >
                <AnimatedDownloadIcon className="h-3.5 w-3.5" />
                <span>SVG</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!payload}
                onClick={handleCopyImage}
              >
                <AnimatedCopyIcon copied={copiedImage} className="h-3.5 w-3.5" />
                <span>{copiedImage ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
