"use client";

import { useEffect, useState } from "react";
import { useOfflineStatus } from "@/components/OfflineProvider";
import { OfflineStorageManager } from "@/components/pwa/OfflineStorageManager";

export function OfflineProofStrip() {
  const offline = useOfflineStatus();
  const [onlineNow, setOnlineNow] = useState(true);

  useEffect(() => {
    const sync = () => setOnlineNow(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="dittoh-shadow-sm flex flex-col justify-between gap-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
            <span
              className={
                onlineNow ? "text-[var(--op-green-ink)]" : "text-[var(--highlight-ink)]"
              }
            >
              {onlineNow
                ? "LIVE STATUS / ZERO-UPLOAD LOCAL ENGINE"
                : "LIVE STATUS / RUNNING FROM LOCAL DEVICE CACHE"}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
            Verify privacy yourself: open the DevTools Network tab, then convert a PDF, cut a sticker, or export a 4K chart and watch 0 KB leave your browser.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
            {offline.swReady ? "Local Runtime Cache: Ready" : "Local Runtime Cache: Warming"}
          </span>
        </div>
      </div>

      <OfflineStorageManager />
    </div>
  );
}
