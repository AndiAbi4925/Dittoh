"use client";

import { useEffect, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  pdfBytesToFile,
  triggerBlobDownload,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  bundleFilesToZip,
  formatBytes,
  organizePdfBuffers,
  sanitizePdfStem,
  splitPdfBuffer,
} from "@/lib/pdf/pdf-operations";
import { renderPdfThumbnails } from "@/lib/pdf/pdf-renderer";
import type { OrganizePageItem, PdfSplitMode } from "@/lib/pdf/types";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

interface LoadedPdfSource {
  name: string;
  bytes: Uint8Array;
}

interface VisualPageCard extends OrganizePageItem {
  sourceName: string;
  thumbnailUrl: string;
}

export function PdfOrganizeStudio() {
  const [sources, setSources] = useState<LoadedPdfSource[]>([]);
  const [pages, setPages] = useState<VisualPageCard[]>([]);
  const [mode, setMode] = useState<"organize" | "split">("organize");
  const [splitMode, setSplitMode] = useState<PdfSplitMode>("ranges");
  const [rangeText, setRangeText] = useState("1-2, 3");
  const [chunkSize, setChunkSize] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOutput, setLastOutput] = useState<{
    file: File;
    bytes: Uint8Array;
    summary: string;
  } | null>(null);

  const appendPdfFiles = async (incoming: File[]) => {
    const valid = incoming.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (valid.length === 0) {
      setError("Please select one or more .pdf files.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setLastOutput(null);

    try {
      const baseIndex = sources.length;
      const newSources: LoadedPdfSource[] = [];
      const newCards: VisualPageCard[] = [];

      for (let i = 0; i < valid.length; i++) {
        const file = valid[i];
        if (!file) continue;
        const bytes = new Uint8Array(await file.arrayBuffer());
        const thumbs = await renderPdfThumbnails(bytes, { maxWidth: 200 });
        const sourceIndex = baseIndex + i;
        newSources.push({ name: file.name, bytes });

        for (const thumb of thumbs) {
          newCards.push({
            id: `${sourceIndex}-${thumb.pageNumber}-${Date.now()}-${Math.random()}`,
            sourceIndex,
            pageIndex: thumb.pageNumber - 1,
            rotation: 0,
            sourceName: file.name,
            thumbnailUrl: thumb.dataUrl,
          });
        }
      }

      setSources((prev) => [...prev, ...newSources]);
      setPages((prev) => [...prev, ...newCards]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read one of the PDF files."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadHandoff = async () => {
      const staged = consumeHandoffFiles("pdf-organize");
      if (active && staged.length > 0) {
        await appendPdfFiles(staged);
      }
    };
    void loadHandoff();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rotatePage = (id: string, delta: 90 | 270) => {
    setPages((prev) =>
      prev.map((page) =>
        page.id === id
          ? {
              ...page,
              rotation: ((page.rotation + delta) % 360) as 0 | 90 | 180 | 270,
            }
          : page
      )
    );
  };

  const rotateAll = (delta: 90 | 270) => {
    setPages((prev) =>
      prev.map((page) => ({
        ...page,
        rotation: ((page.rotation + delta) % 360) as 0 | 90 | 180 | 270,
      }))
    );
  };

  const movePage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      if (!moved) return prev;
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const deletePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleExportMerged = async () => {
    if (sources.length === 0 || pages.length === 0) return;
    setIsWorking(true);
    setError(null);
    try {
      const mergedBytes = await organizePdfBuffers(
        sources.map((s) => s.bytes),
        pages
      );
      const firstSource = sources[0];
      const stem =
        sources.length > 1
          ? "dittoh-merged"
          : `${sanitizePdfStem(firstSource?.name ?? "dittoh")}-edited`;
      const outFile = triggerPdfBytesDownload(mergedBytes, `${stem}.pdf`);
      setLastOutput({
        file: outFile,
        bytes: mergedBytes,
        summary: `Exported ${pages.length} page(s) (${formatBytes(mergedBytes.byteLength)})`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build PDF.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleSplitExport = async () => {
    if (sources.length === 0 || pages.length === 0) return;
    setIsWorking(true);
    setError(null);
    try {
      // First apply any reordering/rotations into a single working buffer
      const workingBytes = await organizePdfBuffers(
        sources.map((s) => s.bytes),
        pages
      );
      const firstSource = sources[0];
      const stem = sanitizePdfStem(firstSource?.name ?? "dittoh", "dittoh-split");
      const parts = await splitPdfBuffer(workingBytes, splitMode, {
        ranges: rangeText,
        chunkSize,
        stem,
      });

      const firstPart = parts[0];
      if (!firstPart) {
        throw new Error("No split pages were produced.");
      }

      if (parts.length === 1) {
        const outFile = triggerPdfBytesDownload(firstPart.bytes, firstPart.fileName);
        setLastOutput({
          file: outFile,
          bytes: firstPart.bytes,
          summary: `Exported ${firstPart.label} (${formatBytes(firstPart.bytes.byteLength)})`,
        });
      } else {
        const zipBlob = await bundleFilesToZip(
          parts.map((part) => ({ name: part.fileName, data: part.bytes }))
        );
        triggerBlobDownload(zipBlob, `${stem}-split.zip`);
        setLastOutput({
          file: pdfBytesToFile(firstPart.bytes, firstPart.fileName),
          bytes: firstPart.bytes,
          summary: `Downloaded ZIP with ${parts.length} PDF files`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to split PDF.");
    } finally {
      setIsWorking(false);
    }
  };

  const handoffTargets = ["pdf-compress", "pdf-annotate", "pdf-sign", "pdf-security"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-organize"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF Organiser (Merge, Split & Rotate)"
      description="Combine multiple PDFs, drag or step pages into a new order, rotate 90 deg, delete pages, or split into ranges."
      showPdfNav
    >
      <div className="space-y-6">
        <PdfDropzone
          accept="application/pdf,.pdf"
          multiple
          label="Drop one or more PDF files to merge, reorder, rotate, or split"
          hint="Drop additional PDFs anytime to append their pages"
          buttonLabel={sources.length > 0 ? "Add More PDFs" : "Choose PDF Files"}
          onFiles={(files) => void appendPdfFiles(files)}
        />

        {isLoading && (
          <p className="font-mono text-xs text-[#525252]">
            Rendering page thumbnails locally...
          </p>
        )}

        {pages.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode("organize")}
                  className={`dittoh-btn border px-3 py-1.5 font-mono text-xs ${
                    mode === "organize"
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  Merge &amp; Reorder ({pages.length} pages)
                </button>
                <button
                  type="button"
                  onClick={() => setMode("split")}
                  className={`dittoh-btn border px-3 py-1.5 font-mono text-xs ${
                    mode === "split"
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  Split PDF
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => rotateAll(270)}
                  className="border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 hover:border-[#000000]"
                >
                  Rotate All -90
                </button>
                <button
                  type="button"
                  onClick={() => rotateAll(90)}
                  className="border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 hover:border-[#000000]"
                >
                  Rotate All +90
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSources([]);
                    setPages([]);
                    setLastOutput(null);
                  }}
                  className="text-[#d71921] underline"
                >
                  Clear all
                </button>
              </div>
            </div>

            {mode === "split" && (
              <div className="space-y-3 rounded-[2px] border border-[#000000] bg-[#ffffff] p-4">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "ranges", label: "By Page Ranges" },
                      { id: "every", label: "Every Single Page" },
                      { id: "chunks", label: "Fixed Page Chunks" },
                    ] as Array<{ id: PdfSplitMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSplitMode(opt.id)}
                      className={`dittoh-btn border px-3 py-1.5 font-mono text-xs ${
                        splitMode === opt.id
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {splitMode === "ranges" && (
                  <div className="space-y-1">
                    <label
                      htmlFor="split-ranges"
                      className="block font-mono text-xs text-[#525252]"
                    >
                      Comma-separated ranges (1 to {pages.length}), e.g. 1-2, 3-4, 5
                    </label>
                    <input
                      id="split-ranges"
                      type="text"
                      value={rangeText}
                      onChange={(e) => setRangeText(e.target.value)}
                      className="w-full max-w-md border border-[#d4d4d4] px-3 py-2 font-mono text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                )}

                {splitMode === "chunks" && (
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <label htmlFor="split-chunk-size">Pages per file:</label>
                    <input
                      id="split-chunk-size"
                      type="number"
                      min={1}
                      max={Math.max(1, pages.length)}
                      value={chunkSize}
                      onChange={(e) =>
                        setChunkSize(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 border border-[#d4d4d4] px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void handleSplitExport()}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
                >
                  {isWorking ? "Splitting PDF..." : "Export Split PDF(s)"}
                </button>
              </div>
            )}

            {mode === "organize" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs text-[#525252]">
                  {sources.length} source PDF{sources.length > 1 ? "s" : ""} ·{" "}
                  {pages.length} total page{pages.length > 1 ? "s" : ""}
                </span>
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void handleExportMerged()}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
                >
                  {isWorking ? "Building PDF..." : "Export Organized PDF"}
                </button>
              </div>
            )}

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-3 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}

            {lastOutput && (
              <div className="space-y-3">
                <p className="font-mono text-xs text-[#000000]">
                  {lastOutput.summary}
                </p>
                <HandoffBar
                  files={[lastOutput.file]}
                  sourceToolId="pdf-organize"
                  targets={handoffTargets}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pages.map((page, index) => (
                <div
                  key={page.id}
                  className="flex flex-col justify-between gap-2 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-2.5"
                >
                  <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden border border-[#e5e5e5] bg-[#f4f4f4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.thumbnailUrl}
                      alt={`Page ${index + 1}`}
                      style={{ transform: `rotate(${page.rotation}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-150"
                    />
                    <span className="absolute top-1 left-1 bg-[#000000] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                      #{index + 1}
                    </span>
                    {page.rotation !== 0 && (
                      <span className="absolute top-1 right-1 bg-[#d71921] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                        {page.rotation} deg
                      </span>
                    )}
                  </div>

                  <p className="truncate font-mono text-[10px] text-[#525252]">
                    {page.sourceName} (p.{page.pageIndex + 1})
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => movePage(index, -1)}
                        className="border border-[#d4d4d4] px-1.5 py-0.5 disabled:opacity-35"
                        title="Move left"
                      >
                        &lt;
                      </button>
                      <button
                        type="button"
                        disabled={index === pages.length - 1}
                        onClick={() => movePage(index, 1)}
                        className="border border-[#d4d4d4] px-1.5 py-0.5 disabled:opacity-35"
                        title="Move right"
                      >
                        &gt;
                      </button>
                      <button
                        type="button"
                        onClick={() => rotatePage(page.id, 90)}
                        className="border border-[#d4d4d4] px-1.5 py-0.5 hover:border-[#000000]"
                        title="Rotate 90 degrees"
                      >
                        +90
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePage(page.id)}
                      className="text-[#d71921] hover:underline"
                    >
                      Del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudioShell>
  );
}
