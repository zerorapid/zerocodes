import { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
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
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  AnimatedRefreshIcon,
  AnimatedStorageIcon,
} from "@/src/components/AnimatedIcons";
import { createBackendAdapter } from "@/src/lib/storage/adapterManager";
import type { BackendConnectionConfig } from "@/src/lib/storage/types";

interface BackendSwitchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: BackendConnectionConfig;
  onApplyConfig: (next: BackendConnectionConfig) => Promise<void>;
}

export function BackendSwitchDialog({
  open,
  onOpenChange,
  config,
  onApplyConfig,
}: BackendSwitchDialogProps) {
  const [draft, setDraft] = useState<BackendConnectionConfig>(config);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft(config);
      setTestResult(null);
    }
    onOpenChange(nextOpen);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const adapter = createBackendAdapter(draft);
      const res = await adapter.testConnection();
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (draft.driver === "rest" && !draft.rest.baseUrl.trim()) {
      toast.error("Enter a REST API Base URL before switching.");
      return;
    }
    setSaving(true);
    try {
      await onApplyConfig(draft);
      toast.success(
        draft.driver === "rest"
          ? "Switched storage to Custom REST Backend."
          : "Switched storage to Browser Local Storage."
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not switch backend."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AnimatedStorageIcon mode={draft.driver} className="h-5 w-5 text-[#972093]" />
            <span>Storage Backend Switch</span>
          </DialogTitle>
          <DialogDescription>
            Store QR codes locally in your browser or connect any external backend API after downloading the code.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="connection" className="mt-2">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="connection">Connection</TabsTrigger>
            <TabsTrigger value="spec">API Contract</TabsTrigger>
          </TabsList>

          <TabsContent value="connection" className="space-y-5">
            <div className="flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] p-4">
              <div className="pr-4">
                <p className="text-sm font-medium text-[#1D1D1F]">
                  Use Custom REST Backend
                </p>
                <p className="text-xs text-[#6E6E73] mt-0.5">
                  Off uses Browser Local Storage. On routes all QR records to your own server.
                </p>
              </div>
              <Switch
                checked={draft.driver === "rest"}
                onCheckedChange={(checked) => {
                  setTestResult(null);
                  setDraft((prev) => ({
                    ...prev,
                    driver: checked ? "rest" : "local",
                  }));
                }}
                aria-label="Toggle custom REST backend"
              />
            </div>

            {draft.driver === "local" ? (
              <div className="rounded-xl border border-[#E5E5EA] p-4 space-y-1.5">
                <p className="text-sm font-medium text-[#1D1D1F]">
                  Browser Local Storage Active
                </p>
                <p className="text-xs text-[#6E6E73] leading-relaxed">
                  Your QR codes are stored directly on this device under{" "}
                  <code className="font-mono text-[#1D1D1F]">onlycodes.qr_records.v1</code>{" "}
                  with zero expiration until you delete them or export a JSON backup.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="rest-base-url">API Base URL</Label>
                  <Input
                    id="rest-base-url"
                    placeholder="https://api.yourdomain.com/v1"
                    value={draft.rest.baseUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        rest: { ...prev.rest, baseUrl: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rest-auth">Bearer Token / API Key (optional)</Label>
                  <Input
                    id="rest-auth"
                    type="password"
                    placeholder="Optional Authorization header token"
                    value={draft.rest.authToken || ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        rest: { ...prev.rest, authToken: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="rest-list">GET List Path</Label>
                    <Input
                      id="rest-list"
                      className="font-mono text-xs"
                      value={draft.rest.listPath}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          rest: { ...prev.rest, listPath: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rest-create">POST Create Path</Label>
                    <Input
                      id="rest-create"
                      className="font-mono text-xs"
                      value={draft.rest.createPath}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          rest: { ...prev.rest, createPath: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rest-delete">DELETE Path</Label>
                    <Input
                      id="rest-delete"
                      className="font-mono text-xs"
                      value={draft.rest.deletePathPattern}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          rest: {
                            ...prev.rest,
                            deletePathPattern: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {testResult && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                  testResult.ok
                    ? "border-[#16A34A]/25 bg-[#16A34A]/5 text-[#15803D]"
                    : "border-[#D92D20]/25 bg-[#D92D20]/5 text-[#D92D20]"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </TabsContent>

          <TabsContent value="spec" className="space-y-4">
            <div className="rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] p-4 space-y-3 text-xs text-[#3A3A3C]">
              <p className="font-medium text-[#1D1D1F]">
                Plug-and-Play Backend Interface
              </p>
              <p className="text-[#6E6E73] leading-relaxed">
                After downloading OnlyCodes, connect any backend (Express, Supabase,
                Firebase, FastAPI, Rails) either via the REST endpoint URL above or
                by implementing <code className="font-mono text-[#1D1D1F]">QRBackendAdapter</code> in{" "}
                <code className="font-mono text-[#1D1D1F]">src/lib/storage/types.ts</code>.
              </p>

              <div className="space-y-1.5 font-mono text-[11px] bg-white border border-[#E5E5EA] rounded-lg p-3 overflow-x-auto">
                <div>GET    /qr-codes      → QRCodeRecord[]</div>
                <div>POST   /qr-codes      → QRCodeRecord</div>
                <div>DELETE /qr-codes/:id  → 204 No Content</div>
              </div>

              <div className="space-y-1.5">
                <p className="font-medium text-[#1D1D1F]">Record JSON Shape</p>
                <pre className="font-mono text-[11px] bg-white border border-[#E5E5EA] rounded-lg p-3 overflow-x-auto text-[#1D1D1F]">
{`{
  "id": "uuid",
  "label": "Studio Wi-Fi",
  "contentType": "url" | "text" | "wifi" | "vcard",
  "payload": "https://example.com",
  "foregroundColor": "#1D1D1F",
  "errorCorrection": "M",
  "createdAt": "2026-12-11T10:00:00.000Z",
  "expiresAt": null
}`}
                </pre>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleTest}
            disabled={testing || saving}
          >
            <AnimatedRefreshIcon spinning={testing} className="h-3.5 w-3.5" />
            <span>{testing ? "Testing..." : "Test Connection"}</span>
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? "Applying..." : "Save & Apply"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
