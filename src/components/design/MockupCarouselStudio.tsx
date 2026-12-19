"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  MOCKUP_FRAME_OPTIONS,
  MOCKUP_VISUAL_PRESETS,
  getMockupPresetById,
  toMockupVisualRailItems,
  type MockupAspectMode,
  type MockupBackdropMode,
  type MockupFrameMode,
} from "@/lib/design/mockup-presets";
import { renderMockupToCanvas } from "@/lib/design/mockup-renderer";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
} from "@/lib/media/canvas-export";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { createDemoScreenshotCanvas } from "@/lib/media/sample-canvas";
import {
  triggerBlobDownload,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  bundleFilesToZip,
  createPdfFromImageBuffers,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { DITTOH_EXT_CUSTOM_EVENT } from "@/lib/tools/extension-bridge";
import { getToolById } from "@/lib/tools/registry";

interface CarouselSlide {
  index: number;
  url: string;
  blob: Blob;
  bytes: Uint8Array;
  fileName: string;
}

const INITIAL_PRESET = MOCKUP_VISUAL_PRESETS[0]!;

export function MockupCarouselStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(() => {
    const raw = searchParams.get("preset")?.trim().toLowerCase();
    return (raw ? getMockupPresetById(raw) : undefined) ?? INITIAL_PRESET;
  }, [searchParams]);

  const [tab, setTab] = useState<"mockup" | "carousel">("mockup");

  // Mockup state (starts live with zero-blank-canvas starter screenshot)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const demoSourceRef = useRef<HTMLCanvasElement | null>(null);
  const [shotFile, setShotFile] = useState<File | null>(null);
  const [shotBitmap, setShotBitmap] = useState<ImageBitmap | null>(null);
  const [demoReady, setDemoReady] = useState(false);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [frame, setFrame] = useState<MockupFrameMode>(
    initialPreset.config.frame ?? "browser"
  );
  const [backdrop, setBackdrop] = useState<MockupBackdropMode>(
    initialPreset.config.backdrop ?? "grid"
  );
  const [aspect, setAspect] = useState<MockupAspectMode>(
    initialPreset.config.aspect ?? "16:9"
  );
  const [paddingPx, setPaddingPx] = useState(
    initialPreset.config.paddingPx ?? 72
  );
  const [shadowDepth, setShadowDepth] = useState(
    initialPreset.config.shadowDepth ?? 28
  );
  const [captionText, setCaptionText] = useState(
    initialPreset.config.captionText ?? "dittoh.vercel.app"
  );
  const [folderLabel, setFolderLabel] = useState(
    initialPreset.config.folderLabel ?? "Exports 4K"
  );
  const [quality, setQuality] = useState<ExportQualityTier>("4K");
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportedShot, setExportedShot] = useState<File | null>(null);

  // Carousel slicer state
  const [panoFile, setPanoFile] = useState<File | null>(null);
  const [slideCount, setSlideCount] = useState(3);
  const [slideRatio, setSlideRatio] = useState<"4:5" | "1:1">("4:5");
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [isSlicing, setIsSlicing] = useState(false);

  const railItems = useMemo(() => toMockupVisualRailItems(), []);

  const slidesRef = useRef<CarouselSlide[]>([]);
  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);

  useEffect(() => {
    return () => {
      shotBitmap?.close();
      for (const s of slidesRef.current) URL.revokeObjectURL(s.url);
    };
  }, [shotBitmap]);

  const loadScreenshot = useCallback(async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    try {
      const bm = await decodeImageBitmapResilient(first, {
        maxDimension: 2560,
        fileName: first.name,
      });
      setShotFile(first);
      setShotBitmap((prev) => {
        prev?.close();
        return bm;
      });
    } catch {
      // Ignore unreadable drops cleanly rather than crashing client state.
    }
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const staged = consumeHandoffFiles("design-mockup");
      if (staged.length > 0) {
        void loadScreenshot(staged);
        return;
      }
      if (!demoSourceRef.current) {
        demoSourceRef.current = createDemoScreenshotCanvas(1200, 760);
      }
      setDemoReady(true);
    });
    const onExtCapture = (event: Event) => {
      const detail = (event as CustomEvent<{ file?: File }>).detail;
      if (detail?.file) {
        void loadScreenshot([detail.file]);
      }
    };
    window.addEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(DITTOH_EXT_CUSTOM_EVENT, onExtCapture);
    };
  }, [loadScreenshot]);

  const applyPreset = (id: string) => {
    const found = getMockupPresetById(id);
    if (!found) return;
    setSelectedPresetId(found.id);
    if (found.config.frame) setFrame(found.config.frame);
    if (found.config.backdrop) setBackdrop(found.config.backdrop);
    if (found.config.aspect) setAspect(found.config.aspect);
    if (typeof found.config.paddingPx === "number") {
      setPaddingPx(found.config.paddingPx);
    }
    if (typeof found.config.shadowDepth === "number") {
      setShadowDepth(found.config.shadowDepth);
    }
    if (typeof found.config.captionText === "string") {
      setCaptionText(found.config.captionText);
    }
    if (typeof found.config.folderLabel === "string") {
      setFolderLabel(found.config.folderLabel);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const source = shotBitmap ?? demoSourceRef.current;
    if (!canvas || !source) return;

    renderMockupToCanvas(canvas, source, {
      frame,
      backdrop,
      aspect,
      paddingPx,
      shadowDepth,
      captionText,
      folderLabel,
    });
  }, [
    shotBitmap,
    demoReady,
    frame,
    backdrop,
    aspect,
    paddingPx,
    shadowDepth,
    captionText,
    folderLabel,
  ]);

  const handleDownloadMockup = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas, quality);
      if (!blob) return;
      const stem = sanitizePdfStem(shotFile?.name ?? "dittoh-mockup", "dittoh");
      const name = `${stem}-${frame}-${quality.toLowerCase()}.png`;
      triggerBlobDownload(blob, name);
      setExportedShot(new File([blob], name, { type: "image/png" }));
    } finally {
      setExporting(false);
    }
  };

  const handleCopyMockup = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ok = await copyCanvasToClipboard(canvas, quality);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handoffTargets = ["image-compress", "image-halftone", "pdf-from-image"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const slicePanorama = async (
    file: File,
    count: number,
    ratio: "4:5" | "1:1"
  ) => {
    setIsSlicing(true);
    for (const s of slidesRef.current) URL.revokeObjectURL(s.url);
    setSlides([]);

    try {
      const bm = await decodeImageBitmapResilient(file, {
        maxDimension: 4096,
        fileName: file.name,
      });
      const slideW = 1080;
      const slideH = ratio === "4:5" ? 1350 : 1080;
      const totalCanvasW = slideW * count;

      const strip = document.createElement("canvas");
      strip.width = totalCanvasW;
      strip.height = slideH;
      const sctx = strip.getContext("2d");
      if (!sctx) {
        bm.close();
        return;
      }
      sctx.fillStyle = "#000000";
      sctx.fillRect(0, 0, totalCanvasW, slideH);
      const coverScale = Math.max(totalCanvasW / bm.width, slideH / bm.height);
      const drawW = bm.width * coverScale;
      const drawH = bm.height * coverScale;
      sctx.drawImage(
        bm,
        (totalCanvasW - drawW) / 2,
        (slideH - drawH) / 2,
        drawW,
        drawH
      );
      bm.close();

      const stem = sanitizePdfStem(file.name, "dittoh-carousel");
      const outSlides: CarouselSlide[] = [];
      for (let i = 0; i < count; i++) {
        const tile = document.createElement("canvas");
        tile.width = slideW;
        tile.height = slideH;
        const tctx = tile.getContext("2d");
        if (!tctx) continue;
        tctx.drawImage(
          strip,
          i * slideW,
          0,
          slideW,
          slideH,
          0,
          0,
          slideW,
          slideH
        );
        const blob = await new Promise<Blob>((resolve, reject) =>
          tile.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Slide export failed"))),
            "image/png"
          )
        );
        const bytes = new Uint8Array(await blob.arrayBuffer());
        outSlides.push({
          index: i + 1,
          blob,
          bytes,
          url: URL.createObjectURL(blob),
          fileName: `${stem}-slide-${String(i + 1).padStart(2, "0")}.png`,
        });
        tile.width = 0;
        tile.height = 0;
      }
      strip.width = 0;
      strip.height = 0;
      setSlides(outSlides);
    } finally {
      setIsSlicing(false);
    }
  };

  const handleDownloadSlidesZip = async () => {
    if (slides.length === 0 || !panoFile) return;
    const zip = await bundleFilesToZip(
      slides.map((s) => ({ name: s.fileName, data: s.blob }))
    );
    triggerBlobDownload(
      zip,
      `${sanitizePdfStem(panoFile.name, "dittoh")}-carousel.zip`
    );
  };

  const handleExportLinkedInPdf = async () => {
    if (slides.length === 0 || !panoFile) return;
    const pdfBytes = await createPdfFromImageBuffers(
      slides.map((s) => ({
        bytes: s.bytes,
        mime: "image/png",
        name: s.fileName,
      })),
      {
        pageSize: "fit",
        orientation: "auto",
        fit: "contain",
        marginMm: 0,
        addBleed3mm: false,
      }
    );
    triggerPdfBytesDownload(
      pdfBytes,
      `${sanitizePdfStem(panoFile.name, "dittoh")}-linkedin-carousel.pdf`
    );
  };

  return (
    <StudioShell
      toolId="design-mockup"
      sectionLabel="Design Studio"
      sectionHref="/tools"
      title="Device, Retro Cam & Folder Mockup Studio"
      description="Frame screenshots inside Browser, Laptop, Phone, Digicam, Polaroid, CRT, Game Boy, Retro Paint, or macOS Peeking Folder shells, or slice panoramas into carousels."
    >
      <div className="space-y-6">
        <div className="inline-flex rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] p-1">
          <button
            type="button"
            onClick={() => setTab("mockup")}
            className={`rounded-[2px] px-4 py-1.5 font-mono text-xs transition-colors ${
              tab === "mockup"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
            }`}
          >
            Mockups &amp; CamLab (10 Frames)
          </button>
          <button
            type="button"
            onClick={() => setTab("carousel")}
            className={`rounded-[2px] px-4 py-1.5 font-mono text-xs transition-colors ${
              tab === "carousel"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
            }`}
          >
            Carousel Slicer
          </button>
        </div>

        {tab === "mockup" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Inspector */}
            <div className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-4 lg:col-span-3">
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                  Frame Shell
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {MOCKUP_FRAME_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrame(f.id)}
                      className={`rounded-[2px] border py-1.5 font-mono text-[10.5px] transition-colors ${
                        frame === f.id
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {frame === "folder" ? (
                <div className="space-y-1">
                  <label
                    htmlFor="folder-label"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]"
                  >
                    Folder Label
                  </label>
                  <input
                    id="folder-label"
                    type="text"
                    value={folderLabel}
                    onChange={(e) => setFolderLabel(e.target.value)}
                    className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label
                    htmlFor="mockup-caption"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]"
                  >
                    {frame === "digicam"
                      ? "Date Stamp"
                      : frame === "polaroid"
                        ? "Polaroid Caption"
                        : "Chrome Label"}
                  </label>
                  <input
                    id="mockup-caption"
                    type="text"
                    value={captionText}
                    onChange={(e) => setCaptionText(e.target.value)}
                    className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              )}

              <div className="space-y-1.5 border-t border-[var(--rule)] pt-3">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  Backdrop
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "grid", label: "Dot Grid" },
                      { id: "paper", label: "Paper" },
                      { id: "obsidian", label: "Obsidian" },
                      { id: "vermillion", label: "Vermillion" },
                      { id: "blueprint", label: "Blueprint" },
                      { id: "sage", label: "Sage" },
                    ] as Array<{ id: MockupBackdropMode; label: string }>
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBackdrop(b.id)}
                      className={`rounded-[2px] border py-1 font-mono text-[10px] ${
                        backdrop === b.id
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  Aspect Ratio
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {(
                    ["auto", "16:9", "4:3", "1:1", "4:5"] as MockupAspectMode[]
                  ).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAspect(r)}
                      className={`rounded-[2px] border py-1 font-mono text-[10px] ${
                        aspect === r
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <Op1EncoderStrip
                heading="OP-1 Stage Dials"
                compact
                dials={[
                  {
                    label: "PAD",
                    value: paddingPx,
                    min: 20,
                    max: 160,
                    step: 4,
                    defaultValue: 72,
                    unit: "px",
                    channel: "orange",
                    onChange: setPaddingPx,
                  },
                  {
                    label: "SHADOW",
                    value: shadowDepth,
                    min: 0,
                    max: 60,
                    step: 4,
                    defaultValue: 28,
                    unit: "px",
                    channel: "blue",
                    onChange: setShadowDepth,
                  },
                ]}
              />
            </div>

            {/* Center Artboard + Bottom Export Dock */}
            <div className="space-y-4 lg:col-span-6">
              <StudioPlateFrame
                plateCode="CH 03 · PLATE MK"
                title={shotFile ? shotFile.name : "Starter UI Mockup"}
                channel="green"
                hint="Switch across 10 Device, CamLab, and FolderLab frames"
                readout={`${frame.toUpperCase()} · ${aspect} · PAD ${paddingPx}px`}
                footer={
                  <div className="flex justify-center">
                    <BottomExportDock
                      primaryLabel={`Download ${quality} PNG`}
                      onDownload={handleDownloadMockup}
                      downloading={exporting}
                      onCopy={handleCopyMockup}
                      copied={copied}
                      quality={quality}
                      onQualityChange={setQuality}
                      handoffFiles={exportedShot ? [exportedShot] : []}
                      sourceToolId="design-mockup"
                      handoffTargets={handoffTargets}
                    />
                  </div>
                }
              >
                <canvas
                  ref={canvasRef}
                  data-theme-preserve="true"
                  className="w-full rounded-[4px] border border-[var(--rule)]"
                />
              </StudioPlateFrame>

              <PdfDropzone
                accept="image/png,image/jpeg,image/webp"
                label={
                  shotFile
                    ? `Loaded: ${shotFile.name}`
                    : "Drop your own screenshot or photo to replace the starter mockup"
                }
                hint="Switch across 10 Device, CamLab, and FolderLab frames locally"
                buttonLabel={shotFile ? "Replace Image" : "Choose Image"}
                onFiles={(files) => void loadScreenshot(files)}
              />
            </div>

            {/* Right: 12-Preset Visual Rail */}
            <div className="lg:col-span-3">
              <VisualPresetRail
                title="Mockup Presets"
                presets={railItems}
                selectedId={selectedPresetId}
                onSelect={applyPreset}
                scrollable
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-4 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2">
                  <span>Slides:</span>
                  <input
                    type="number"
                    min={2}
                    max={8}
                    value={slideCount}
                    onChange={(e) => {
                      const next = Math.max(
                        2,
                        Math.min(8, Number(e.target.value) || 3)
                      );
                      setSlideCount(next);
                      if (panoFile) void slicePanorama(panoFile, next, slideRatio);
                    }}
                    className="w-16 rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-center text-[var(--ink)]"
                  />
                </label>
                <div className="flex gap-1">
                  {(["4:5", "1:1"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setSlideRatio(r);
                        if (panoFile) void slicePanorama(panoFile, slideCount, r);
                      }}
                      className={`rounded-[2px] border px-2.5 py-1 ${
                        slideRatio === r
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {slides.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadSlidesZip()}
                    className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight)] px-4 py-2 text-[var(--pure-white)]"
                  >
                    Download ZIP ({slides.length} PNGs)
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportLinkedInPdf()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2 text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    Export LinkedIn PDF
                  </button>
                </div>
              )}
            </div>

            <PdfDropzone
              accept="image/png,image/jpeg,image/webp"
              label={
                panoFile
                  ? `Slicing: ${panoFile.name} into ${slideCount} seamless slides`
                  : "Drop a wide panoramic image to slice into seamless swipeable slides"
              }
              hint="Exports 1080px crisp slides for Instagram ZIP or LinkedIn PDF"
              buttonLabel={panoFile ? "Replace Image" : "Choose Panorama"}
              onFiles={(files) => {
                const first = files[0];
                if (!first) return;
                setPanoFile(first);
                void slicePanorama(first, slideCount, slideRatio);
              }}
            />

            {isSlicing && (
              <p className="font-mono text-xs text-[var(--muted-ink)]">
                Slicing seamless slides locally...
              </p>
            )}

            {slides.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {slides.map((slide) => (
                  <div
                    key={slide.index}
                    className="space-y-2 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.url}
                      alt={`Slide ${slide.index}`}
                      className="w-full rounded-[2px] border border-[var(--rule)]"
                    />
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span>Slide {slide.index}</span>
                      <button
                        type="button"
                        onClick={() =>
                          triggerBlobDownload(slide.blob, slide.fileName)
                        }
                        className="text-[var(--highlight)] underline"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
