import { LocalStorageAdapter } from "./localAdapter";
import { RestApiAdapter } from "./restAdapter";
import type { BackendConnectionConfig, QRBackendAdapter } from "./types";

const CONFIG_STORAGE_KEY = "onlycodes.backend_config.v1";

export const DEFAULT_BACKEND_CONFIG: BackendConnectionConfig = {
  driver:
    import.meta.env.VITE_BACKEND_DRIVER === "rest" ? "rest" : "local",
  rest: {
    baseUrl: import.meta.env.VITE_API_BASE_URL || "",
    authToken: "",
    listPath: "/qr-codes",
    createPath: "/qr-codes",
    deletePathPattern: "/qr-codes/:id",
  },
};

export function loadBackendConfig(): BackendConnectionConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_BACKEND_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BackendConnectionConfig>;
    return {
      driver: parsed.driver === "rest" ? "rest" : "local",
      rest: {
        ...DEFAULT_BACKEND_CONFIG.rest,
        ...(parsed.rest ?? {}),
      },
    };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

export function saveBackendConfig(config: BackendConnectionConfig): void {
  window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function createBackendAdapter(
  config: BackendConnectionConfig
): QRBackendAdapter {
  if (config.driver === "rest") {
    return new RestApiAdapter(config.rest);
  }
  return new LocalStorageAdapter();
}
