import { motion, useReducedMotion } from "motion/react";
import {
  Archive,
  BarChart3,
  Check,
  CheckSquare,
  Copy,
  Database,
  Download,
  FileDown,
  FileText,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Server,
  Trash2,
  User,
  Wifi,
  X,
} from "lucide-react";
import type { QRShapeStyle } from "@/src/lib/storage/types";

const springSnappy = { type: "spring" as const, stiffness: 450, damping: 28 };

export function AnimatedQrIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { scale: 1.08, rotate: -4 }}
      transition={springSnappy}
    >
      <QrCode className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedDownloadIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { y: 1.5 }}
      transition={springSnappy}
    >
      <Download className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedCopyIcon({
  copied,
  className = "h-4 w-4",
}: {
  copied?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      key={copied ? "check" : "copy"}
      className="inline-flex items-center justify-center"
      initial={reduced ? false : { scale: 0.75, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
    >
      {copied ? (
        <Check className={className} strokeWidth={2.2} />
      ) : (
        <Copy className={className} strokeWidth={2} />
      )}
    </motion.span>
  );
}

export function AnimatedTrashIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { rotate: -10, scale: 1.06 }}
      transition={springSnappy}
    >
      <Trash2 className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedPlusIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { rotate: 90 }}
      transition={springSnappy}
    >
      <Plus className={className} strokeWidth={2.2} />
    </motion.span>
  );
}

export function AnimatedStorageIcon({
  mode,
  className = "h-4 w-4",
}: {
  mode: "local" | "rest";
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      key={mode}
      className="inline-flex items-center justify-center"
      initial={reduced ? false : { scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={reduced ? undefined : { scale: 1.08 }}
      transition={springSnappy}
    >
      {mode === "rest" ? (
        <Server className={className} strokeWidth={2} />
      ) : (
        <Database className={className} strokeWidth={2} />
      )}
    </motion.span>
  );
}

export function AnimatedRefreshIcon({
  spinning,
  className = "h-4 w-4",
}: {
  spinning?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      animate={spinning && !reduced ? { rotate: 360 } : { rotate: 0 }}
      transition={
        spinning && !reduced
          ? { repeat: Infinity, duration: 0.9, ease: "linear" }
          : springSnappy
      }
    >
      <RefreshCw className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedTypeIcon({
  type,
  className = "h-3.5 w-3.5",
}: {
  type: "url" | "text" | "wifi" | "vcard";
  className?: string;
}) {
  const reduced = useReducedMotion();
  const Icon =
    type === "url"
      ? Link2
      : type === "wifi"
      ? Wifi
      : type === "vcard"
      ? User
      : FileText;

  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { scale: 1.12 }}
      transition={springSnappy}
    >
      <Icon className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedImageIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { scale: 1.1, rotate: -3 }}
      transition={springSnappy}
    >
      <ImagePlus className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedPaletteIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { rotate: 12, scale: 1.08 }}
      transition={springSnappy}
    >
      <Palette className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedCloseIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { rotate: 90, scale: 1.08 }}
      transition={springSnappy}
    >
      <X className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedShapeGlyph({
  shape,
  active,
}: {
  shape: QRShapeStyle;
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      animate={active && !reduced ? { scale: 1.08 } : { scale: 1 }}
      whileHover={reduced ? undefined : { scale: 1.1 }}
      transition={springSnappy}
      className="shrink-0"
    >
      {shape === "classic" && (
        <g fill="currentColor">
          <rect x="2" y="2" width="6" height="6" />
          <rect x="10" y="2" width="6" height="6" />
          <rect x="2" y="10" width="6" height="6" />
          <rect x="10" y="10" width="3" height="3" />
          <rect x="13" y="13" width="3" height="3" />
        </g>
      )}
      {shape === "pixel" && (
        <g fill="currentColor">
          <rect x="2" y="2" width="3.5" height="3.5" />
          <rect x="6.5" y="2" width="3.5" height="3.5" />
          <rect x="11" y="2" width="3.5" height="3.5" />
          <rect x="2" y="6.5" width="3.5" height="3.5" />
          <rect x="11" y="6.5" width="3.5" height="3.5" />
          <rect x="2" y="11" width="3.5" height="3.5" />
          <rect x="6.5" y="11" width="3.5" height="3.5" />
          <rect x="12.5" y="12.5" width="3.5" height="3.5" />
        </g>
      )}
      {shape === "dotted" && (
        <g fill="currentColor">
          <circle cx="4" cy="4" r="2.1" />
          <circle cx="9" cy="4" r="2.1" />
          <circle cx="14" cy="4" r="2.1" />
          <circle cx="4" cy="9" r="2.1" />
          <circle cx="14" cy="9" r="2.1" />
          <circle cx="4" cy="14" r="2.1" />
          <circle cx="9" cy="14" r="2.1" />
          <circle cx="14" cy="14" r="2.1" />
        </g>
      )}
      {shape === "rounded" && (
        <g fill="currentColor">
          <rect x="2" y="2" width="6" height="6" rx="2" />
          <rect x="10" y="2" width="6" height="6" rx="2" />
          <rect x="2" y="10" width="6" height="6" rx="2" />
          <rect x="10" y="10" width="6" height="6" rx="2.5" />
        </g>
      )}
    </motion.svg>
  );
}

export function AnimatedArchiveIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { y: -1.5, scale: 1.06 }}
      transition={springSnappy}
    >
      <Archive className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedPdfIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { y: 1.5, scale: 1.05 }}
      transition={springSnappy}
    >
      <FileDown className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedBarChartIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { scale: 1.1 }}
      transition={springSnappy}
    >
      <BarChart3 className={className} strokeWidth={2} />
    </motion.span>
  );
}

export function AnimatedSelectIcon({ className = "h-4 w-4" }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-flex items-center justify-center"
      whileHover={reduced ? undefined : { scale: 1.08 }}
      transition={springSnappy}
    >
      <CheckSquare className={className} strokeWidth={2} />
    </motion.span>
  );
}
