"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  normalizeBrowserImageForPdf,
  pdfBytesToFile,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  createPdfFromImageBuffers,
  formatBytes,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import type {
  ImageToPdfOptions,
  PdfImageFit,
  PdfOrientation,
  PdfPageSizePreset,
} from "@/lib/pdf/types";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

interface StagedImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

export function ImagesToPdfStudio() {
  const [items, setItems] = useState<StagedImageItem[]>([]);
  const [options, setOptions] = useState<ImageToPdfOptions>({
    pageSize: "a4",
    orientation: "auto",
    fit: "contain",
    marginMm: 10,
    addBleed3mm: false,
  });
  const [outputName, setOutputName] = useState("dittoh-images");
  const [isBuilding, setIsBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOutput, setLastOutput] = useState<{
    file: File;
    bytes: Uint8Array;
  } | null>(null);

  const itemsRef = useRef<StagedImageItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const appendFiles = (incoming: File[]) => {
    const valid = incoming.filter(
      (f) =>
        f.type.startsWith("image/") ||
        /\.(png|jpe?g|webp|avif|bmp)$/i.test(f.name)
    );
    if (valid.length === 0) {
      setError("Please select PNG, JPG, WebP, or AVIF image files.");
      return;
    }
    setError(null);
    setLastOutput(null);
    setItems((prev) => {
      const next = [
        ...prev,
        ...valid.map((file, idx) => ({
          id: `${file.name}-${Date.now()}-${idx}`,
          file,
          previewUrl: URL.createObjectURL(file),
        })),
      ];
      return next;
    });
    const firstValid = valid[0];
    if (firstValid) {
      setOutputName((prev) =>
        prev === "dittoh-images" ? sanitizePdfStem(firstValid.name) : prev
      );
    }
  };

  useEffect(() => {
    let active = true;
    const loadHandoff = async () => {
      const staged = consumeHandoffFiles("pdf-from-image");
      if (active && staged.length > 0) {
        appendFiles(staged);
      }
    };
    void loadHandoff();
    return () => {
      active = false;
    };
  }, []);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      if (!moved) return prev;
      copy.splice(target, 0, moved);
      return copy;
    });
    setLastOutput(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    setLastOutput(null);
  };

  const sortItems = (direction: "asc" | "desc") => {
    setItems((prev) =>
      [...prev].sort((a, b) =>
        direction === "asc"
          ? a.file.name.localeCompare(b.file.name)
          : b.file.name.localeCompare(a.file.name)
      )
    );
    setLastOutput(null);
  };

  const handleBuildPdf = async () => {
    if (items.length === 0) return;
    setIsBuilding(true);
    setError(null);
    try {
      const normalized = await Promise.all(
        items.map((item) => normalizeBrowserImageForPdf(item.file))
      );
      const pdfBytes = await createPdfFromImageBuffers(normalized, options);
      const safeName = `${sanitizePdfStem(outputName, "dittoh-images")}.pdf`;
      const outFile = triggerPdfBytesDownload(pdfBytes, safeName);
      setLastOutput({ file: outFile, bytes: pdfBytes });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate PDF from images."
      );
    } finally {
      setIsBuilding(false);
    }
  };

  const handoffTargets = ["pdf-compress", "pdf-annotate", "pdf-sign", "pdf-security"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-from-image"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="Images to PDF"
      description="Combine PNG, JPG, WebP, or AVIF images into a print-ready A4, Letter, or fit-to-image PDF right in your browser."
      showPdfNav
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Page size
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "a4", label: "A4" },
                    { id: "letter", label: "Letter" },
                    { id: "fit", label: "Fit Image" },
                  ] as Array<{ id: PdfPageSizePreset; label: string }>
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, pageSize: preset.id }))
                    }
                    className={`dittoh-btn border px-2.5 py-2 font-mono text-xs ${
                      options.pageSize === preset.id
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {options.pageSize !== "fit" && (
              <div className="space-y-1.5">
                <span className="block font-mono text-xs text-[#000000]">
                  Orientation
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["auto", "portrait", "landscape"] as PdfOrientation[]).map(
                    (ori) => (
                      <button
                        key={ori}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({ ...prev, orientation: ori }))
                        }
                        className={`dittoh-btn border px-2.5 py-2 font-mono text-xs capitalize ${
                          options.orientation === ori
                            ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                            : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                        }`}
                      >
                        {ori}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Image fit
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "contain", label: "Contain (no crop)" },
                    { id: "cover", label: "Cover (fill page)" },
                  ] as Array<{ id: PdfImageFit; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, fit: mode.id }))
                    }
                    className={`dittoh-btn border px-2.5 py-2 font-mono text-xs ${
                      options.fit === mode.id
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-xs">
                <label htmlFor="pdf-margin-mm">Page margin</label>
                <span className="text-[#525252]">{options.marginMm} mm</span>
              </div>
              <input
                id="pdf-margin-mm"
                type="range"
                min={0}
                max={25}
                step={1}
                value={options.marginMm}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    marginMm: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#d71921]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] px-3 py-2.5">
              <span className="font-mono text-xs text-[#000000]">
                Add 3mm print bleed
              </span>
              <input
                type="checkbox"
                checked={options.addBleed3mm}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    addBleed3mm: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#d71921]"
              />
            </label>

            <div className="space-y-1.5">
              <label
                htmlFor="pdf-output-name"
                className="block font-mono text-xs text-[#000000]"
              >
                Output filename
              </label>
              <div className="flex items-center">
                <input
                  id="pdf-output-name"
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  className="w-full border border-[#d4d4d4] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000] focus:border-[#000000] focus:outline-none"
                />
                <span className="border border-l-0 border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-2 font-mono text-xs text-[#525252]">
                  .pdf
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={items.length === 0 || isBuilding}
              onClick={() => void handleBuildPdf()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isBuilding
                ? "Building PDF locally..."
                : `Export PDF (${items.length} page${items.length === 1 ? "" : "s"})`}
            </button>

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}

            {lastOutput && (
              <p className="font-mono text-xs text-[#000000]">
                Saved {lastOutput.file.name} ({formatBytes(lastOutput.bytes.byteLength)})
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <PdfDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            multiple
            label="Drop PNG, JPG, WebP, or AVIF images"
            hint="Add multiple images to build a multi-page PDF locally"
            buttonLabel="Add Images"
            onFiles={appendFiles}
          />

          {items.length > 0 && (
            <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] pb-3">
                <span className="font-mono text-xs text-[#000000]">
                  {items.length} image{items.length > 1 ? "s" : ""} queued
                </span>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => sortItems("asc")}
                    className="border border-[#d4d4d4] px-2 py-1 hover:border-[#000000]"
                  >
                    Sort A-Z
                  </button>
                  <button
                    type="button"
                    onClick={() => sortItems("desc")}
                    className="border border-[#d4d4d4] px-2 py-1 hover:border-[#000000]"
                  >
                    Sort Z-A
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      for (const item of items) URL.revokeObjectURL(item.previewUrl);
                      setItems([]);
                      setLastOutput(null);
                    }}
                    className="text-[#d71921] underline"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-2 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-2.5"
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-[#d4d4d4] bg-[#ffffff]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="max-h-full max-w-full object-contain"
                      />
                      <span className="absolute top-1 left-1 bg-[#000000] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                        P{idx + 1}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[11px] text-[#000000]">
                      {item.file.name}
                    </p>
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          className="border border-[#d4d4d4] bg-[#ffffff] px-1.5 py-0.5 disabled:opacity-35"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          className="border border-[#d4d4d4] bg-[#ffffff] px-1.5 py-0.5 disabled:opacity-35"
                        >
                          Next
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-[#d71921] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {lastOutput && (
            <HandoffBar
              files={[pdfBytesToFile(lastOutput.bytes, lastOutput.file.name)]}
              sourceToolId="pdf-from-image"
              targets={handoffTargets}
            />
          )}
        </div>
      </div>
    </StudioShell>
  );
}
