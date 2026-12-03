"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import {
  bundleFilesToZip,
  formatBytes,
  parsePageRanges,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import {
  inspectPdfDocument,
  renderPdfPagesToImages,
} from "@/lib/pdf/pdf-renderer";
import type { PdfRenderFormat } from "@/lib/pdf/types";
import {
  consumeHandoffFiles,
  stageHandoffFiles,
} from "@/lib/tools/artifact-handoff";

interface ExportedPageCard {
  pageNumber: number;
  fileName: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export function PdfToImagesStudio() {
  const router = useRouter();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [format, setFormat] = useState<PdfRenderFormat>("png");
  const [dpi, setDpi] = useState<72 | 150 | 300>(150);
  const [quality, setQuality] = useState(0.9);
  const [rangeMode, setRangeMode] = useState<"all" | "custom">("all");
  const [rangeText, setRangeText] = useState("1-3");
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState<ExportedPageCard[]>([]);

  const pagesRef = useRef<ExportedPageCard[]>([]);
  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    return () => {
      for (const p of pagesRef.current) URL.revokeObjectURL(p.url);
    };
  }, []);

  const loadPdfFile = async (files: File[]) => {
    const first = files.find(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!first) {
      setError("Please select a valid .pdf file.");
      return;
    }
    setError(null);
    for (const p of pagesRef.current) URL.revokeObjectURL(p.url);
    setPages([]);

    try {
      const bytes = new Uint8Array(await first.arrayBuffer());
      const info = await inspectPdfDocument(bytes);
      setPdfFile(first);
      setPdfBytes(bytes);
      setPageCount(info.pageCount);
      setRangeText(info.pageCount > 1 ? `1-${Math.min(5, info.pageCount)}` : "1");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read this PDF. If it is password-locked, unlock it first."
      );
    }
  };

  useEffect(() => {
    let active = true;
    const checkHandoff = async () => {
      const staged = consumeHandoffFiles("pdf-to-image");
      if (active && staged.length > 0) {
        await loadPdfFile(staged);
      }
    };
    void checkHandoff();
    return () => {
      active = false;
    };
  }, []);

  const handleRender = async () => {
    if (!pdfBytes || !pdfFile) return;
    setIsRendering(true);
    setError(null);
    for (const p of pagesRef.current) URL.revokeObjectURL(p.url);
    setPages([]);

    try {
      let pageNumbers: number[] | undefined;
      if (rangeMode === "custom") {
        const groups = parsePageRanges(rangeText, pageCount);
        const flat = Array.from(new Set(groups.flat().map((i) => i + 1))).sort(
          (a, b) => a - b
        );
        if (flat.length === 0) {
          throw new Error(`Enter valid page numbers between 1 and ${pageCount}.`);
        }
        pageNumbers = flat;
      }

      const rendered = await renderPdfPagesToImages(
        pdfBytes,
        pdfFile.name,
        { format, dpi, quality, pageNumbers },
        (done, total) => setProgress({ done, total })
      );

      setPages(
        rendered.map((item) => ({
          ...item,
          url: URL.createObjectURL(item.blob),
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to render PDF pages.");
    } finally {
      setIsRendering(false);
      setProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (pages.length === 0 || !pdfFile) return;
    const zipBlob = await bundleFilesToZip(
      pages.map((p) => ({ name: p.fileName, data: p.blob }))
    );
    triggerBlobDownload(
      zipBlob,
      `${sanitizePdfStem(pdfFile.name, "dittoh")}-pages.zip`
    );
  };

  const handleSendPageToAscii = (page: ExportedPageCard) => {
    const file = new File([page.blob], page.fileName, { type: page.blob.type });
    stageHandoffFiles([file], {
      sourceToolId: "pdf-to-image",
      targetToolId: "ascii-photo",
    });
    router.push("/convert/photo");
  };

  return (
    <StudioShell
      toolId="pdf-to-image"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF to Images"
      description="Render PDF pages into crisp PNG, JPG, or WebP images locally using our self-hosted PDF engine."
      showPdfNav
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Output format
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(["png", "jpeg", "webp"] as PdfRenderFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`dittoh-btn border px-2 py-2 font-mono text-xs uppercase ${
                      format === fmt
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    {fmt === "jpeg" ? "JPG" : fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Resolution (DPI)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([72, 150, 300] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDpi(val)}
                    className={`dittoh-btn border px-2 py-2 font-mono text-xs ${
                      dpi === val
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    {val} DPI
                  </button>
                ))}
              </div>
            </div>

            {format !== "png" && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-xs">
                  <label htmlFor="pdf-img-quality">Quality</label>
                  <span>{Math.round(quality * 100)}%</span>
                </div>
                <input
                  id="pdf-img-quality"
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-[#d71921]"
                />
              </div>
            )}

            <div className="space-y-2">
              <span className="block font-mono text-xs text-[#000000]">
                Pages to export
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRangeMode("all")}
                  className={`dittoh-btn border px-2 py-1.5 font-mono text-xs ${
                    rangeMode === "all"
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  All ({pageCount})
                </button>
                <button
                  type="button"
                  onClick={() => setRangeMode("custom")}
                  className={`dittoh-btn border px-2 py-1.5 font-mono text-xs ${
                    rangeMode === "custom"
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  Custom ranges
                </button>
              </div>
              {rangeMode === "custom" && (
                <input
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  placeholder="e.g. 1-3, 5"
                  className="w-full border border-[#d4d4d4] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000] focus:border-[#000000] focus:outline-none"
                />
              )}
            </div>

            <button
              type="button"
              disabled={!pdfBytes || isRendering}
              onClick={() => void handleRender()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isRendering
                ? progress
                  ? `Rendering ${progress.done}/${progress.total}...`
                  : "Rendering..."
                : "Render Pages to Images"}
            </button>

            {pages.length > 1 && (
              <button
                type="button"
                onClick={() => void handleDownloadZip()}
                className="dittoh-btn w-full border border-[#000000] bg-[#ffffff] px-4 py-2.5 font-mono text-xs text-[#000000] hover:bg-[#f4f4f4]"
              >
                Download All as ZIP ({pages.length} files)
              </button>
            )}

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <PdfDropzone
            accept="application/pdf,.pdf"
            label={
              pdfFile
                ? `Loaded: ${pdfFile.name} (${pageCount} page${pageCount === 1 ? "" : "s"}, ${formatBytes(pdfFile.size)})`
                : "Drop a PDF file to render its pages"
            }
            hint="Processed locally via self-hosted PDF.js worker - zero uploads"
            buttonLabel={pdfFile ? "Replace PDF" : "Choose PDF"}
            onFiles={(files) => void loadPdfFile(files)}
          />

          {pages.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {pages.map((page) => (
                <div
                  key={page.pageNumber}
                  className="flex flex-col justify-between gap-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-3"
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden border border-[#e5e5e5] bg-[#f4f4f4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.url}
                      alt={`Page ${page.pageNumber}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-medium text-[#000000]">
                        Page {page.pageNumber}
                      </span>
                      <span className="text-[#525252]">
                        {page.width}x{page.height} · {formatBytes(page.blob.size)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerBlobDownload(page.blob, page.fileName)}
                        className="dittoh-btn flex-1 border border-[#000000] bg-[#000000] px-2.5 py-1.5 font-mono text-[11px] text-[#ffffff]"
                      >
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendPageToAscii(page)}
                        className="dittoh-btn border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#000000]"
                      >
                        To ASCII -&gt;
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
