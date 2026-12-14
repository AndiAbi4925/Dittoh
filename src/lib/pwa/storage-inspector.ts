export interface CacheBucketSummary {
  name: string;
  kind: "shell" | "wasm" | "other";
  entryCount: number;
}

export interface LocalStorageSnapshot {
  supported: boolean;
  usageBytes: number;
  quotaBytes: number;
  usagePct: number;
  buckets: CacheBucketSummary[];
  totalEntries: number;
  inspectedAt: string;
}

export function formatStorageMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0.0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    const kb = Math.max(1, Math.round(bytes / 1024));
    return `${kb} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function classifyCacheBucket(name: string): "shell" | "wasm" | "other" {
  const lower = name.toLowerCase();
  if (lower.includes("dittoh-shell")) return "shell";
  if (lower.includes("dittoh-wasm") || lower.includes("whisper") || lower.includes("onnx")) {
    return "wasm";
  }
  return "other";
}

export async function inspectLocalOfflineStorage(): Promise<LocalStorageSnapshot> {
  const inspectedAt = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  if (typeof window === "undefined") {
    return {
      supported: false,
      usageBytes: 0,
      quotaBytes: 0,
      usagePct: 0,
      buckets: [],
      totalEntries: 0,
      inspectedAt,
    };
  }

  let usageBytes = 0;
  let quotaBytes = 0;
  let supported = false;

  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage ?? 0;
      quotaBytes = est.quota ?? 0;
      supported = true;
    }
  } catch {
    // Storage estimation may be restricted in private browsing.
  }

  const buckets: CacheBucketSummary[] = [];
  try {
    if ("caches" in window) {
      supported = true;
      const names = await caches.keys();
      for (const name of names) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        buckets.push({
          name,
          kind: classifyCacheBucket(name),
          entryCount: keys.length,
        });
      }
    }
  } catch {
    // Cache Storage unavailable.
  }

  const totalEntries = buckets.reduce((sum, b) => sum + b.entryCount, 0);
  const usagePct =
    quotaBytes > 0 ? Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10) : 0;

  return {
    supported,
    usageBytes,
    quotaBytes,
    usagePct,
    buckets,
    totalEntries,
    inspectedAt,
  };
}

export async function clearDittohLocalCaches(): Promise<number> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return 0;
  }
  const names = await caches.keys();
  let removed = 0;
  for (const name of names) {
    const ok = await caches.delete(name);
    if (ok) removed += 1;
  }
  return removed;
}
