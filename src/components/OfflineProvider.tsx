"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { IconCloseCross } from "@/components/BrandMark";
import {
  OFFLINE_SHELL_ROUTES,
  OFFLINE_WASM_PACK_ASSETS,
} from "@/lib/pwa/offline-config";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface OfflineStatusValue {
  isOnline: boolean;
  swSupported: boolean;
  swReady: boolean;
  shellReady: boolean;
  fullOfflineReady: boolean;
  shellCached: number;
  shellTotal: number;
  wasmCached: number;
  wasmTotal: number;
  isDownloadingPack: boolean;
  packCompleted: number;
  packTotal: number;
  canInstall: boolean;
  isInstalled: boolean;
  downloadOfflinePack: () => Promise<void>;
  promptInstall: () => Promise<boolean>;
}

const DEFAULT_STATUS: OfflineStatusValue = {
  isOnline: true,
  swSupported: false,
  swReady: false,
  shellReady: false,
  fullOfflineReady: false,
  shellCached: 0,
  shellTotal: OFFLINE_SHELL_ROUTES.length,
  wasmCached: 0,
  wasmTotal: OFFLINE_WASM_PACK_ASSETS.length,
  isDownloadingPack: false,
  packCompleted: 0,
  packTotal: OFFLINE_WASM_PACK_ASSETS.length,
  canInstall: false,
  isInstalled: false,
  downloadOfflinePack: async () => {},
  promptInstall: async () => false,
};

const OfflineContext = createContext<OfflineStatusValue>(DEFAULT_STATUS);

function subscribeNoop(): () => void {
  return () => {};
}

function getClientSwSupported(): boolean {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator;
}

function getClientStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function getServerFalseSnapshot(): boolean {
  return false;
}

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getClientOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") {
    return true;
  }
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

export function useOfflineStatus(): OfflineStatusValue {
  return useContext(OfflineContext);
}

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getClientOnlineSnapshot,
    getServerOnlineSnapshot
  );
  const swSupported = useSyncExternalStore(
    subscribeNoop,
    getClientSwSupported,
    getServerFalseSnapshot
  );
  const isStandalone = useSyncExternalStore(
    subscribeNoop,
    getClientStandaloneSnapshot,
    getServerFalseSnapshot
  );

  const [swReady, setSwReady] = useState(false);
  const [shellReady, setShellReady] = useState(false);
  const [fullOfflineReady, setFullOfflineReady] = useState(false);
  const [shellCached, setShellCached] = useState(0);
  const [shellTotal, setShellTotal] = useState(OFFLINE_SHELL_ROUTES.length);
  const [wasmCached, setWasmCached] = useState(0);
  const [wasmTotal, setWasmTotal] = useState(OFFLINE_WASM_PACK_ASSETS.length);
  const [isDownloadingPack, setIsDownloadingPack] = useState(false);
  const [packCompleted, setPackCompleted] = useState(0);
  const [packTotal, setPackTotal] = useState(OFFLINE_WASM_PACK_ASSETS.length);
  const [canInstall, setCanInstall] = useState(false);
  const [installedByPrompt, setInstalledByPrompt] = useState(false);
  const [dismissedAtOffline, setDismissedAtOffline] = useState(false);

  const isInstalled = isStandalone || installedByPrompt;

  const deferredInstallRef = useRef<BeforeInstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const requestStatusCheck = useCallback(
    async (explicitReg?: ServiceWorkerRegistration | null) => {
      if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
        return;
      }
      const reg =
        explicitReg ??
        registrationRef.current ??
        (await navigator.serviceWorker.ready.catch(() => null));
      const worker = navigator.serviceWorker.controller ?? reg?.active ?? null;
      if (worker) {
        worker.postMessage({ type: "CHECK_OFFLINE_STATUS" });
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredInstallRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };

    const handleAppInstalled = () => {
      deferredInstallRef.current = null;
      setCanInstall(false);
      setInstalledByPrompt(true);
    };

    const handleOnlineRestore = () => {
      setDismissedAtOffline(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("online", handleOnlineRestore);

    if (!swSupported) {
      return () => {
        window.removeEventListener(
          "beforeinstallprompt",
          handleBeforeInstallPrompt
        );
        window.removeEventListener("appinstalled", handleAppInstalled);
        window.removeEventListener("online", handleOnlineRestore);
      };
    }

    let cancelled = false;

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== "object") {
        return;
      }

      if (data.type === "OFFLINE_STATUS") {
        setSwReady(true);
        setShellCached(Number(data.shellCached ?? 0));
        setShellTotal(Number(data.shellTotal ?? OFFLINE_SHELL_ROUTES.length));
        setWasmCached(Number(data.wasmCached ?? 0));
        setWasmTotal(Number(data.wasmTotal ?? OFFLINE_WASM_PACK_ASSETS.length));
        setShellReady(Boolean(data.shellReady));
        setFullOfflineReady(Boolean(data.fullOfflineReady));
        setIsDownloadingPack(false);
      } else if (data.type === "OFFLINE_PACK_PROGRESS") {
        setIsDownloadingPack(true);
        setPackCompleted(Number(data.completed ?? 0));
        setPackTotal(Number(data.total ?? OFFLINE_WASM_PACK_ASSETS.length));
      }
    };

    const handleControllerChange = () => {
      void requestStatusCheck();
    };

    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );

    const registerSw = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        if (cancelled) {
          return;
        }
        registrationRef.current = registration;

        if (registration.installing) {
          registration.installing.addEventListener("statechange", () => {
            if (registration.active && !cancelled) {
              setSwReady(true);
              void requestStatusCheck(registration);
            }
          });
        }

        const readyReg = await navigator.serviceWorker.ready;
        if (cancelled) {
          return;
        }
        registrationRef.current = readyReg;
        setSwReady(true);
        await requestStatusCheck(readyReg);
      } catch {
        // Service workers may be unavailable in restricted/private contexts.
      }
    };

    void registerSw();

    return () => {
      cancelled = true;
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("online", handleOnlineRestore);
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
    };
  }, [requestStatusCheck, swSupported]);

  const downloadOfflinePack = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !("serviceWorker" in navigator) ||
      !navigator.onLine
    ) {
      return;
    }

    const reg =
      registrationRef.current ??
      (await navigator.serviceWorker.ready.catch(() => null));
    const worker = navigator.serviceWorker.controller ?? reg?.active ?? null;
    if (!worker) {
      return;
    }

    setIsDownloadingPack(true);
    setPackCompleted(wasmCached);
    setPackTotal(wasmTotal);
    worker.postMessage({ type: "CACHE_WASM_PACK" });
  }, [wasmCached, wasmTotal]);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    const promptEvent = deferredInstallRef.current;
    if (!promptEvent) {
      return false;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") {
      deferredInstallRef.current = null;
      setCanInstall(false);
      setInstalledByPrompt(true);
      return true;
    }
    return false;
  }, []);

  const showOfflineBanner = !isOnline && !dismissedAtOffline;

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        swSupported,
        swReady,
        shellReady,
        fullOfflineReady,
        shellCached,
        shellTotal,
        wasmCached,
        wasmTotal,
        isDownloadingPack,
        packCompleted,
        packTotal,
        canInstall,
        isInstalled,
        downloadOfflinePack,
        promptInstall,
      }}
    >
      {showOfflineBanner && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[#000000] bg-[#f4f4f4] px-4 py-2 text-[#000000] sm:px-6"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-mono text-[11px] leading-snug text-[#000000]">
              <span
                className="inline-block h-2 w-2 shrink-0 bg-[#d71921]"
                aria-hidden="true"
              />
              <span>
                {fullOfflineReady
                  ? "Offline mode - photo, text, AI cutout, RAW, and video run locally on your device."
                  : "Offline mode - photo, text banner, and cached tools run locally on your device."}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setDismissedAtOffline(true)}
              aria-label="Dismiss offline notice"
              className="shrink-0 p-1 text-[#525252] transition-colors hover:text-[#000000]"
            >
              <IconCloseCross className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      {children}
    </OfflineContext.Provider>
  );
}
