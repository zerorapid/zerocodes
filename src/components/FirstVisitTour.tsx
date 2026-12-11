import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";

const TOUR_STORAGE_KEY = "zerocodes.tour_completed.v1";

interface TourStep {
  title: string;
  description: string;
  targetId: string;
  preferredSide?: "bottom" | "top" | "left" | "right";
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "1. Choose QR Content",
    description:
      "Pick URL, Text, Wi-Fi, or Contact. Every code encodes data directly with zero expiration unless you delete it.",
    targetId: "tour-content-tabs",
    preferredSide: "bottom",
  },
  {
    title: "2. Pick Your QR Shape",
    description:
      "Switch between Classic, Pixel, Dotted, and Rounded module styles with instant live preview.",
    targetId: "tour-shapes",
    preferredSide: "top",
  },
  {
    title: "3. Colors, Center Logo & Image Fill",
    description:
      "Customize colors, use Add Logo for a center emblem, or click Add Image to fill the entire QR pattern with your photo.",
    targetId: "tour-colors-media",
    preferredSide: "top",
  },
  {
    title: "4. Save & Instant Export",
    description:
      "Save permanently to your library or export crisp 1024px PNG, vector SVG, or copy straight to your clipboard.",
    targetId: "tour-preview-actions",
    preferredSide: "left",
  },
  {
    title: "5. Verify & Bulk Download",
    description:
      "Test matrix & contrast health with Verify Codes, and download multiple saved codes together as ZIP or A4 PDF.",
    targetId: "saved-codes",
    preferredSide: "top",
  },
  {
    title: "6. Easy Backend Switch",
    description:
      "Codes save locally by default. Click here anytime to switch storage to your own REST backend after downloading the code.",
    targetId: "tour-backend-switch",
    preferredSide: "bottom",
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PopoverPos {
  top: number;
  left: number;
}

function computePopoverPosition(
  rect: RectBox,
  preferredSide: TourStep["preferredSide"],
  cardWidth: number,
  cardHeight: number
): PopoverPos {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 16;
  const pad = 16;
  const headerClearance = 76;

  let top = rect.top + rect.height + gap;
  let left = rect.left + rect.width / 2 - cardWidth / 2;

  const canPlaceBottom = vh - (rect.top + rect.height) >= cardHeight + gap + pad;
  const canPlaceTop = rect.top >= cardHeight + gap + headerClearance;
  const canPlaceLeft = rect.left >= cardWidth + gap + pad;
  const canPlaceRight = vw - (rect.left + rect.width) >= cardWidth + gap + pad;

  if (preferredSide === "left" && canPlaceLeft && vw >= 900) {
    left = rect.left - cardWidth - gap;
    top = rect.top + rect.height / 2 - cardHeight / 2;
  } else if (preferredSide === "right" && canPlaceRight && vw >= 900) {
    left = rect.left + rect.width + gap;
    top = rect.top + rect.height / 2 - cardHeight / 2;
  } else if (preferredSide === "top" && canPlaceTop) {
    top = rect.top - cardHeight - gap;
  } else if (preferredSide === "bottom" && canPlaceBottom) {
    top = rect.top + rect.height + gap;
  } else if (canPlaceBottom) {
    top = rect.top + rect.height + gap;
  } else if (canPlaceTop) {
    top = rect.top - cardHeight - gap;
  } else {
    top = vh - cardHeight - pad;
  }

  left = Math.max(pad, Math.min(left, vw - cardWidth - pad));
  top = Math.max(headerClearance, Math.min(top, vh - cardHeight - pad));

  return { top, left };
}

interface FirstVisitTourProps {
  forceOpenTick?: number;
}

export function FirstVisitTour({ forceOpenTick = 0 }: FirstVisitTourProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [popoverPos, setPopoverPos] = useState<PopoverPos>({ top: 96, left: 24 });

  const updatePosition = useCallback((idx: number) => {
    const step = TOUR_STEPS[idx];
    if (!step) return;
    const el = document.getElementById(step.targetId);
    if (!el) return;

    const r = el.getBoundingClientRect();
    const box: RectBox = {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    };
    setTargetRect(box);

    const cardWidth = Math.min(352, window.innerWidth - 32);
    const cardHeight = 205;
    setPopoverPos(
      computePopoverPosition(box, step.preferredSide, cardWidth, cardHeight)
    );
  }, []);

  // Auto-open only on very first visit
  useEffect(() => {
    try {
      const completed = window.localStorage.getItem(TOUR_STORAGE_KEY);
      if (!completed) {
        const timer = window.setTimeout(() => {
          setStepIndex(0);
          setOpen(true);
        }, 350);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Manual replay from footer
  useEffect(() => {
    if (forceOpenTick > 0) {
      setStepIndex(0);
      setOpen(true);
    }
  }, [forceOpenTick]);

  // Scroll target into view when step changes & track layout on scroll/resize
  useEffect(() => {
    if (!open) return;

    const step = TOUR_STEPS[stepIndex];
    const el = document.getElementById(step.targetId);
    if (el) {
      el.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "center",
      });
    }

    updatePosition(stepIndex);

    // Re-measure across smooth scroll animation frames
    let rafId = 0;
    let ticks = 0;
    const syncFrames = () => {
      updatePosition(stepIndex);
      ticks += 1;
      if (ticks < 28) {
        rafId = window.requestAnimationFrame(syncFrames);
      }
    };
    rafId = window.requestAnimationFrame(syncFrames);

    const handleSync = () => updatePosition(stepIndex);
    window.addEventListener("scroll", handleSync, true);
    window.addEventListener("resize", handleSync);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        try {
          window.localStorage.setItem(TOUR_STORAGE_KEY, "true");
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleSync, true);
      window.removeEventListener("resize", handleSync);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, stepIndex, reduced, updatePosition]);

  const dismissTour = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {
      // Ignore
    }
  };

  const current = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <AnimatePresence>
      {open && targetRect && (
        <>
          {/* Spotlight Ring & Dimmed Surround */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              top: targetRect.top - 6,
              left: targetRect.left - 6,
              width: targetRect.width + 12,
              height: targetRect.height + 12,
            }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 360, damping: 32 }
            }
            style={{
              boxShadow: "0 0 0 9999px rgba(15, 15, 20, 0.34)",
            }}
            className="pointer-events-none fixed z-40 rounded-2xl border-2 border-[#972093]"
          />

          {/* Anchored Feature-by-Feature Tooltip Card */}
          <motion.aside
            initial={reduced ? false : { opacity: 0, scale: 0.96 }}
            animate={{
              opacity: 1,
              scale: 1,
              top: popoverPos.top,
              left: popoverPos.left,
            }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 380, damping: 32 }
            }
            aria-label="Feature tour guide"
            className="fixed z-50 w-[calc(100%-2rem)] max-w-[352px] rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-md p-5 shadow-[0_20px_50px_rgba(0,0,0,0.16)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#972093]">
                <Compass className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">
                  Feature Tour · {stepIndex + 1} of {TOUR_STEPS.length}
                </span>
              </div>
              <button
                type="button"
                onClick={dismissTour}
                aria-label="Close tour guide"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#6E6E73] hover:bg-[#F0F0F3] hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 space-y-1.5">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">
                {current.title}
              </h3>
              <p className="text-xs text-[#6E6E73] leading-relaxed">
                {current.description}
              </p>
            </div>

            {/* Step indicators */}
            <div className="mt-3.5 flex items-center gap-1.5">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.targetId}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`Go to step ${idx + 1}: ${s.title}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === stepIndex
                      ? "w-5 bg-[#972093]"
                      : "w-1.5 bg-[#D2D2D7] hover:bg-[#86868B]"
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-[#E5E5EA] flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={dismissTour}
              >
                Skip
              </Button>

              <div className="flex items-center gap-1.5">
                {!isFirst && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </Button>
                )}
                {isLast ? (
                  <Button type="button" size="sm" onClick={dismissTour}>
                    <span>Finish</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                    }
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
