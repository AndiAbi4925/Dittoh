"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  canvasToSpecSheetPngBytes,
  downloadSpecSheetPdf,
} from "@/lib/export/spec-sheet-canvas";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
} from "@/lib/media/canvas-export";
import { runBatchImageZip } from "@/lib/image/batch-zip-export";
import {
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import { PixelWorkerClient } from "@/lib/wasm/pixel-worker-client";
import {
  PRINT_FX_VISUAL_PRESETS,
  getPrintFxPresetById,
  toPrintFxVisualRailItems,
} from "@/lib/media/halftone-presets";
import { createEditorialStillLifePixels } from "@/lib/media/sample-canvas";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { DITTOH_EXT_CUSTOM_EVENT } from "@/lib/tools/extension-bridge";
import { getToolById } from "@/lib/tools/registry";

const INITIAL_PRESET = PRINT_FX_VISUAL_PRESETS[0]!;

export function HalftonePrintStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(() => {
    const raw = searchParams.get("preset")?.trim().toLowerCase();
    return (raw ? getPrintFxPresetById(raw) : undefined) ?? INITIAL_PRESET;
  }, [searchParams]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const pixelWorkerRef = useRef<PixelWorkerClient | null>(null);
  const renderEpochRef = useRef<number>(0);

  const getPixelWorker = (): PixelWorkerClient => {
    if (!pixelWorkerRef.current) {
      pixelWorkerRef.current = new PixelWorkerClient();
    }
    return pixelWorkerRef.current;
  };
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePixels, setSourcePixels] = useState<{
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
  } | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [options, setOptions] = useState<PrintFxOptions>({
    ...initialPreset.options,
  });
  const [exportedFile, setExportedFile] = useState<File | null>(null);
  const [quality, setQuality] = useState<ExportQualityTier>("4K");
  const [exporting, setExporting] = useState(false);
  const [pressingPdf, setPressingPdf] = useState(false);
  const [batchStatus, setBatchStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const railItems = useMemo(() => toPrintFxVisualRailItems(), []);

  const handleExportRisoSpecPdf = async (prefs: SpecSheetExportSelection) => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    setPressingPdf(true);
    try {
      const pngBytes = await canvasToSpecSheetPngBytes(canvas);
      await downloadSpecSheetPdf(
        {
          ...prefs,
          plateCode: `CH 01 | ${options.mode.toUpperCase()}`,
          studioName: "Halftone, Pixel Art & Risograph Lab",
          title: sourceFile
            ? `${sanitizePdfStem(sourceFile.name)} Riso Proof`
            : "Risograph Print Proof",
          subtitle: `${sourcePixels.width}x${sourcePixels.height} | Pitch ${options.cellSize}px | Angle ${options.dotAngleDeg ?? 45} deg`,
          pngBytes,
          meta: [
            { label: "Print Mode", value: options.mode.toUpperCase() },
            { label: "Cell Pitch", value: `${options.cellSize}px` },
            { label: "Dot Angle", value: `${options.dotAngleDeg ?? 45} deg` },
            { label: "Misalignment", value: `${options.misalignPx}px / Grain ${options.grainAmount}` },
          ],
          swatches: [
            { label: "Ink 01", hex: options.inkPrimaryHex },
            { label: "Ink 02", hex: options.inkSecondaryHex },
            { label: "Paper", hex: options.paperHex },
          ],
        },
        sourceFile ? sanitizePdfStem(sourceFile.name) : "dittoh-risograph"
      );
    } finally {
      setPressingPdf(false);
    }
  };

  const handleBatchRisoZip = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBatchStatus("Starting batch risograph pass...");
    try {
      const result = await runBatchImageZip(
        Array.from(fileList),
        options.mode,
        async (file) => {
          const bitmap = await decodeImageBitmapResilient(file, {
            maxDimension: 1600,
            fileName: file.name,
          });
          const maxDim = 1200;
          const scale = Math.min(1, maxDim / Math.max(1, bitmap.width, bitmap.height));
          const w = Math.max(1, Math.round(bitmap.width * scale));
          const h = Math.max(1, Math.round(bitmap.height * scale));
          const temp = document.createElement("canvas");
          temp.width = w;
          temp.height = h;
          try {
            const ctx = temp.getContext("2d");
            if (!ctx) return null;
            ctx.drawImage(bitmap, 0, 0, w, h);
            const raw = ctx.getImageData(0, 0, w, h);
            const { rgba: styled } = await getPixelWorker().renderPrintFx(
              raw.data,
              w,
              h,
              options
            );
            ctx.putImageData(
              new ImageData(new Uint8ClampedArray(styled), w, h),
              0,
              0
            );
            return await canvasToPngBlob(temp, quality);
          } finally {
            bitmap.close();
            temp.width = 0;
            temp.height = 0;
          }
        },
        (prog) => {
          setBatchStatus(`Batch ${prog.completed}/${prog.total}: ${prog.currentName}`);
        }
      );
      triggerBlobDownload(result.zipBlob, `dittoh-${options.mode}-batch.zip`);
      setBatchStatus(
        `Packed ${result.processedCount} prints into ZIP locally.`
      );
    } catch (err) {
      setBatchStatus(
        err instanceof Error ? err.message : "Batch print export failed."
      );
    }
  };

  const handlePrepareHandoff = async (): Promise<File[]> => {
    const canvas = canvasRef.current;
    if (!canvas) return [];
    const blob = await canvasToPngBlob(canvas, "2K");
    if (!blob) return [];
    const stem = sanitizePdfStem(sourceFile?.name ?? "dittoh-risograph");
    return [new File([blob], `${stem}-${options.mode}.png`, { type: "image/png" })];
  };

  const applyVisualPreset = (id: string) => {
    const found = getPrintFxPresetById(id);
    if (!found) return;
    setSelectedPresetId(found.id);
    setOptions({ ...found.options });
  };

  const loadPhoto = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setSourceFile(first);
    setExportedFile(null);

    let bm: ImageBitmap;
    try {
      bm = await decodeImageBitmapResilient(first, {
        maxDimension: 1600,
        fileName: first.name,
      });
    } catch (err) {
      setBatchStatus(
        err instanceof Error ? err.message : `Could not decode ${first.name}.`
      );
      return;
    }
    const maxEdge = 1080;
    const scale = Math.min(1, maxEdge / Math.max(bm.width, bm.height));
    const w = Math.max(1, Math.round(bm.width * scale));
    const h = Math.max(1, Math.round(bm.height * scale));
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
    setSourcePixels({
      rgba: new Uint8ClampedArray(imgData.data),
      width: w,
      height: h,
    });
  };

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const presetParam = new URLSearchParams(window.location.search).get(
        "preset"
      );
      if (presetParam) {
        const match = getPrintFxPresetById(presetParam);
        if (match) {
          setSelectedPresetId(match.id);
          setOptions({ ...match.options });
        }
      }

      const staged = consumeHandoffFiles("image-halftone");
      if (staged.length > 0) {
        void loadPhoto(staged);
        return;
      }

      setSourcePixels((prev) => prev ?? createEditorialStillLifePixels(720, 540));
    });
    const onExtCapture = (event: Event) => {
      const detail = (event as CustomEvent<{ file?: File }>).detail;
      if (detail?.file) {
        void loadPhoto([detail.file]);
      }
    };
    window.addEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
      pixelWorkerRef.current?.dispose();
      pixelWorkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;

    const epoch = ++renderEpochRef.current;
    let cancelled = false;

    void getPixelWorker()
      .renderPrintFx(
        sourcePixels.rgba,
        sourcePixels.width,
        sourcePixels.height,
        options
      )
      .then(({ rgba: rendered }) => {
        if (cancelled || renderEpochRef.current !== epoch) {
          return;
        }
        const activeCanvas = canvasRef.current;
        if (!activeCanvas) {
          return;
        }
        if (
          activeCanvas.width !== sourcePixels.width ||
          activeCanvas.height !== sourcePixels.height
        ) {
          activeCanvas.width = sourcePixels.width;
          activeCanvas.height = sourcePixels.height;
        }
        const ctx = activeCanvas.getContext("2d");
        if (!ctx) {
          return;
        }
        ctx.putImageData(
          new ImageData(
            new Uint8ClampedArray(rendered),
            sourcePixels.width,
            sourcePixels.height
          ),
          0,
          0
        );
      })
      .catch(() => {
        // Ignore superseded renders cancelled on unmount.
      });

    return () => {
      cancelled = true;
    };
  }, [sourcePixels, options]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas, quality, options.mode === "bayer-dither" || options.mode === "atkinson");
      if (!blob) return;
      const stem = sanitizePdfStem(sourceFile?.name ?? "dittoh-print-fx", "dittoh");
      const name = `${stem}-${options.mode}-${quality.toLowerCase()}.png`;
      triggerBlobDownload(blob, name);
      setExportedFile(new File([blob], name, { type: "image/png" }));
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    const ok = await copyCanvasToClipboard(canvas, quality);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handoffTargets = ["image-compress", "pdf-from-image", "print-zine"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="image-halftone"
      sectionLabel="Image & Print FX"
      sectionHref="/tools"
      title="Halftone, Dither & Risograph Print FX"
      description="Transform photos into angled Dot Halftone screens, 2-Ink Risograph plates, Bayer dithers, 1-bit Atkinson art, or ink stipple prints locally."
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Controls chassis */}
        <div className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-4 lg:col-span-3">
          <div className="space-y-2">
            <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Print FX Engine
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "risograph", label: "Risograph" },
                  { id: "halftone", label: "Halftone" },
                  { id: "bayer-dither", label: "Bayer 4x4" },
                  { id: "atkinson", label: "Atkinson" },
                  { id: "stipple", label: "Stipple Ink" },
                ] as Array<{ id: PrintFxMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={options.mode === m.id}
                  onClick={() => setOptions((prev) => ({ ...prev, mode: m.id }))}
                  className={`rounded-[2px] border py-2 font-mono text-[11px] transition-colors ${
                    options.mode === m.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-[var(--rule)] pt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted-ink)]">
            <label className="flex flex-col gap-1">
              <span>Ink 1</span>
              <input
                type="color"
                value={options.inkPrimaryHex}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    inkPrimaryHex: e.target.value,
                  }))
                }
                className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>Ink 2</span>
              <input
                type="color"
                value={options.inkSecondaryHex}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    inkSecondaryHex: e.target.value,
                  }))
                }
                className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>Paper</span>
              <input
                type="color"
                value={options.paperHex}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, paperHex: e.target.value }))
                }
                className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
              />
            </label>
          </div>

          <div className="space-y-3 border-t border-[var(--rule)] pt-3 font-mono text-xs">
            <Op1EncoderStrip
              heading="OP-1 Print Dials"
              compact
              dials={[
                {
                  label: "PITCH",
                  value: options.cellSize,
                  min: 3,
                  max: 24,
                  step: 1,
                  defaultValue: 8,
                  unit: "px",
                  channel: "orange",
                  onChange: (next) =>
                    setOptions((prev) => ({ ...prev, cellSize: next })),
                },
                {
                  label: "ANGLE",
                  value: options.dotAngleDeg ?? 45,
                  min: 0,
                  max: 90,
                  step: 5,
                  defaultValue: 45,
                  unit: "d",
                  channel: "blue",
                  onChange: (next) =>
                    setOptions((prev) => ({ ...prev, dotAngleDeg: next })),
                },
                {
                  label: "GRAIN",
                  value: options.grainAmount,
                  min: 0,
                  max: 40,
                  step: 2,
                  defaultValue: 12,
                  channel: "green",
                  onChange: (next) =>
                    setOptions((prev) => ({ ...prev, grainAmount: next })),
                },
                {
                  label: "SHIFT",
                  value: options.misalignPx,
                  min: 0,
                  max: 8,
                  step: 1,
                  defaultValue: 2,
                  unit: "px",
                  channel: "ochre",
                  onChange: (next) =>
                    setOptions((prev) => ({ ...prev, misalignPx: next })),
                },
              ]}
            />

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <label htmlFor="fx-contrast">Contrast</label>
                <span>{options.contrast}</span>
              </div>
              <input
                id="fx-contrast"
                type="range"
                min={-30}
                max={45}
                value={options.contrast}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    contrast: Number(e.target.value),
                  }))
                }
                className="w-full accent-[var(--highlight)]"
              />
            </div>
          </div>
        </div>

        {/* Center: Live Artboard + Bottom Export Dock + Upload */}
        <div className="space-y-4 lg:col-span-6">
          <StudioPlateFrame
            plateCode="CH 01 · PLATE HF"
            title={sourceFile ? sourceFile.name : "Editorial Starter Canvas"}
            channel="orange"
            hint="Real-time local pixel & risograph separation"
            readout={
              sourcePixels
                ? `${sourcePixels.width}x${sourcePixels.height} · ${options.mode.toUpperCase()} · ${options.cellSize}px`
                : "Preparing..."
            }
            topActions={
              <>
                <button
                  type="button"
                  onClick={() => batchInputRef.current?.click()}
                  className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  Batch ZIP
                </button>
                <SpecSheetExportControl
                  busy={pressingPdf}
                  label="Riso Proof PDF"
                  onExport={handleExportRisoSpecPdf}
                />
              </>
            }
            footer={
              <div className="flex justify-center">
                <BottomExportDock
                  primaryLabel={`Download ${quality} PNG`}
                  onDownload={handleDownload}
                  downloading={exporting}
                  downloadDisabled={!sourcePixels}
                  onCopy={handleCopy}
                  copied={copied}
                  quality={quality}
                  onQualityChange={setQuality}
                  handoffFiles={exportedFile ? [exportedFile] : []}
                  onPrepareHandoff={handlePrepareHandoff}
                  sourceToolId="image-halftone"
                  handoffTargets={handoffTargets}
                />
              </div>
            }
          >
            <div className="flex min-h-[340px] items-center justify-center overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-2">
              <input
                ref={batchInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleBatchRisoZip(e.target.files);
                  e.currentTarget.value = "";
                }}
              />
              <canvas
                ref={canvasRef}
                data-theme-preserve="true"
                className="mx-auto max-h-[480px] max-w-full rounded-[4px]"
              />
            </div>
            {batchStatus && (
              <p
                role="status"
                className="mt-2 text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
              >
                {batchStatus}
              </p>
            )}
          </StudioPlateFrame>

          <PdfDropzone
            accept="image/png,image/jpeg,image/webp"
            label={
              sourceFile
                ? `Loaded: ${sourceFile.name}`
                : "Drop your own photo to replace the starter study"
            }
            hint="Real-time local pixel rendering with 18 print presets"
            buttonLabel={sourceFile ? "Replace Photo" : "Choose Photo"}
            onFiles={(files) => void loadPhoto(files)}
          />
        </div>

        {/* Right: 18-Preset Visual Rail */}
        <div className="lg:col-span-3">
          <VisualPresetRail
            title="Print Presets"
            presets={railItems}
            selectedId={selectedPresetId}
            onSelect={applyVisualPreset}
            scrollable
          />
        </div>
      </div>
    </StudioShell>
  );
}
