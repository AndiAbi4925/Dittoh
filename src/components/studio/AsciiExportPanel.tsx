"use client";

import { useMemo, useState } from "react";
import { IconCopy } from "@/components/BrandMark";
import {
  type CanvasSourceImage,
  computeGridMetrics,
  exportAsciiAsPngBlob,
  exportAsciiAsTxt,
  resolveSafeExportConfig,
} from "@/lib/ascii/exporters";
import { encodeShareableRecipe } from "@/lib/ascii/storage";
import type {
  AsciiConversionSettings,
  AsciiExportFormat,
  AsciiGridResult,
} from "@/lib/ascii/types";

interface AsciiExportPanelProps {
  grid: AsciiGridResult | null;
  settings: AsciiConversionSettings;
  exportWidthPx: number;
  onChangeExportWidthPx: (widthPx: number) => void;
  onExport: (format: AsciiExportFormat) => Promise<void>;
  isExporting: AsciiExportFormat | null;
  exportNotice: string | null;
  sourceImage?: CanvasSourceImage | null;
}

const EXPORT_FORMATS: ReadonlyArray<{
  format: AsciiExportFormat;
  label: string;
  spec: string;
}> = [
  { format: "png", label: "PNG", spec: "Lossless image" },
  { format: "jpg", label: "JPG", spec: "Compact photo" },
  { format: "svg", label: "SVG", spec: "Scalable vector" },
  { format: "txt", label: "TXT", spec: "Plain text" },
  { format: "md", label: "MD", spec: "Markdown block" },
  { format: "html", label: "HTML", spec: "Webpage file" },
  { format: "ansi", label: "ANSI", spec: "Terminal color" },
  { format: "react", label: "REACT", spec: "TSX component" },
];

const WIDTH_PRESETS = [800, 1400, 2400, 3200] as const;
const CHAT_CHARACTER_LIMIT = 2000;

export function AsciiExportPanel({
  grid,
  settings,
  exportWidthPx,
  onChangeExportWidthPx,
  onExport,
  isExporting,
  exportNotice,
  sourceImage = null,
}: AsciiExportPanelProps) {
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"text" | "png" | "link" | null>(null);

  const plainTextLength = useMemo(() => {
    if (!grid) {
      return 0;
    }
    return exportAsciiAsTxt(grid).length;
  }, [grid]);

  const fitsChatLimit = plainTextLength > 0 && plainTextLength <= CHAT_CHARACTER_LIMIT;

  const outputDimensions = useMemo(() => {
    if (!grid) {
      return null;
    }
    const config = resolveSafeExportConfig(grid, {
      targetWidthPx: exportWidthPx,
      fontSizePx: settings.fontSizePx,
      characterSpacingPx: settings.characterSpacingPx,
    });
    const metrics = computeGridMetrics(grid, config);
    return { width: metrics.width, height: metrics.height };
  }, [exportWidthPx, grid, settings.characterSpacingPx, settings.fontSizePx]);

  const flashCopied = (key: "text" | "png" | "link", message: string) => {
    setActionError(null);
    setActionStatus(message);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handleCopyText = async () => {
    setActionError(null);
    if (!grid || typeof navigator === "undefined" || !navigator.clipboard) {
      setActionError(
        "Clipboard access is unavailable in this browser. Download TXT instead."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(exportAsciiAsTxt(grid));
      flashCopied("text", "Plain ASCII text copied to your clipboard.");
    } catch {
      setActionError(
        "Could not copy to clipboard. Download the TXT file below instead."
      );
    }
  };

  const handleCopyPng = async () => {
    setActionError(null);
    if (
      !grid ||
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof ClipboardItem === "undefined"
    ) {
      setActionError(
        "Image clipboard copy is not supported in this browser. Download PNG below instead."
      );
      return;
    }
    try {
      const blob = await exportAsciiAsPngBlob(
        grid,
        {
          targetWidthPx: exportWidthPx,
          fontSizePx: settings.fontSizePx,
          characterSpacingPx: settings.characterSpacingPx,
        },
        { effects: settings.effects, sourceImage }
      );
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      flashCopied("png", "PNG image copied to your clipboard.");
    } catch {
      setActionError(
        "Could not copy PNG to clipboard. Download the PNG file below instead."
      );
    }
  };

  const handleShareStyleLink = async () => {
    setActionError(null);
    if (typeof window === "undefined" || !navigator.clipboard) {
      setActionError("Clipboard access is unavailable in this browser.");
      return;
    }
    try {
      const token = encodeShareableRecipe(settings);
      const url = `${window.location.origin}/convert/photo?recipe=${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(url);
      flashCopied(
        "link",
        "Shareable Dittoh style link copied. Anyone opening it loads your exact recipe."
      );
    } catch {
      setActionError("Could not copy style link to clipboard.");
    }
  };

  return (
    <div className="border border-[#d4d4d4] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] pb-4">
        <div>
          <h2 className="font-sans text-lg font-medium text-[#000000]">
            Download or Copy
          </h2>
          <p className="mt-1 text-xs text-[#525252]">
            Copy text, PNG image, or a shareable style link, or export in 8 free formats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!grid}
            onClick={() => {
              void handleCopyText();
            }}
            className="dittoh-btn min-h-[42px] border border-[#000000] bg-[#000000] px-4 py-2.5 text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-40"
          >
            <IconCopy className="h-3.5 w-3.5" />
            <span>{copiedKey === "text" ? "Copied!" : "Copy Text"}</span>
          </button>

          <button
            type="button"
            disabled={!grid}
            onClick={() => {
              void handleCopyPng();
            }}
            className="dittoh-btn min-h-[42px] border border-[#000000] bg-[#ffffff] px-4 py-2.5 text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff] disabled:opacity-40"
          >
            <span>{copiedKey === "png" ? "PNG Copied!" : "Copy PNG"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void handleShareStyleLink();
            }}
            className="dittoh-btn min-h-[42px] border border-[#d4d4d4] bg-[#ffffff] px-3.5 py-2.5 font-mono text-[11px] text-[#000000] hover:border-[#000000] hover:bg-[#f4f4f4]"
          >
            {copiedKey === "link" ? "Link Copied!" : "Share Style Link"}
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {grid && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border px-4 py-2.5 text-xs ${
              fitsChatLimit
                ? "border-[#e5e5e5] bg-[#f4f4f4] text-[#000000]"
                : "border-[#d71921] bg-[#ffffff] text-[#d71921]"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-2 w-2 rounded-[2px] ${
                  fitsChatLimit ? "bg-[#000000]" : "bg-[#d71921]"
                }`}
              />
              <span>
                {fitsChatLimit
                  ? "Fits Discord and chat messages (under 2,000 characters)."
                  : "Over 2,000 characters. Lower Detail on Step 3 for Discord or chat paste, or download a file."}
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums">
              {plainTextLength.toLocaleString()} / {CHAT_CHARACTER_LIMIT.toLocaleString()} chars
            </span>
          </div>
        )}

        <div className="space-y-2.5 border border-[#e5e5e5] bg-[#f4f4f4] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label htmlFor="export-width-px" className="font-medium text-[#000000]">
              Image width (PNG, JPG, SVG, HTML)
            </label>
            <span className="font-mono text-[#525252]">
              {outputDimensions
                ? `${outputDimensions.width} x ${outputDimensions.height} px`
                : `${exportWidthPx} px`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {WIDTH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeExportWidthPx(preset)}
                className={`dittoh-btn border px-3 py-1.5 text-[11px] ${
                  exportWidthPx === preset
                    ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                    : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                }`}
              >
                {preset}px
              </button>
            ))}
            <input
              id="export-width-px"
              type="number"
              min={240}
              max={4096}
              step={20}
              value={exportWidthPx}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (Number.isFinite(parsed)) {
                  onChangeExportWidthPx(Math.max(240, Math.min(4096, parsed)));
                }
              }}
              className="w-24 border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 font-mono text-xs text-[#000000]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {EXPORT_FORMATS.map((item) => {
            const busy = isExporting === item.format;
            return (
              <button
                key={item.format}
                type="button"
                disabled={!grid || isExporting !== null}
                onClick={() => {
                  void onExport(item.format);
                }}
                className="dittoh-btn flex flex-col items-start border border-[#d4d4d4] bg-[#ffffff] px-4 py-3 text-left text-[#000000] hover:border-[#000000] hover:bg-[#000000] hover:text-[#ffffff] disabled:opacity-40"
              >
                <span className="font-mono text-sm font-medium">
                  {busy ? "Saving..." : item.label}
                </span>
                <span className="mt-0.5 text-[11px] opacity-70">
                  {item.spec}
                </span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <div
            role="alert"
            className="border border-[#d71921] bg-[#ffffff] px-4 py-2.5 text-xs text-[#d71921]"
          >
            {actionError}
          </div>
        )}

        {actionStatus && !actionError && (
          <div
            role="status"
            aria-live="polite"
            className="border border-[#000000] bg-[#f4f4f4] px-4 py-2.5 text-xs text-[#000000]"
          >
            {actionStatus}
          </div>
        )}

        {exportNotice && (
          <div
            role="status"
            aria-live="polite"
            className="border border-[#000000] bg-[#f4f4f4] px-4 py-2.5 text-xs text-[#000000]"
          >
            {exportNotice}
          </div>
        )}
      </div>
    </div>
  );
}
