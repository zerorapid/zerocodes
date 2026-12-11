import { useState } from "react";
import { Toaster } from "@/src/components/ui/sonner";
import { Button } from "@/src/components/ui/button";
import { AnimatedStorageIcon } from "@/src/components/AnimatedIcons";
import { BrandLogo } from "@/src/components/BrandLogo";
import { GeneratorPanel } from "@/src/components/GeneratorPanel";
import { SavedCodesLibrary } from "@/src/components/SavedCodesLibrary";
import { AnalyticsSection } from "@/src/components/AnalyticsSection";
import { BackendSwitchDialog } from "@/src/components/BackendSwitchDialog";
import { ZerorapidDialog } from "@/src/components/ZerorapidDialog";
import { FirstVisitTour } from "@/src/components/FirstVisitTour";
import { useQrWorkspace } from "@/src/hooks/useQrWorkspace";

export default function App() {
  const {
    backendConfig,
    adapter,
    records,
    loading,
    saving,
    error,
    usage,
    saveCode,
    deleteCode,
    importCodes,
    applyBackendConfig,
    trackExport,
    clearAnalytics,
  } = useQrWorkspace();

  const [backendModalOpen, setBackendModalOpen] = useState(false);
  const [zerorapidOpen, setZerorapidOpen] = useState(false);
  const [tourReplayTick, setTourReplayTick] = useState(0);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
      <Toaster />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E5E5EA] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#top"
            className="inline-flex items-center whitespace-nowrap shrink-0 -ml-2"
            aria-label="Zero Codes Home"
          >
            <BrandLogo className="h-9 sm:h-10 w-auto" />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6E6E73]">
            <a
              href="#generator"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Generator
            </a>
            <a
              href="#saved-codes"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Saved Codes
            </a>
            <a
              href="#analytics"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
            <button
              type="button"
              onClick={() => setBackendModalOpen(true)}
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              API Contract
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <Button
              id="tour-backend-switch"
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBackendModalOpen(true)}
            >
              <AnimatedStorageIcon
                mode={backendConfig.driver}
                className="h-3.5 w-3.5 text-[#972093]"
              />
              <span>
                {backendConfig.driver === "rest" ? "Backend: REST" : "Backend: Local"}
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 mx-auto w-full max-w-[1120px] px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        <section id="generator" className="space-y-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1D1D1F] [text-wrap:balance]">
              Permanent QR codes,{" "}
              <span className="font-caveat font-bold text-[1.22em] text-[#972093] tracking-normal">
                kept simple.
              </span>
            </h1>
            <p className="mt-2 text-base text-[#6E6E73] leading-relaxed">
              Generate fixed QR codes with zero expiration until you delete them.
              Manage everything locally or switch to your own backend anytime.
            </p>
          </div>

          <GeneratorPanel
            onSaveCode={saveCode}
            saving={saving}
            onRecordExport={(format) => trackExport(format)}
          />
        </section>

        <div className="border-t border-[#E5E5EA]" />

        <SavedCodesLibrary
          records={records}
          loading={loading}
          error={error}
          onDelete={deleteCode}
          onImport={importCodes}
          onRecordExport={trackExport}
        />

        <div className="border-t border-[#E5E5EA]" />

        <AnalyticsSection
          records={records}
          usage={usage}
          backendDriver={backendConfig.driver}
          onResetUsage={clearAnalytics}
        />
      </main>

      {/* Quiet Footer with Zerorapid Attribution */}
      <footer className="border-t border-[#E5E5EA] bg-white">
        <div className="mx-auto flex max-w-[1120px] flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-5 text-xs text-[#6E6E73]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>
              Developed by{" "}
              <button
                type="button"
                onClick={() => setZerorapidOpen(true)}
                className="font-semibold text-[#972093] hover:underline underline-offset-4 cursor-pointer"
              >
                Zerorapid
              </button>
            </span>
            <span aria-hidden="true">·</span>
            <span>Permanent QR codes never expire unless deleted</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTourReplayTick((t) => t + 1)}
              className="hover:text-[#1D1D1F] hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Tour Guide
            </button>
            <span aria-hidden="true">·</span>
            <span>Storage: {adapter.displayName}</span>
          </div>
        </div>
      </footer>

      <BackendSwitchDialog
        open={backendModalOpen}
        onOpenChange={setBackendModalOpen}
        config={backendConfig}
        onApplyConfig={applyBackendConfig}
      />

      <ZerorapidDialog
        open={zerorapidOpen}
        onOpenChange={setZerorapidOpen}
      />

      <FirstVisitTour forceOpenTick={tourReplayTick} />
    </div>
  );
}
