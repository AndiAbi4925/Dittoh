"use client";

import { useCallback, useEffect, useState } from "react";
import { useOfflineStatus } from "@/components/OfflineProvider";
import {
  clearDittohLocalCaches,
  formatStorageMb,
  inspectLocalOfflineStorage,
  type LocalStorageSnapshot,
} from "@/lib/pwa/storage-inspector";

export function OfflineStorageManager() {
  const offline = useOfflineStatus();
  const [snapshot, setSnapshot] = useState<LocalStorageSnapshot | null>(null);
  const [busyAction, setBusyAction] = useState<"scan" | "clear" | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const scan = useCallback(async () => {
    setBusyAction("scan");
    try {
      const next = await inspectLocalOfflineStorage();
      setSnapshot(next);
    } finally {
      setBusyAction(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void inspectLocalOfflineStorage().then((next) => {
      if (active) {
        setSnapshot(next);
      }
    });
    return () => {
      active = false;
    };
  }, [offline.shellCached, offline.wasmCached]);

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setBusyAction("clear");
    setConfirmClear(false);
    try {
      const removed = await clearDittohLocalCaches();
      setNotice(
        removed > 0
          ? `Cleared ${removed} local cache bucket${removed > 1 ? "s" : ""}. Reload to re-warm local runtimes.`
          : "No Dittoh caches were stored on this browser."
      );
      await scan();
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      id="offline-storage"
      className="scroll-mt-24 space-y-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--panel)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
        <div className="space-y-0.5">
          <span className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--highlight-ink)]">
            Local Device Storage Manager
          </span>
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--ink)]">
            Cached Local Routes &amp; On-Device AI Models
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={offline.isDownloadingPack}
            onClick={() => void offline.downloadOfflinePack()}
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
          >
            {offline.isDownloadingPack
              ? `Caching ${offline.packCompleted}/${offline.packTotal}...`
              : offline.fullOfflineReady
                ? "Re-Verify Runtime Pack"
                : "Cache Local Runtime Pack"}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void scan()}
            className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            {busyAction === "scan" ? "Scanning..." : "Refresh"}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleClear()}
            className={`dittoh-btn border px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
              confirmClear
                ? "border-[var(--highlight-fill)] bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                : "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--highlight-ink)] hover:border-[var(--highlight)]"
            }`}
          >
            {busyAction === "clear"
              ? "Clearing..."
              : confirmClear
                ? "Confirm Clear Cache"
                : "Clear Local Cache"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-3.5">
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            Browser Storage Used
          </span>
          <p className="mt-1 font-mono text-lg font-semibold text-[var(--ink)]">
            {snapshot ? formatStorageMb(snapshot.usageBytes) : "Measuring..."}
          </p>
          <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
            {snapshot && snapshot.quotaBytes > 0
              ? `of ${formatStorageMb(snapshot.quotaBytes)} quota (${snapshot.usagePct}%)`
              : "Zero cloud files stored"}
          </span>
        </div>

        <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-3.5">
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            App Shell Routes
          </span>
          <p className="mt-1 font-mono text-lg font-semibold text-[var(--ink)]">
            {offline.shellCached} / {offline.shellTotal}
          </p>
          <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
            {offline.shellReady ? "Instant local navigation" : "Warming route cache"}
          </span>
        </div>

        <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-3.5">
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            WASM &amp; ONNX Runtimes
          </span>
          <p className="mt-1 font-mono text-lg font-semibold text-[var(--ink)]">
            {offline.wasmCached} / {offline.wasmTotal}
          </p>
          <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
            FFmpeg / U-2-Net / LibRAW / PDF.js
          </span>
        </div>
      </div>

      {snapshot && snapshot.buckets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[10.5px]">
          {snapshot.buckets.map((bucket) => (
            <span
              key={bucket.name}
              className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-[var(--muted-ink)]"
            >
              <strong className="text-[var(--ink)]">{bucket.name}</strong> /{" "}
              {bucket.entryCount} assets
            </span>
          ))}
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 font-mono text-[11px] font-medium text-[var(--ink)]"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
