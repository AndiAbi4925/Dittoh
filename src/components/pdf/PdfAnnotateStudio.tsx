"use client";

import { useEffect, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerPdfBytesDownload } from "@/lib/pdf/browser-utils";
import {
  annotatePdfBuffer,
  formatBytes,
  formatPageLabel,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import { renderSinglePdfPagePreview } from "@/lib/pdf/pdf-renderer";
import type {
  PageNumberFormat,
  PageNumberPosition,
  PdfAnnotateOptions,
} from "@/lib/pdf/types";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

const POSITIONS: Array<{ id: PageNumberPosition; label: string }> = [
  { id: "top-left", label: "Top Left" },
  { id: "top-center", label: "Top Center" },
  { id: "top-right", label: "Top Right" },
  { id: "bottom-left", label: "Bottom Left" },
  { id: "bottom-center", label: "Bottom Center" },
  { id: "bottom-right", label: "Bottom Right" },
];

export function PdfAnnotateStudio() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [preview, setPreview] = useState<{
    dataUrl: string;
    pageCount: number;
  } | null>(null);
  const [options, setOptions] = useState<PdfAnnotateOptions>({
    enablePageNumbers: true,
    numberFormat: "arabic",
    numberTemplate: "{n} / {N}",
    numberPosition: "bottom-center",
    startNumber: 1,
    numberFontSize: 11,
    marginPt: 28,
    enableWatermark: false,
    watermarkText: "CONFIDENTIAL",
    watermarkOpacity: 0.2,
    watermarkAngle: 45,
    watermarkFontSize: 48,
    watermarkColorHex: "#d71921",
  });
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  const loadFile = async (files: File[]) => {
    const first = files.find(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!first) {
      setError("Please select a .pdf file.");
      return;
    }
    setError(null);
    setLastFile(null);
    try {
      const bytes = new Uint8Array(await first.arrayBuffer());
      const rendered = await renderSinglePdfPagePreview(bytes, 1, 640);
      setPdfFile(first);
      setPdfBytes(bytes);
      setPreview({ dataUrl: rendered.dataUrl, pageCount: rendered.pageCount });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this PDF file."
      );
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("pdf-annotate");
      if (active && staged.length > 0) {
        await loadFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleApply = async () => {
    if (!pdfBytes || !pdfFile) return;
    if (!options.enablePageNumbers && !options.enableWatermark) {
      setError("Enable page numbers or watermark before exporting.");
      return;
    }
    setIsWorking(true);
    setError(null);
    try {
      const outBytes = await annotatePdfBuffer(pdfBytes, options);
      const outName = `${sanitizePdfStem(pdfFile.name, "dittoh")}-stamped.pdf`;
      const saved = triggerPdfBytesDownload(outBytes, outName);
      setLastFile(saved);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not stamp this PDF."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const sampleNumberLabel = formatPageLabel(
    options.startNumber,
    options.startNumber + Math.max(1, (preview?.pageCount ?? 1) - 1),
    options.numberFormat,
    options.numberTemplate
  );

  const previewPosClass: Record<PageNumberPosition, string> = {
    "top-left": "top-3 left-4",
    "top-center": "top-3 left-1/2 -translate-x-1/2",
    "top-right": "top-3 right-4",
    "bottom-left": "bottom-3 left-4",
    "bottom-center": "bottom-3 left-1/2 -translate-x-1/2",
    "bottom-right": "bottom-3 right-4",
  };

  const handoffTargets = ["pdf-sign", "pdf-compress", "pdf-security"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-annotate"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF Page Numbers & Watermark"
      description="Stamp customizable page numbers and diagonal text watermarks onto every page locally."
      showPdfNav
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-5 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            {/* Page numbers */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between border-b border-[#e5e5e5] pb-2">
                <span className="font-mono text-xs font-medium uppercase text-[#000000]">
                  Page Numbers
                </span>
                <input
                  type="checkbox"
                  checked={options.enablePageNumbers}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      enablePageNumbers: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#d71921]"
                />
              </label>

              {options.enablePageNumbers && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="num-format"
                        className="block font-mono text-[11px] text-[#525252]"
                      >
                        Number style
                      </label>
                      <select
                        id="num-format"
                        value={options.numberFormat}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            numberFormat: e.target.value as PageNumberFormat,
                          }))
                        }
                        className="w-full border border-[#d4d4d4] bg-[#ffffff] px-2 py-1.5 font-mono text-xs"
                      >
                        <option value="arabic">1, 2, 3</option>
                        <option value="roman-lower">i, ii, iii</option>
                        <option value="roman-upper">I, II, III</option>
                        <option value="alpha-lower">a, b, c</option>
                        <option value="alpha-upper">A, B, C</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="num-start"
                        className="block font-mono text-[11px] text-[#525252]"
                      >
                        Start at
                      </label>
                      <input
                        id="num-start"
                        type="number"
                        min={1}
                        value={options.startNumber}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            startNumber: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="w-full border border-[#d4d4d4] px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="num-template"
                      className="block font-mono text-[11px] text-[#525252]"
                    >
                      Format template (use {"{n}"} and {"{N}"})
                    </label>
                    <input
                      id="num-template"
                      type="text"
                      value={options.numberTemplate}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          numberTemplate: e.target.value,
                        }))
                      }
                      className="w-full border border-[#d4d4d4] px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {POSITIONS.map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            numberPosition: pos.id,
                          }))
                        }
                        className={`dittoh-btn border px-2 py-1.5 font-mono text-[10px] ${
                          options.numberPosition === pos.id
                            ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                            : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Watermark */}
            <div className="space-y-3 border-t border-[#e5e5e5] pt-4">
              <label className="flex cursor-pointer items-center justify-between border-b border-[#e5e5e5] pb-2">
                <span className="font-mono text-xs font-medium uppercase text-[#000000]">
                  Text Watermark
                </span>
                <input
                  type="checkbox"
                  checked={options.enableWatermark}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      enableWatermark: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#d71921]"
                />
              </label>

              {options.enableWatermark && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={options.watermarkText}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        watermarkText: e.target.value,
                      }))
                    }
                    placeholder="DRAFT / CONFIDENTIAL"
                    className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs"
                  />

                  <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <label htmlFor="wm-opacity">Opacity</label>
                        <span>{Math.round(options.watermarkOpacity * 100)}%</span>
                      </div>
                      <input
                        id="wm-opacity"
                        type="range"
                        min={0.05}
                        max={0.8}
                        step={0.05}
                        value={options.watermarkOpacity}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            watermarkOpacity: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <label htmlFor="wm-angle">Angle</label>
                        <span>{options.watermarkAngle} deg</span>
                      </div>
                      <input
                        id="wm-angle"
                        type="range"
                        min={-60}
                        max={60}
                        step={5}
                        value={options.watermarkAngle}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            watermarkAngle: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between font-mono text-xs">
                    <label htmlFor="wm-color">Watermark colour</label>
                    <input
                      id="wm-color"
                      type="color"
                      value={options.watermarkColorHex}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          watermarkColorHex: e.target.value,
                        }))
                      }
                      className="h-7 w-12 cursor-pointer border border-[#d4d4d4]"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!pdfBytes || isWorking}
              onClick={() => void handleApply()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
            >
              {isWorking ? "Stamping PDF..." : "Apply & Download PDF"}
            </button>

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <PdfDropzone
            accept="application/pdf,.pdf"
            label={
              pdfFile
                ? `Loaded: ${pdfFile.name} (${preview?.pageCount ?? 0} pages · ${formatBytes(pdfFile.size)})`
                : "Drop a PDF file to add page numbers or a watermark"
            }
            hint="Live preview of Page 1 updates as you tweak controls"
            buttonLabel={pdfFile ? "Replace PDF" : "Choose PDF"}
            onFiles={(files) => void loadFile(files)}
          />

          {preview && (
            <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-4">
              <span className="block font-mono text-[11px] uppercase text-[#525252]">
                Page 1 Placement Preview
              </span>
              <div className="relative mx-auto max-w-md overflow-hidden border border-[#000000] bg-[#ffffff]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.dataUrl}
                  alt="PDF Page 1 preview"
                  className="block w-full"
                />
                {options.enableWatermark && options.watermarkText.trim() && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                    <span
                      data-theme-preserve="true"
                      style={{
                        color: options.watermarkColorHex,
                        opacity: options.watermarkOpacity,
                        transform: `rotate(${-options.watermarkAngle}deg)`,
                      }}
                      className="select-none font-sans text-3xl font-bold tracking-wider"
                    >
                      {options.watermarkText}
                    </span>
                  </div>
                )}
                {options.enablePageNumbers && (
                  <span
                    data-theme-preserve="true"
                    className={`pointer-events-none absolute font-mono text-xs text-[#262626] ${previewPosClass[options.numberPosition]}`}
                  >
                    {sampleNumberLabel}
                  </span>
                )}
              </div>
            </div>
          )}

          {lastFile && (
            <HandoffBar
              files={[lastFile]}
              sourceToolId="pdf-annotate"
              targets={handoffTargets}
            />
          )}
        </div>
      </div>
    </StudioShell>
  );
}
