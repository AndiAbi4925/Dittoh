"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  compressImageInBrowser,
  type CompressImageFormat,
  type CompressedImageResult,
} from "@/lib/media/image-compressor";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { bundleFilesToZip, formatBytes } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

interface StagedSource {
  file: File;
  previewUrl: string;
}

export function ImageCompressorStudio() {
  const [sources, setSources] = useState<StagedSource[]>([]);
  const [format, setFormat] = useState<CompressImageFormat>("webp");
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(0);
  const [useTargetKb, setUseTargetKb] = useState(false);
  const [targetKb, setTargetKb] = useState(200);
  const [splitPercent, setSplitPercent] = useState(50);

  const [results, setResults] = useState<CompressedImageResult[]>([]);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sourcesRef = useRef<StagedSource[]>([]);
  const resultsRef = useRef<CompressedImageResult[]>([]);

  useEffect(() => {
    sourcesRef.current = sources;
  }, [sources]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      for (const s of sourcesRef.current) URL.revokeObjectURL(s.previewUrl);
      for (const r of resultsRef.current) URL.revokeObjectURL(r.url);
    };
  }, []);

  const loadFiles = (incoming: File[]) => {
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
    for (const s of sourcesRef.current) URL.revokeObjectURL(s.previewUrl);
    for (const r of resultsRef.current) URL.revokeObjectURL(r.url);
    setResults([]);
    setSources(
      valid.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }))
    );
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("image-compress");
      if (active && staged.length > 0) {
        loadFiles(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleCompress = async () => {
    if (sources.length === 0) return;
    setIsWorking(true);
    setError(null);
    for (const r of resultsRef.current) URL.revokeObjectURL(r.url);
    setResults([]);

    try {
      const next: CompressedImageResult[] = [];
      for (const src of sources) {
        const res = await compressImageInBrowser(src.file, {
          format,
          quality,
          maxWidth,
          targetKb: useTargetKb && format !== "png" ? targetKb : null,
          backgroundHex: "#ffffff",
        });
        next.push(res);
      }
      setResults(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to optimize images."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleDownloadAll = async () => {
    if (results.length === 0) return;
    const first = results[0];
    if (results.length === 1 && first) {
      triggerBlobDownload(first.blob, first.file.name);
      return;
    }
    const zipBlob = await bundleFilesToZip(
      results.map((r) => ({ name: r.file.name, data: r.blob }))
    );
    triggerBlobDownload(zipBlob, "dittoh-optimized-images.zip");
  };

  const firstSource = sources[0];
  const firstResult = results[0];
  const totalOrig = results.reduce((sum, r) => sum + r.originalBytes, 0);
  const totalOut = results.reduce((sum, r) => sum + r.compressedBytes, 0);
  const totalSavedPct =
    totalOrig > 0 ? Math.round(((totalOrig - totalOut) / totalOrig) * 100) : 0;

  const handoffTargets = ["pdf-from-image", "image-exif", "ascii-photo"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="image-compress"
      sectionLabel="Image Studio"
      sectionHref="/tools"
      title="Smart Image Compressor & Converter"
      description="Optimize and convert PNG, JPG, and WebP images locally with a live split-screen diff slider, target KB auto-fit, and batch ZIP export."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Output format
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(["webp", "jpeg", "png"] as CompressImageFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`dittoh-btn border px-2.5 py-2 font-mono text-xs uppercase ${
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

            {format !== "png" && (
              <div className="space-y-3 border-t border-[#e5e5e5] pt-3">
                <label className="flex cursor-pointer items-center justify-between font-mono text-xs">
                  <span>Auto-fit target file size (KB)</span>
                  <input
                    type="checkbox"
                    checked={useTargetKb}
                    onChange={(e) => setUseTargetKb(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>

                {useTargetKb ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[100, 200, 500, 1000].map((kb) => (
                        <button
                          key={kb}
                          type="button"
                          onClick={() => setTargetKb(kb)}
                          className={`border px-2 py-1 font-mono text-[11px] ${
                            targetKb === kb
                              ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                              : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                          }`}
                        >
                          &lt;= {kb} KB
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={20}
                      max={10000}
                      value={targetKb}
                      onChange={(e) =>
                        setTargetKb(Math.max(20, Number(e.target.value) || 200))
                      }
                      className="w-full border border-[#d4d4d4] px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between font-mono text-xs">
                      <label htmlFor="img-comp-quality">Quality</label>
                      <span>{Math.round(quality * 100)}%</span>
                    </div>
                    <input
                      id="img-comp-quality"
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full accent-[#d71921]"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5 border-t border-[#e5e5e5] pt-3">
              <span className="block font-mono text-xs text-[#000000]">
                Resize max width (px)
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { val: 0, label: "Original" },
                  { val: 1920, label: "1920" },
                  { val: 1280, label: "1280" },
                  { val: 800, label: "800" },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setMaxWidth(opt.val)}
                    className={`border px-2 py-1.5 font-mono text-[10px] ${
                      maxWidth === opt.val
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={sources.length === 0 || isWorking}
              onClick={() => void handleCompress()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
            >
              {isWorking
                ? "Optimizing locally..."
                : `Optimize ${sources.length || ""} Image${sources.length === 1 ? "" : "s"}`}
            </button>

            {results.length > 0 && (
              <button
                type="button"
                onClick={() => void handleDownloadAll()}
                className="dittoh-btn w-full border border-[#000000] bg-[#ffffff] px-4 py-2.5 font-mono text-xs text-[#000000] hover:bg-[#f4f4f4]"
              >
                {results.length === 1
                  ? `Download ${firstResult?.file.name ?? "Image"}`
                  : `Download All (${results.length} files ZIP)`}
              </button>
            )}

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <PdfDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            multiple
            label={
              sources.length > 0
                ? `Loaded ${sources.length} image${sources.length > 1 ? "s" : ""}`
                : "Drop one or multiple images to compress and convert"
            }
            hint="Supports batch PNG, JPG, WebP, and AVIF optimization locally"
            buttonLabel={sources.length > 0 ? "Replace Images" : "Choose Images"}
            onFiles={loadFiles}
          />

          {firstSource && firstResult && (
            <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span>
                  {formatBytes(totalOrig)} -&gt;{" "}
                  <strong className="text-[#d71921]">
                    {formatBytes(totalOut)}
                  </strong>{" "}
                  ({firstResult.width}x{firstResult.height})
                </span>
                <span className="bg-[#000000] px-2 py-0.5 text-[#ffffff]">
                  {totalSavedPct >= 0
                    ? `-${totalSavedPct}% saved`
                    : `+${Math.abs(totalSavedPct)}%`}
                </span>
              </div>

              {/* Interactive Before / After Split Slider */}
              <div className="space-y-2">
                <div className="relative mx-auto overflow-hidden border border-[#000000] bg-[#ffffff]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={firstResult.url}
                    alt="Compressed output"
                    className="block max-h-[380px] w-full object-contain"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={firstSource.previewUrl}
                      alt="Original input"
                      className="block h-full w-full object-contain"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-[2px] bg-[#d71921]"
                    style={{ left: `${splitPercent}%` }}
                  />
                  <span className="absolute top-2 left-2 bg-[#000000]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                    ORIGINAL
                  </span>
                  <span className="absolute top-2 right-2 bg-[#d71921] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                    OPTIMIZED ({Math.round(firstResult.effectiveQuality * 100)}%)
                  </span>
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span>Compare split</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Before and after split slider"
                    className="flex-1 accent-[#d71921]"
                  />
                </div>
              </div>

              <HandoffBar
                files={results.map((r) => r.file)}
                sourceToolId="image-compress"
                targets={handoffTargets}
              />
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
