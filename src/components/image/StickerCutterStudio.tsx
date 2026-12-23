"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { StickerControls } from "@/components/image/StickerControls";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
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
import {
  DEFAULT_ENABLED_RAW_FORMATS,
  DEFAULT_MAX_IMAGE_SIZE_MB,
} from "@/lib/constants";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  applyStickerPreset,
  getStickerPresetById,
  resolveInitialStickerPreset,
  toStickerVisualRailItems,
} from "@/lib/image/sticker-presets";
import {
  buildDieCutLayerAsync,
  computeStickerWorkSize,
  getDieCutLayerCacheKey,
  renderStickerToCanvas,
  renderStickerToCanvasAsync,
} from "@/lib/image/sticker-renderer";
import { PixelWorkerClient } from "@/lib/wasm/pixel-worker-client";
import { runBatchImageZip } from "@/lib/image/batch-zip-export";
import {
  DEFAULT_STICKER_CONFIG,
  sanitizeStickerConfig,
  type StickerConfig,
} from "@/lib/image/sticker-types";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
  qualityTierToMaxEdge,
  recordAnimatedCanvasVideo,
} from "@/lib/media/canvas-export";
import { LocalWorkerProcessor } from "@/lib/media/local-processor";
import {
  decodeImageBitmapResilient,
  isLikelyImageFile,
} from "@/lib/media/safe-bitmap";
import { createDemoStickerCanvas } from "@/lib/media/sample-canvas";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { DITTOH_EXT_CUSTOM_EVENT } from "@/lib/tools/extension-bridge";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

function drawBitmapToCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(1, bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(bitmap, 0, 0, w, h);
  }
  return canvas;
}

export function StickerCutterStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialStickerPreset(searchParams.get("preset")),
    [searchParams]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const processorRef = useRef<LocalWorkerProcessor | null>(null);
  const pixelWorkerRef = useRef<PixelWorkerClient | null>(null);
  const dieCutCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const previewEpochRef = useRef<number>(0);

  const getPixelWorker = useCallback((): PixelWorkerClient => {
    if (!pixelWorkerRef.current) {
      pixelWorkerRef.current = new PixelWorkerClient();
    }
    return pixelWorkerRef.current;
  }, []);

  const clearDieCutCache = useCallback(() => {
    if (dieCutCacheRef.current) {
      dieCutCacheRef.current.canvas.width = 0;
      dieCutCacheRef.current.canvas.height = 0;
      dieCutCacheRef.current = null;
    }
  }, []);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<StickerConfig>(() =>
    applyStickerPreset(DEFAULT_STICKER_CONFIG, initialPreset)
  );
  const railPresets = useMemo(() => toStickerVisualRailItems(), []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getStickerPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig((prev) => applyStickerPreset(prev, preset));
  }, []);
  const [sourceName, setSourceName] = useState<string>("dittoh-op1-sticker.png");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false);
  const [sourceEpoch, setSourceEpoch] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isPressingPdf, setIsPressingPdf] = useState<boolean>(false);
  const [isBatching, setIsBatching] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [copiedPng, setCopiedPng] = useState<boolean>(false);
  const [handoffFiles, setHandoffFiles] = useState<File[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Loaded OP-1 starter sticker. Drop any photo or PNG to cut your own."
  );

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["design-mockup", "image-halftone", "pdf-from-image", "ascii-photo"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const buildTransparentExportCanvas = useCallback(
    async (tier: ExportQualityTier): Promise<HTMLCanvasElement | null> => {
      const source = sourceCanvasRef.current;
      if (!source) return null;
      const out = document.createElement("canvas");
      const baseSize = Math.min(1440, qualityTierToMaxEdge(tier));
      await renderStickerToCanvasAsync(
        out,
        source,
        config,
        {
          includeBackdrop: false,
          outputSizePx: baseSize,
        },
        getPixelWorker()
      );
      return out;
    },
    [config, getPixelWorker]
  );

  const handleDownloadPng = useCallback(async () => {
    setIsExporting(true);
    try {
      const canvas = await buildTransparentExportCanvas(exportQuality);
      if (!canvas) return;
      const blob = await canvasToPngBlob(canvas, exportQuality);
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) return;
      const stem = sanitizePdfStem(sourceName);
      const outName = `${stem}-${config.mode}-${exportQuality.toLowerCase()}.png`;
      triggerBlobDownload(blob, outName);
      setHandoffFiles([new File([blob], outName, { type: "image/png" })]);
      setStatusMessage(
        `Saved transparent ${exportQuality} PNG (${formatBytes(blob.size)}).`
      );
    } finally {
      setIsExporting(false);
    }
  }, [buildTransparentExportCanvas, config.mode, exportQuality, sourceName]);

  const handleCopyPng = useCallback(async () => {
    const canvas = await buildTransparentExportCanvas("HD");
    if (!canvas) return;
    const ok = await copyCanvasToClipboard(canvas);
    canvas.width = 0;
    canvas.height = 0;
    if (ok) {
      setCopiedPng(true);
      setStatusMessage("Copied transparent sticker PNG to clipboard.");
      window.setTimeout(() => setCopiedPng(false), 1800);
    } else {
      setStatusMessage("Clipboard image write unavailable in this browser.");
    }
  }, [buildTransparentExportCanvas]);

  const handleRecordDropVideo = useCallback(async () => {
    const source = sourceCanvasRef.current;
    if (!source || isRecording) return;
    setIsRecording(true);
    setStatusMessage("Recording 2.2s animated sticker drop clip (WebM)...");
    const recCanvas = document.createElement("canvas");
    let recDieCutLayer: HTMLCanvasElement | null = null;
    try {
      if (config.mode === "die-cut") {
        const { workSize } = computeStickerWorkSize(config, 720);
        recDieCutLayer = await buildDieCutLayerAsync(
          source,
          workSize,
          config,
          getPixelWorker()
        );
      }
      const { blob } = await recordAnimatedCanvasVideo({
        canvas: recCanvas,
        durationMs: 2200,
        fps: 30,
        renderFrame: (progress01) => {
          renderStickerToCanvas(recCanvas, source, config, {
            includeBackdrop: true,
            outputSizePx: 720,
            animationPhase01: progress01,
            precomputedBaseLayer: recDieCutLayer,
          });
        },
      });
      const stem = sanitizePdfStem(sourceName);
      const outName = `${stem}-sticker-drop.webm`;
      triggerBlobDownload(blob, outName);
      setStatusMessage(
        `Saved animated WebM sticker clip (${formatBytes(blob.size)}).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record WebM clip."
      );
    } finally {
      if (recDieCutLayer) {
        recDieCutLayer.width = 0;
        recDieCutLayer.height = 0;
      }
      recCanvas.width = 0;
      recCanvas.height = 0;
      setIsRecording(false);
    }
  }, [config, getPixelWorker, isRecording, sourceName]);

  useEffect(() => {
    return () => {
      processorRef.current?.dispose();
      processorRef.current = null;
      pixelWorkerRef.current?.dispose();
      pixelWorkerRef.current = null;
      clearDieCutCache();
    };
  }, [clearDieCutCache]);

  const handleRemoveBackground = useCallback(async () => {
    if (!uploadedFile || isRemovingBg) {
      return;
    }
    setIsRemovingBg(true);
    setStatusMessage("Running local U-2-Net AI cutout on your device...");
    try {
      if (!processorRef.current) {
        processorRef.current = new LocalWorkerProcessor();
      }
      const decoded = await processorRef.current.decodeFile(
        uploadedFile,
        {
          maxImageSizeMb: DEFAULT_MAX_IMAGE_SIZE_MB,
          enabledRawFormats: DEFAULT_ENABLED_RAW_FORMATS,
        },
        {
          onProgress: (p) => setStatusMessage(p.message),
        }
      );
      const cutout = await processorRef.current.removeBackground(decoded, {
        onProgress: (p) => setStatusMessage(p.message),
      });
      const canvas = document.createElement("canvas");
      canvas.width = cutout.width;
      canvas.height = cutout.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.putImageData(
          new ImageData(
            new Uint8ClampedArray(cutout.foregroundRgba),
            cutout.width,
            cutout.height
          ),
          0,
          0
        );
      }
      sourceCanvasRef.current = canvas;
      setSourceEpoch((prev) => prev + 1);
      setStatusMessage(
        `AI cutout ready in ${Math.round(cutout.inferenceMs)}ms. Vinyl border wrapped automatically.`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Local AI cutout failed on this image."
      );
    } finally {
      setIsRemovingBg(false);
    }
  }, [isRemovingBg, uploadedFile]);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    const source = sourceCanvasRef.current;
    if (!source) return [];
    const out = document.createElement("canvas");
    try {
      await renderStickerToCanvasAsync(
        out,
        source,
        config,
        {
          includeBackdrop: false,
          outputSizePx: 1600,
        },
        getPixelWorker()
      );
      const blob = await canvasToPngBlob(out, "2K");
      if (!blob) return [];
      const stem = sanitizePdfStem(sourceName || "dittoh-sticker");
      return [new File([blob], `${stem}-sticker.png`, { type: "image/png" })];
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config, getPixelWorker, sourceName]);

  const handleBatchCutZip = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setIsBatching(true);
      try {
        const result = await runBatchImageZip(
          Array.from(fileList),
          `sticker-${config.mode}`,
          async (file) => {
            const bitmap = await decodeImageBitmapResilient(file, {
              maxDimension: 2048,
              fileName: file.name,
            });
            const srcCanvas = drawBitmapToCanvas(bitmap);
            bitmap.close();
            const outCanvas = document.createElement("canvas");
            try {
              await renderStickerToCanvasAsync(
                outCanvas,
                srcCanvas,
                config,
                {
                  includeBackdrop: false,
                  outputSizePx: qualityTierToMaxEdge(exportQuality),
                },
                getPixelWorker()
              );
              return await canvasToPngBlob(outCanvas, exportQuality);
            } finally {
              srcCanvas.width = 0;
              srcCanvas.height = 0;
              outCanvas.width = 0;
              outCanvas.height = 0;
            }
          },
          (prog) => {
            setStatusMessage(
              `Batch cutting ${prog.completed}/${prog.total}: ${prog.currentName}`
            );
          }
        );
        triggerBlobDownload(result.zipBlob, `dittoh-stickers-${config.mode}.zip`);
        setStatusMessage(
          `Packed ${result.processedCount} cut stickers into ZIP (${formatBytes(result.zipBlob.size)}).`
        );
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Batch sticker export failed."
        );
      } finally {
        setIsBatching(false);
      }
    },
    [config, exportQuality, getPixelWorker]
  );

  const handleExportSpecPdf = useCallback(
    async (prefs: SpecSheetExportSelection) => {
      const source = sourceCanvasRef.current;
      if (!source) return;
      setIsPressingPdf(true);
      const out = document.createElement("canvas");
      try {
        await renderStickerToCanvasAsync(
          out,
          source,
          config,
          {
            includeBackdrop: true,
            outputSizePx: 1400,
          },
          getPixelWorker()
        );
        const pngBytes = await canvasToSpecSheetPngBytes(out);
        const bytes = await downloadSpecSheetPdf(
          {
            ...prefs,
            plateCode: `CH 01 | ${config.mode.toUpperCase()}`,
            studioName: "Sticker & Stamp Cutter Lab",
            title: `Die-Cut Proof Sheet (${sourceName})`,
            subtitle: `Border ${config.borderWidthPx}px | Peel ${config.peelAmount}% | Finish ${config.finish}`,
            pngBytes,
            meta: [
              { label: "Cut Mode", value: config.mode.toUpperCase() },
              { label: "Vinyl Border", value: `${config.borderWidthPx}px (${config.borderHex})` },
              { label: "Surface Finish", value: config.finish.toUpperCase() },
              { label: "Peel / Rotation", value: `${config.peelAmount}% / ${config.rotationDeg} deg` },
              { label: "Drop Shadow", value: `${config.shadowBlur}px blur` },
              { label: "Source Asset", value: sourceName },
            ],
            swatches: [
              { label: "Border", hex: config.borderHex },
              { label: "Inner Trim", hex: config.innerBorderHex },
              { label: "Paper", hex: "#f7f2ea" },
            ],
          },
          sanitizePdfStem(sourceName || "dittoh-sticker")
        );
        setStatusMessage(
          `Pressed ${prefs.paper.toUpperCase()} die-cut sticker proof PDF (${formatBytes(bytes)}).`
        );
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Could not press sticker proof PDF."
        );
      } finally {
        out.width = 0;
        out.height = 0;
        setIsPressingPdf(false);
      }
    },
    [config, getPixelWorker, sourceName]
  );

  const patchConfig = useCallback((partial: Partial<StickerConfig>) => {
    setConfig((prev) => sanitizeStickerConfig({ ...prev, ...partial }));
  }, []);

  const resetToStarter = useCallback(() => {
    sourceCanvasRef.current = createDemoStickerCanvas(680);
    setSourceName("dittoh-op1-sticker.png");
    setUploadedFile(null);
    setSourceEpoch((prev) => prev + 1);
    setStatusMessage(
      "Loaded OP-1 starter sticker. Drop any photo or PNG to cut your own."
    );
  }, []);

  const loadImageFile = useCallback(async (file: File) => {
    if (!isLikelyImageFile(file)) {
      setStatusMessage("Choose a PNG, JPG, WebP, or AVIF image file.");
      return;
    }
    try {
      const bitmap = await decodeImageBitmapResilient(file, {
        maxDimension: 2048,
        fileName: file.name,
      });
      sourceCanvasRef.current = drawBitmapToCanvas(bitmap);
      bitmap.close();
      setSourceName(file.name);
      setUploadedFile(file);
      setSourceEpoch((prev) => prev + 1);
      setStatusMessage(
        `Loaded ${file.name}. Adjust die-cut border or run 1-click AI cutout.`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Could not decode that image file in this browser."
      );
    }
  }, []);

  // Zero-blank-canvas starter or incoming handoff file on mount
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const staged = consumeHandoffFiles("image-sticker");
      if (staged.length > 0 && staged[0]) {
        void loadImageFile(staged[0]);
        return;
      }
      if (!sourceCanvasRef.current) {
        resetToStarter();
      }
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
  }, [loadImageFile, resetToStarter]);

  // Global clipboard paste support
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            void loadImageFile(
              new File([blob], "pasted-sticker.png", { type: blob.type })
            );
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [loadImageFile]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const source = sourceCanvasRef.current;
    if (!canvas || !source) {
      return;
    }

    const epoch = ++previewEpochRef.current;
    let cancelled = false;
    let rafId = 0;

    const startPreview = async () => {
      let cachedLayer: HTMLCanvasElement | null = null;
      if (config.mode === "die-cut") {
        const { workSize } = computeStickerWorkSize(config, 880);
        const cacheKey = getDieCutLayerCacheKey(sourceEpoch, workSize, config);
        if (dieCutCacheRef.current?.key === cacheKey) {
          cachedLayer = dieCutCacheRef.current.canvas;
        } else {
          const built = await buildDieCutLayerAsync(
            source,
            workSize,
            config,
            getPixelWorker()
          );
          if (cancelled || previewEpochRef.current !== epoch) {
            built.width = 0;
            built.height = 0;
            return;
          }
          clearDieCutCache();
          dieCutCacheRef.current = { key: cacheKey, canvas: built };
          cachedLayer = built;
        }
      }

      if (cancelled || previewEpochRef.current !== epoch) {
        return;
      }

      if (!isAnimating) {
        renderStickerToCanvas(canvas, source, config, {
          includeBackdrop: true,
          outputSizePx: 880,
          precomputedBaseLayer: cachedLayer,
        });
        return;
      }

      const start = performance.now();
      const duration = 1800;

      const tick = (now: number) => {
        if (cancelled) {
          return;
        }
        const elapsed = now - start;
        const phase01 = (elapsed % duration) / duration;
        renderStickerToCanvas(canvas, source, config, {
          includeBackdrop: true,
          outputSizePx: 880,
          animationPhase01: phase01,
          precomputedBaseLayer: cachedLayer,
        });
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    };

    void startPreview().catch(() => {
      // Ignore renders superseded during rapid dial drags or unmount.
    });

    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [clearDieCutCache, config, getPixelWorker, isAnimating, sourceEpoch]);

  return (
    <StudioShell
      toolId="image-sticker"
      sectionLabel="Image & Cutout"
      sectionHref="/tools#image"
      title="Sticker & Stamp Cutter Lab"
      description="Wrap any cutout or photo in smooth anti-aliased vinyl borders, perforated stamp teeth, holographic foil, and peel lift without uploading a byte."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Sticker & Stamp Presets"
            presets={railPresets}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
            scrollable
          />
          <Op1EncoderStrip
            heading="Cutter Encoders"
            dials={[
              {
                label: "BORDER",
                channel: "orange",
                value: config.borderWidthPx,
                min: 0,
                max: 64,
                step: 2,
                defaultValue: DEFAULT_STICKER_CONFIG.borderWidthPx,
                unit: "px",
                onChange: (next) => patchConfig({ borderWidthPx: next }),
              },
              {
                label: "ROTATE",
                channel: "blue",
                value: config.rotationDeg,
                min: -25,
                max: 25,
                step: 1,
                defaultValue: DEFAULT_STICKER_CONFIG.rotationDeg,
                unit: "d",
                onChange: (next) => patchConfig({ rotationDeg: next }),
              },
              {
                label: "SHADOW",
                channel: "green",
                value: config.shadowBlur,
                min: 0,
                max: 60,
                step: 2,
                defaultValue: DEFAULT_STICKER_CONFIG.shadowBlur,
                unit: "px",
                onChange: (next) => patchConfig({ shadowBlur: next }),
              },
              {
                label: "PEEL",
                channel: "ochre",
                value: config.peelAmount,
                min: 0,
                max: 100,
                step: 2,
                defaultValue: DEFAULT_STICKER_CONFIG.peelAmount,
                unit: "%",
                onChange: (next) => patchConfig({ peelAmount: next }),
              },
            ]}
          />
          <StickerControls config={config} onPatch={patchConfig} />
        </div>

        <div className="space-y-4 lg:col-span-7">
          <StudioPlateFrame
            plateCode="CH 01 · PLATE ST"
            title={`${sourceName} (${config.mode})`}
            channel="orange"
            hint="Drop photo or paste clipboard · Local vinyl die-cut"
            readout={`BORDER ${config.borderWidthPx}px · PEEL ${config.peelAmount}% · ${config.finish.toUpperCase()}`}
            dragging={isDragging}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) {
                void loadImageFile(file);
              }
            }}
            topActions={
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                >
                  Upload Image
                </button>
                <button
                  type="button"
                  disabled={isBatching}
                  onClick={() => batchInputRef.current?.click()}
                  className="dittoh-btn rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 font-mono text-[10.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:opacity-50"
                >
                  {isBatching ? "Batching ZIP..." : "Batch Cut ZIP"}
                </button>
                {uploadedFile && (
                  <>
                    <button
                      type="button"
                      disabled={isRemovingBg}
                      onClick={() => void handleRemoveBackground()}
                      className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-3 py-1 font-sans text-xs font-semibold text-[var(--highlight)] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {isRemovingBg ? "Cutting out..." : "AI Remove BG"}
                    </button>
                    <button
                      type="button"
                      onClick={resetToStarter}
                      className="dittoh-btn rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 font-mono text-[10.5px] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    >
                      Use Starter
                    </button>
                  </>
                )}
                <SpecSheetExportControl
                  busy={isPressingPdf}
                  label="Proof PDF"
                  onExport={handleExportSpecPdf}
                />
              </>
            }
            footer={
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <BottomExportDock
                    primaryLabel={`Download ${exportQuality} PNG`}
                    onDownload={handleDownloadPng}
                    downloading={isExporting}
                    onCopy={handleCopyPng}
                    copyLabel="Copy PNG"
                    copied={copiedPng}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    handoffFiles={handoffFiles}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="image-sticker"
                    handoffTargets={handoffTargets}
                  />
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => void handleRecordDropVideo()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:opacity-50"
                  >
                    {isRecording ? "Recording..." : "Export WebM"}
                  </button>
                </div>

                <p className="text-center font-mono text-[11px] text-[var(--muted-ink)]">
                  {statusMessage}
                </p>
              </div>
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void loadImageFile(file);
                }
                e.currentTarget.value = "";
              }}
            />
            <input
              ref={batchInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={(e) => {
                void handleBatchCutZip(e.target.files);
                e.currentTarget.value = "";
              }}
            />

            <div className="relative mx-auto flex aspect-square max-w-[560px] items-center justify-center overflow-hidden rounded-[4px] border border-[var(--rule)]">
              <canvas
                ref={previewCanvasRef}
                className="h-full w-full object-contain"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <AnimateReplayPill
                  playing={isAnimating}
                  onToggle={() => setIsAnimating((prev) => !prev)}
                  idleLabel="Animate Drop"
                  playingLabel="Wobbling"
                />
              </div>
            </div>
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
