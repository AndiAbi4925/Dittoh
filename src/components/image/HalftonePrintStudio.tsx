"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  renderPrintFxRgba,
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { getToolById } from "@/lib/tools/registry";

const RISO_PRESETS = [
  { label: "Swiss Red", ink1: "#111111", ink2: "#d71921", paper: "#f6f4ef" },
  { label: "Teal / Coral", ink1: "#0f766e", ink2: "#f97316", paper: "#faf8f2" },
  { label: "Cobalt / Gold", ink1: "#1d4ed8", ink2: "#eab308", paper: "#f8f7f3" },
  { label: "Noir 1-Bit", ink1: "#000000", ink2: "#000000", paper: "#ffffff" },
] as const;

export function HalftonePrintStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePixels, setSourcePixels] = useState<{
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
  } | null>(null);
  const [options, setOptions] = useState<PrintFxOptions>({
    mode: "risograph",
    cellSize: 6,
    contrast: 12,
    inkPrimaryHex: "#111111",
    inkSecondaryHex: "#d71921",
    paperHex: "#f6f4ef",
    misalignPx: 4,
    grainAmount: 14,
  });
  const [exportedFile, setExportedFile] = useState<File | null>(null);

  const loadPhoto = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setSourceFile(first);
    setExportedFile(null);

    const bm = await createImageBitmap(first);
    const maxEdge = 1000;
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
    if (!canvas || !sourceFile) return;
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png")
    );
    if (!blob) return;
    const name = `${sanitizePdfStem(sourceFile.name, "dittoh")}-${options.mode}.png`;
    triggerBlobDownload(blob, name);
    setExportedFile(new File([blob], name, { type: "image/png" }));
  };

  const handoffTargets = ["image-compress", "pdf-from-image", "print-zine"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="image-halftone"
      sectionLabel="ASCII & Print FX"
      sectionHref="/tools"
      title="Halftone, Dither & Risograph Print FX"
      description="Transform photos into tactile Dot Halftone screens, 2-Ink Risograph prints with soy-ink misregistration, Bayer ordered dithers, or classic 1-bit Atkinson art."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 lg:col-span-4">
          <div className="space-y-1.5">
            <span className="block font-mono text-xs">Print FX mode</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "risograph", label: "Risograph 2-Ink" },
                  { id: "halftone", label: "Dot Halftone" },
                  { id: "bayer-dither", label: "Bayer 4x4" },
                  { id: "atkinson", label: "Atkinson 1-Bit" },
                ] as Array<{ id: PrintFxMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, mode: m.id }))}
                  className={`border py-2 font-mono text-[11px] ${
                    options.mode === m.id
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[#e5e5e5] pt-3">
            <span className="block font-mono text-xs">Ink &amp; paper presets</span>
            <div className="grid grid-cols-2 gap-1.5">
              {RISO_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      inkPrimaryHex: p.ink1,
                      inkSecondaryHex: p.ink2,
                      paperHex: p.paper,
                    }))
                  }
                  className="border border-[#d4d4d4] bg-[#f4f4f4] px-2 py-1.5 font-mono text-[11px] hover:border-[#000000]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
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
                className="h-7 w-full border border-[#d4d4d4]"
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
                className="h-7 w-full border border-[#d4d4d4]"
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
                className="h-7 w-full border border-[#d4d4d4]"
              />
            </label>
          </div>

          <div className="space-y-2.5 border-t border-[#e5e5e5] pt-3 font-mono text-xs">
            {(options.mode === "halftone" || options.mode === "bayer-dither") && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label htmlFor="fx-cell">Dot / Cell size</label>
                  <span>{options.cellSize} px</span>
                </div>
                <input
                  id="fx-cell"
                  type="range"
                  min={2}
                  max={18}
                  value={options.cellSize}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      cellSize: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#d71921]"
                />
              </div>
            )}

            {options.mode === "risograph" && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label htmlFor="fx-shift">Ink misregistration</label>
                  <span>{options.misalignPx} px</span>
                </div>
                <input
                  id="fx-shift"
                  type="range"
                  min={-12}
                  max={12}
                  value={options.misalignPx}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      misalignPx: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#d71921]"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="flex justify-between">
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
                className="w-full accent-[#d71921]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label htmlFor="fx-grain">Paper grain</label>
                <span>{options.grainAmount}%</span>
              </div>
              <input
                id="fx-grain"
                type="range"
                min={0}
                max={40}
                value={options.grainAmount}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    grainAmount: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#d71921]"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={!sourcePixels}
            onClick={() => void handleDownload()}
            className="dittoh-btn w-full border border-[#000000] bg-[#000000] py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
          >
            Download Print FX PNG
          </button>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <PdfDropzone
            accept="image/png,image/jpeg,image/webp"
            label={
              sourceFile
                ? `Loaded: ${sourceFile.name} (${sourcePixels?.width ?? 0}x${sourcePixels?.height ?? 0})`
                : "Drop a photo to apply Halftone, Risograph, or 1-bit Dither FX"
            }
            hint="Real-time local pixel rendering - zero uploads"
            buttonLabel={sourceFile ? "Replace Photo" : "Choose Photo"}
            onFiles={(files) => void loadPhoto(files)}
          />

          {sourcePixels && (
            <div className="rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-3">
              <canvas
                ref={canvasRef}
                data-theme-preserve="true"
                className="mx-auto max-h-[520px] max-w-full border border-[#d4d4d4]"
              />
            </div>
          )}

          {exportedFile && (
            <HandoffBar
              files={[exportedFile]}
              sourceToolId="image-halftone"
              targets={handoffTargets}
            />
          )}
        </div>
      </div>
    </StudioShell>
  );
}
