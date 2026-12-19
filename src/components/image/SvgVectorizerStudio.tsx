"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  downloadSpecSheetPdf,
  svgStringToSpecSheetPngBytes,
} from "@/lib/export/spec-sheet-canvas";
import { traceRgbaToSvg } from "@/lib/image/svg-vectorizer";
import {
  DEFAULT_VECTORIZER_CONFIG,
  getVectorizerPresetById,
  resolveInitialVectorizerPreset,
  sanitizeVectorizerConfig,
  toVectorizerVisualRailItems,
  type VectorizerConfig,
} from "@/lib/image/svg-vectorizer-types";
import { createEditorialStillLifePixels } from "@/lib/media/sample-canvas";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { DITTOH_EXT_CUSTOM_EVENT } from "@/lib/tools/extension-bridge";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

export function SvgVectorizerStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialVectorizerPreset(searchParams.get("preset")),
    [searchParams]
  );

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<VectorizerConfig>(initialPreset.config);
  const [sourceName, setSourceName] = useState<string>("editorial-still-life.png");
  const [sourcePixels, setSourcePixels] = useState<{
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
  } | null>(null);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("4K");
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isPressingPdf, setIsPressingPdf] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Loaded editorial starter study. Drop any logo, icon, or photo to trace locally into Vector SVG."
  );

  const railItems = useMemo(() => toVectorizerVisualRailItems(), []);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["image-sticker", "design-mockup", "image-halftone", "pdf-from-image"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const loadImageFile = useCallback(async (file: File) => {
    try {
      const bm = await decodeImageBitmapResilient(file, {
        maxDimension: 1200,
        fileName: file.name,
      });
      const maxEdge = 640;
      const scale = Math.min(1, maxEdge / Math.max(1, bm.width, bm.height));
      const w = Math.max(24, Math.round(bm.width * scale));
      const h = Math.max(24, Math.round(bm.height * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bm.close();
        return;
      }
      ctx.drawImage(bm, 0, 0, w, h);
      bm.close();
      const imgData = ctx.getImageData(0, 0, w, h);
      c.width = 0;
      c.height = 0;
      setSourceName(file.name);
      setSourcePixels({
        rgba: new Uint8ClampedArray(imgData.data),
        width: w,
        height: h,
      });
      setStatusMessage(`Traced ${file.name} (${w}x${h}) locally with 0 KB uploaded.`);
    } catch {
      setStatusMessage("Could not decode that image file.");
    }
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const staged = consumeHandoffFiles("image-vectorize");
      if (staged.length > 0 && staged[0]) {
        void loadImageFile(staged[0]);
        return;
      }
      setSourcePixels((prev) => prev ?? createEditorialStillLifePixels(480, 360));
    });
    const onExtCapture = (event: Event) => {
      const detail = (event as CustomEvent<{ file?: File }>).detail;
      if (detail?.file) {
        void loadImageFile(detail.file);
      }
    };
    window.addEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
    };
  }, [loadImageFile]);

  const traced = useMemo(() => {
    if (!sourcePixels) return null;
    return traceRgbaToSvg(
      sourcePixels.rgba,
      sourcePixels.width,
      sourcePixels.height,
      config
    );
  }, [config, sourcePixels]);

  const patchConfig = useCallback((partial: Partial<VectorizerConfig>) => {
    setConfig((prev) =>
      sanitizeVectorizerConfig({ ...prev, ...partial }, DEFAULT_VECTORIZER_CONFIG)
    );
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getVectorizerPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig(preset.config);
    setStatusMessage(`Applied ${preset.label} tracing preset.`);
  }, []);

  const handleDownloadSvg = useCallback(() => {
    if (!traced) return;
    const blob = new Blob([traced.svg], { type: "image/svg+xml;charset=utf-8" });
    const stem = sanitizePdfStem(sourceName || "dittoh-vector");
    triggerBlobDownload(blob, `${stem}-vector.svg`);
    setStatusMessage(`Saved editable Vector SVG (${formatBytes(blob.size)}).`);
  }, [sourceName, traced]);

  const handleCopySvg = useCallback(async () => {
    if (!traced) return;
    try {
      await navigator.clipboard?.writeText(traced.svg);
      setCopiedSvg(true);
      setStatusMessage("Copied clean SVG markup to clipboard.");
      window.setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      setStatusMessage("Clipboard text write unavailable.");
    }
  }, [traced]);

  const handleDownloadPng = useCallback(async () => {
    if (!traced) return;
    setIsExportingPng(true);
    try {
      const targetW =
        exportQuality === "4K" ? 2800 : exportQuality === "2K" ? 2000 : 1280;
      const targetH = Math.round((targetW * traced.height) / Math.max(1, traced.width));
      const pngBytes = await svgStringToSpecSheetPngBytes(traced.svg, targetW, targetH);
      const blob = new Blob([pngBytes as BlobPart], { type: "image/png" });
      const stem = sanitizePdfStem(sourceName || "dittoh-vector");
      triggerBlobDownload(blob, `${stem}-vector-${exportQuality.toLowerCase()}.png`);
      setStatusMessage(`Saved ${exportQuality} raster PNG (${formatBytes(blob.size)}).`);
    } finally {
      setIsExportingPng(false);
    }
  }, [exportQuality, sourceName, traced]);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    if (!traced) return [];
    const targetW = 1800;
    const targetH = Math.round((targetW * traced.height) / Math.max(1, traced.width));
    const pngBytes = await svgStringToSpecSheetPngBytes(traced.svg, targetW, targetH);
    const stem = sanitizePdfStem(sourceName || "dittoh-vector");
    return [new File([pngBytes as BlobPart], `${stem}-vector.png`, { type: "image/png" })];
  }, [sourceName, traced]);

  const handleExportSpecPdf = useCallback(
    async (prefs: SpecSheetExportSelection) => {
      if (!traced) return;
      setIsPressingPdf(true);
      try {
        const pngBytes = await svgStringToSpecSheetPngBytes(
          traced.svg,
          1800,
          Math.round((1800 * traced.height) / Math.max(1, traced.width))
        );
        const bytes = await downloadSpecSheetPdf(
          {
            ...prefs,
            plateCode: "CH 01 | PLATE SV",
            studioName: "Image-to-SVG Vectorizer & Path Tracer",
            title: `Vector Trace (${sourceName})`,
            subtitle: `${traced.paletteHex.length} quantized inks | ${traced.pathCount} SVG path layers | ${formatBytes(traced.byteSize)}`,
            pngBytes,
            meta: [
              { label: "Color Layers", value: `${traced.paletteHex.length} quantized inks` },
              { label: "Trace Grid", value: `${config.gridCols} cols` },
              { label: "Corner Smooth", value: `${config.roundnessPct}%` },
              { label: "SVG Payload", value: formatBytes(traced.byteSize) },
            ],
            swatches: traced.paletteHex.slice(0, 8).map((hex, i) => ({
              label: `Ink 0${i + 1}`,
              hex,
            })),
          },
          sanitizePdfStem(sourceName || "dittoh-vector")
        );
        setStatusMessage(
          `Pressed ${prefs.paper.toUpperCase()} vector proof spec sheet PDF (${formatBytes(bytes)}).`
        );
      } finally {
        setIsPressingPdf(false);
      }
    },
    [config.gridCols, config.roundnessPct, sourceName, traced]
  );

  return (
    <StudioShell
      toolId="image-vectorize"
      sectionLabel="Photo & Vector"
      sectionHref="/tools#image"
      title="Image-to-SVG Vectorizer & Path Tracer"
      description="Quantize photos, logos, and icons into crisp multi-layer Vector SVG paths locally in browser RAM with OP-1 detail dials, palette extraction, and Spec Sheet PDF export."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Trace Presets"
            presets={railItems}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
          />

          <Op1EncoderStrip
            heading="Vector Tracer Dials"
            dials={[
              {
                label: "COLORS",
                value: config.colorCount,
                min: 2,
                max: 12,
                step: 1,
                defaultValue: 5,
                channel: "orange",
                onChange: (v) => patchConfig({ colorCount: v }),
              },
              {
                label: "DETAIL",
                value: config.gridCols,
                min: 32,
                max: 144,
                step: 8,
                defaultValue: 96,
                channel: "blue",
                onChange: (v) => patchConfig({ gridCols: v }),
              },
              {
                label: "SMOOTH",
                value: config.roundnessPct,
                min: 0,
                max: 100,
                step: 5,
                defaultValue: 35,
                unit: "%",
                channel: "green",
                onChange: (v) => patchConfig({ roundnessPct: v }),
              },
              {
                label: "DESPKL",
                value: config.minRunPx,
                min: 1,
                max: 4,
                step: 1,
                defaultValue: 1,
                unit: "px",
                channel: "ochre",
                onChange: (v) => patchConfig({ minRunPx: v }),
              },
            ]}
          />

          <div className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4">
            <span className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
              Output Options
            </span>
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[var(--ink)]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.transparentBg}
                  onChange={(e) =>
                    patchConfig({ transparentBg: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--highlight)]"
                />
                <span>Drop background ink</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.strokeOutline}
                  onChange={(e) =>
                    patchConfig({ strokeOutline: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--highlight)]"
                />
                <span>Outline plotter mode</span>
              </label>
            </div>

            {traced && traced.paletteHex.length > 0 && (
              <div className="space-y-1.5 border-t border-[var(--rule)] pt-3">
                <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  Extracted Vector Inks ({traced.paletteHex.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {traced.paletteHex.map((hex) => (
                    <span
                      key={hex}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-[10.5px] uppercase text-[var(--ink)]"
                    >
                      <span
                        data-theme-preserve="true"
                        className="h-3 w-3 rounded-[3px] border border-[var(--rule-strong)]"
                        style={{ backgroundColor: hex }}
                      />
                      {hex}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <PdfDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            label={`Active image: ${sourceName}`}
            hint="Drop a logo, icon, or photo to trace into editable SVG paths"
            buttonLabel="Choose Image"
            onFiles={(files) => {
              if (files[0]) void loadImageFile(files[0]);
            }}
          />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7">
          <StudioPlateFrame
            plateCode="CH 01 · PLATE SV"
            title="Live Vector SVG Trace"
            channel="orange"
            hint="Pure median-cut palette & merged vector paths · 0 KB uploaded"
            readout={
              traced
                ? `${traced.paletteHex.length} INKS · ${traced.pathCount} PATHS · ${formatBytes(traced.byteSize)}`
                : "Tracing..."
            }
            topActions={
              <SpecSheetExportControl
                busy={isPressingPdf}
                label="Vector Spec PDF"
                onExport={handleExportSpecPdf}
              />
            }
            footer={
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <BottomExportDock
                    primaryLabel="Download Vector SVG"
                    onDownload={handleDownloadSvg}
                    downloadDisabled={!traced}
                    onCopy={handleCopySvg}
                    copyLabel="Copy SVG"
                    copied={copiedSvg}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="image-vectorize"
                    handoffTargets={handoffTargets}
                  />
                  <button
                    type="button"
                    disabled={!traced || isExportingPng}
                    onClick={() => void handleDownloadPng()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
                  >
                    {isExportingPng ? "Rendering..." : `Export ${exportQuality} PNG`}
                  </button>
                </div>
                <p
                  role="status"
                  className="text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
                >
                  {statusMessage}
                </p>
              </div>
            }
          >
            <div className="flex min-h-[380px] items-center justify-center overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--subtle)] p-4">
              {traced ? (
                <div className="mx-auto w-full max-w-[620px]">
                  <svg
                    viewBox={`0 0 ${traced.width} ${traced.height}`}
                    shapeRendering="geometricPrecision"
                    role="img"
                    aria-label={`Vector SVG trace of ${sourceName}`}
                    data-theme-preserve="true"
                    className="h-auto w-full rounded-[2px] border border-[var(--rule)]"
                  >
                    {traced.bgHex && (
                      <rect
                        width={traced.width}
                        height={traced.height}
                        fill={traced.bgHex}
                      />
                    )}
                    {traced.layers.map((layer, idx) => (
                      <path
                        key={`${layer.hex}-${idx}`}
                        fill={layer.hex}
                        stroke={traced.strokeOutline ? layer.hex : undefined}
                        strokeWidth={traced.strokeOutline ? 1.2 : undefined}
                        fillOpacity={traced.strokeOutline ? 0.16 : undefined}
                        d={layer.d}
                      />
                    ))}
                  </svg>
                </div>
              ) : (
                <span className="font-mono text-xs text-[var(--muted-ink)]">
                  Tracing vector geometry...
                </span>
              )}
            </div>
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
