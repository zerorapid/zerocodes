import { Check, ExternalLink, Globe, Shield, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { BrandLogo } from "@/src/components/BrandLogo";

interface ZerorapidDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRODUCT_FEATURES = [
  "Generate permanent fixed QR codes for URLs, plain text, Wi-Fi, and contacts with no expiration.",
  "Customize shapes (Classic, Pixel, Dotted, Rounded), colors, center logos, and full-pattern image fills.",
  "Verify contrast and matrix health, then bulk export saved codes as ZIP archives or A4 PDF sheets.",
  "Switch effortlessly between browser local storage and any custom REST backend after downloading.",
];

export function ZerorapidDialog({ open, onOpenChange }: ZerorapidDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="-ml-2 mb-1">
            <BrandLogo className="h-9 w-auto" />
          </div>
          <DialogTitle>Developed by Zerorapid</DialogTitle>
          <DialogDescription>
            Built for personal use and the Zerorapid internal team to streamline everyday productivity and communication.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          {/* Website Card */}
          <a
            href="https://zerorapid.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] px-4 py-3 transition-colors hover:border-[#972093]/50 hover:bg-[#972093]/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#972093]/10 text-[#972093]">
                <Globe className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1D1D1F]">
                  zerorapid.in
                </p>
                <p className="text-xs text-[#6E6E73] truncate">
                  Visit the official Zerorapid website
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-[#972093]" />
          </a>

          {/* Features */}
          <div className="rounded-xl border border-[#E5E5EA] bg-white p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#1D1D1F]">
              Product Features
            </p>
            <ul className="space-y-2">
              {PRODUCT_FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2 text-xs text-[#3A3A3C] leading-relaxed"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#972093] mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Purpose & Disclaimer */}
          <div className="rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F]">
              <Users className="h-3.5 w-3.5 text-[#972093]" />
              <span>Team & Personal Purpose</span>
            </div>
            <p className="text-xs text-[#6E6E73] leading-relaxed">
              This tool was created for personal productivity and for the{" "}
              <span className="font-medium text-[#1D1D1F]">
                Zerorapid internal team
              </span>{" "}
              to share links, Wi-Fi access, and resources quickly across devices without relying on expiring third-party links.
            </p>

            <div className="pt-2 border-t border-[#E5E5EA] flex items-start gap-2">
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#6E6E73] mt-0.5" />
              <p className="text-[11px] text-[#6E6E73] leading-relaxed">
                <span className="font-medium text-[#1D1D1F]">Disclaimer:</span>{" "}
                Inspired and innovated internally by Zerorapid for workflow efficiency and communication. Generated QR codes encode data directly and remain active permanently until deleted by you.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <a
            href="https://zerorapid.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D2D2D7] bg-white px-4 text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
          >
            <span>Open zerorapid.in</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#972093]" />
          </a>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
