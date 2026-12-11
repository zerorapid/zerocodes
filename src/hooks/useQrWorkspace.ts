import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  loadAnalytics,
  recordExportEvent,
  resetAnalytics,
  type ExportFormat,
  type UsageAnalytics,
} from "@/src/lib/analytics";
import {
  createBackendAdapter,
  loadBackendConfig,
  saveBackendConfig,
  type BackendConnectionConfig,
  type CreateQRRecordInput,
  type QRCodeRecord,
} from "@/src/lib/storage";

export function useQrWorkspace() {
  const [backendConfig, setBackendConfig] = useState<BackendConnectionConfig>(() =>
    loadBackendConfig()
  );

  const adapter = useMemo(
    () => createBackendAdapter(backendConfig),
    [backendConfig]
  );

  const [records, setRecords] = useState<QRCodeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageAnalytics>(() => loadAnalytics());

  const refreshRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adapter.list();
      setRecords(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load saved QR codes from storage."
      );
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [adapter]);

  useEffect(() => {
    void refreshRecords();
  }, [refreshRecords]);

  const saveCode = useCallback(
    async (input: CreateQRRecordInput) => {
      setSaving(true);
      try {
        const created = await adapter.create(input);
        setRecords((prev) => [created, ...prev]);
      } finally {
        setSaving(false);
      }
    },
    [adapter]
  );

  const deleteCode = useCallback(
    async (id: string) => {
      await adapter.remove(id);
      setRecords((prev) => prev.filter((item) => item.id !== id));
    },
    [adapter]
  );

  const importCodes = useCallback(
    async (imported: QRCodeRecord[]) => {
      const updated = await adapter.importBulk(imported);
      setRecords(updated);
    },
    [adapter]
  );

  const applyBackendConfig = useCallback(
    async (next: BackendConnectionConfig) => {
      const nextAdapter = createBackendAdapter(next);
      const list = await nextAdapter.list();
      saveBackendConfig(next);
      setBackendConfig(next);
      setRecords(list);
      setError(null);
    },
    []
  );

  const trackExport = useCallback(
    (format: ExportFormat, codeIds: string[] = []) => {
      setUsage(recordExportEvent(format, codeIds));
    },
    []
  );

  const clearAnalytics = useCallback(() => {
    setUsage(resetAnalytics());
    toast.success("Export counters cleared.");
  }, []);

  return {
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
  };
}
