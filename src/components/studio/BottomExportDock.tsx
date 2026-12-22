"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconDownloadBox,
  IconSendPipe,
} from "@/components/BrandMark";
import {
  V4_EXPORT_QUALITIES,
  type ExportQualityTier,
} from "@/lib/design/tokens-v4";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import type { ToolDefinition } from "@/lib/tools/registry";

export interface BottomExportDockProps {
  primaryLabel?: string;
  onDownload: () => void | Promise<void>;
  downloading?: boolean;
  downloadDisabled?: boolean;
  onCopy?: () => void | Promise<void>;
  copyLabel?: string;
  copied?: boolean;
  quality?: ExportQualityTier;
  onQualityChange?: (tier: ExportQualityTier) => void;
  showQualitySwitch?: boolean;
  handoffFiles?: File[];
  onPrepareHandoff?: () => Promise<File[]>;
  sourceToolId?: string;
  handoffTargets?: ToolDefinition[];
  className?: string;
}

export function BottomExportDock({
  primaryLabel = "Download 4K",
  onDownload,
  downloading = false,
  downloadDisabled = false,
  onCopy,
  copyLabel = "Copy",
  copied = false,
  quality = "4K",
  onQualityChange,
  showQualitySwitch = true,
  handoffFiles = [],
  onPrepareHandoff,
  sourceToolId = "",
  handoffTargets = [],
  className = "",
}: BottomExportDockProps) {
  const router = useRouter();
  const [pipeOpen, setPipeOpen] = useState(false);
  const [pipingTargetId, setPipingTargetId] = useState<string | null>(null);
  const pipeRef = useRef<HTMLDivElement>(null);

  const canHandoff =
    handoffTargets.length > 0 &&
    (handoffFiles.length > 0 || Boolean(onPrepareHandoff));

  useEffect(() => {
    if (!pipeOpen) {
      return;
    }
    const handleOutside = (event: PointerEvent) => {
      if (pipeRef.current && !pipeRef.current.contains(event.target as Node)) {
        setPipeOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPipeOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [pipeOpen]);

  return (
    <div
      className={`dittoh-fade-group dittoh-shadow-md inline-flex flex-wrap items-center justify-center gap-1.5 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-1.5 ${className}`}
    >
      <button
        type="button"
        disabled={downloadDisabled || downloading}
        onClick={() => void onDownload()}
        className="dittoh-shadow-accent inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] bg-[var(--highlight-fill)] px-3.5 py-2 font-sans text-xs font-semibold text-[var(--pure-white)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <IconDownloadBox className="h-3.5 w-3.5 shrink-0" />
        <span>{downloading ? "Exporting..." : primaryLabel}</span>
      </button>

      {onCopy && (
        <button
          type="button"
          onClick={() => void onCopy()}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] px-3 py-2 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--panel)]"
        >
          {copied ? (
            <IconCheck className="h-3.5 w-3.5 text-[var(--op-green-ink)]" />
          ) : (
            <IconCopy className="h-3.5 w-3.5" />
          )}
          <span>{copied ? "Copied" : copyLabel}</span>
        </button>
      )}

      {canHandoff && (
        <div ref={pipeRef} className="relative">
          <button
            type="button"
            aria-expanded={pipeOpen}
            onClick={() => setPipeOpen((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--panel)]"
          >
            <span>Send to Studio</span>
            <IconSendPipe className="h-3 w-3" />
          </button>

          {pipeOpen && (
            <div className="dittoh-fade-group dittoh-shadow-md absolute bottom-full left-1/2 z-40 mb-2 w-56 -translate-x-1/2 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-1.5">
              <span className="block px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                Zero-upload handoff
              </span>
              <div className="mt-1 space-y-0.5">
                {handoffTargets.map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    disabled={pipingTargetId !== null}
                    onClick={async () => {
                      let filesToSend = handoffFiles;
                      if (filesToSend.length === 0 && onPrepareHandoff) {
                        setPipingTargetId(target.id);
                        try {
                          filesToSend = await onPrepareHandoff();
                        } finally {
                          setPipingTargetId(null);
                        }
                      }
                      if (filesToSend.length === 0) return;
                      stageHandoffFiles(filesToSend, {
                        sourceToolId,
                        targetToolId: target.id,
                      });
                      setPipeOpen(false);
                      router.push(target.href);
                    }}
                    className="flex w-full items-center justify-between whitespace-nowrap rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--subtle)] disabled:opacity-50"
                  >
                    <span>
                      {pipingTargetId === target.id
                        ? `Piping to ${target.shortTitle}...`
                        : target.shortTitle}
                    </span>
                    <IconSendPipe className="h-3 w-3 text-[var(--highlight)]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showQualitySwitch && onQualityChange && (
        <div
          role="group"
          aria-label="Export resolution"
          className="inline-flex shrink-0 items-center gap-0.5 rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] p-0.5"
        >
          {V4_EXPORT_QUALITIES.map((tier) => {
            const active = quality === tier;
            return (
              <button
                key={tier}
                type="button"
                aria-pressed={active}
                onClick={() => onQualityChange(tier)}
                className={`whitespace-nowrap rounded-[2px] px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? "dittoh-shadow-sm bg-[var(--card)] text-[var(--ink)]"
                    : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      )}

      <span className="hidden px-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--op-green)] 2xl:inline">
        LOCAL
      </span>
    </div>
  );
}
