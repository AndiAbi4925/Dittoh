"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  renderPrintFxRgba,
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import {
  PRINT_FX_VISUAL_PRESETS,
  getPrintFxPresetById,
  toPrintFxVisualRailItems,
} from "@/lib/media/halftone-presets";
import { createEditorialStillLifePixels } from "@/lib/media/sample-canvas";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

const INITIAL_PRESET = PRINT_FX_VISUAL_PRESETS[0]!;

export function HalftonePrintStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePixels, setSourcePixels] = useState<{
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
  } | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    INITIAL_PRESET.id
  );
  const [options, setOptions] = useState<PrintFxOptions>({
    ...INITIAL_PRESET.options,
  });
  const [exportedFile, setExportedFile] = useState<File | null>(null);

  const railItems = useMemo(() => toPrintFxVisualRailItems(), []);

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

    const bm = await createImageBitmap(first);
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
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    canvas.width = sourcePixels.width;
    canvas.height = sourcePixels.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rendered = renderPrintFxRgba(
      sourcePixels.rgba,
      sourcePixels.width,
      sourcePixels.height,
      options
    );
    ctx.putImageData(
      new ImageData(
        new Uint8ClampedArray(rendered),
        sourcePixels.width,
        sourcePixels.height
      ),
      0,
      0
    );
  }, [sourcePixels, options]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png")
    );
    if (!blob) return;
    const stem = sanitizePdfStem(sourceFile?.name ?? "dittoh-print-fx", "dittoh");
    const name = `${stem}-${options.mode}.png`;
    triggerBlobDownload(blob, name);
    setExportedFile(new File([blob], name, { type: "image/png" }));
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
        <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-4 lg:col-span-3">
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
                  className={`rounded-[6px] border py-2 font-mono text-[11px] transition-colors ${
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
                className="h-8 w-full cursor-pointer rounded-[6px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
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
                className="h-8 w-full cursor-pointer rounded-[6px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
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
                className="h-8 w-full cursor-pointer rounded-[6px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
              />
            </label>
          </div>

          <div className="space-y-2.5 border-t border-[var(--rule)] pt-3 font-mono text-xs">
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

            <button
              type="button"
              disabled={!sourcePixels}
              onClick={() => void handleDownload()}
              className="dittoh-btn w-full rounded-[6px] border border-[var(--highlight)] bg-[var(--highlight)] py-2.5 font-mono text-xs font-semibold text-[#fbf8f3] hover:opacity-90 disabled:opacity-45"
            >
              Download Print FX PNG
            </button>
          </div>
        </div>

        {/* Center: Live Artboard + Upload */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-[12px] border border-[var(--rule-strong)] bg-[var(--panel)] p-3">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted-ink)]">
              <span>
                {sourceFile ? sourceFile.name : "Editorial Starter Canvas"}
              </span>
              <span>
                {sourcePixels
                  ? `${sourcePixels.width}x${sourcePixels.height} · ${options.mode}`
                  : "Preparing..."}
              </span>
            </div>
            <div className="flex min-h-[340px] items-center justify-center overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--card)] p-2">
              <canvas
                ref={canvasRef}
                data-theme-preserve="true"
                className="mx-auto max-h-[480px] max-w-full rounded-[4px]"
              />
            </div>
          </div>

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

          {exportedFile && (
            <HandoffBar
              files={[exportedFile]}
              sourceToolId="image-halftone"
              targets={handoffTargets}
            />
          )}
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
