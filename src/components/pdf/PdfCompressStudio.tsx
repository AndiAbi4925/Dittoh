"use client";

import { useEffect, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerPdfBytesDownload } from "@/lib/pdf/browser-utils";
import {
  compressPdfStructureOnly,
  formatBytes,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import {
  compressPdfByRasterizing,
  inspectPdfDocument,
} from "@/lib/pdf/pdf-renderer";
import type { PdfCompressPreset } from "@/lib/pdf/types";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

const PRESET_META: Record<
  PdfCompressPreset,
  { label: string; dpi: number; defaultQuality: number; note: string }
> = {
  balanced: {
    label: "Balanced (150 DPI)",
    dpi: 150,
    defaultQuality: 0.72,
    note: "Best ratio of crisp reading clarity and smaller size for photo-heavy PDFs.",
  },
  compact: {
    label: "Web Compact (110 DPI)",
    dpi: 110,
    defaultQuality: 0.62,
    note: "Ideal for email attachments, portfolios, and quick messaging.",
  },
  extreme: {
    label: "Extreme (85 DPI)",
    dpi: 85,
    defaultQuality: 0.5,
    note: "Maximum reduction for strict upload limits.",
  },
  lossless: {
    label: "Lossless Structure",
    dpi: 0,
    defaultQuality: 1,
    note: "Keeps selectable vector text intact and compacts PDF object streams.",
  },
};

export function PdfCompressStudio() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [preset, setPreset] = useState<PdfCompressPreset>("balanced");
  const [quality, setQuality] = useState(0.72);
  const [isWorking, setIsWorking] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    originalSize: number;
    compressedSize: number;
    file: File;
  } | null>(null);

  const loadFile = async (files: File[]) => {
    const first = files.find(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!first) {
      setError("Please select a .pdf file.");
      return;
    }
    setError(null);
    setResult(null);
    try {
      const bytes = new Uint8Array(await first.arrayBuffer());
      const info = await inspectPdfDocument(bytes);
      setPdfFile(first);
      setPdfBytes(bytes);
      setPageCount(info.pageCount);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not open this PDF. Unlock it first if encrypted."
      );
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("pdf-compress");
      if (active && staged.length > 0) {
        await loadFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleCompress = async () => {
    if (!pdfBytes || !pdfFile) return;
    setIsWorking(true);
    setError(null);
    setResult(null);

    try {
      let outBytes: Uint8Array;
      if (preset === "lossless") {
        outBytes = await compressPdfStructureOnly(pdfBytes);
      } else {
        const cfg = PRESET_META[preset];
        outBytes = await compressPdfByRasterizing(
          pdfBytes,
          { dpi: cfg.dpi, quality },
          (done, total) => setProgress({ done, total })
        );
      }

      const outName = `${sanitizePdfStem(pdfFile.name, "dittoh")}-compressed.pdf`;
      const outFile = triggerPdfBytesDownload(outBytes, outName);
      setResult({
        originalSize: pdfBytes.byteLength,
        compressedSize: outBytes.byteLength,
        file: outFile,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compress PDF.");
    } finally {
      setIsWorking(false);
      setProgress(null);
    }
  };

  const savedPercent = result
    ? Math.round(
        ((result.originalSize - result.compressedSize) /
          Math.max(1, result.originalSize)) *
          100
      )
    : 0;

  const handoffTargets = ["pdf-annotate", "pdf-sign", "pdf-security"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-compress"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF Compressor"
      description="Shrink heavy PDFs locally with selectable DPI presets or lossless object-stream optimization."
      showPdfNav
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-2">
              <span className="block font-mono text-xs text-[#000000]">
                Compression mode
              </span>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {(Object.keys(PRESET_META) as PdfCompressPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setPreset(key);
                      setQuality(PRESET_META[key].defaultQuality);
                    }}
                    className={`dittoh-btn border px-3 py-2 text-left font-mono text-xs ${
                      preset === key
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    {PRESET_META[key].label}
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-[#525252]">
                {PRESET_META[preset].note}
              </p>
            </div>

            {preset !== "lossless" && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-xs">
                  <label htmlFor="compress-quality">Image quality</label>
                  <span>{Math.round(quality * 100)}%</span>
                </div>
                <input
                  id="compress-quality"
                  type="range"
                  min={0.35}
                  max={0.9}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-[#d71921]"
                />
                <p className="font-mono text-[11px] text-[#525252]">
                  Note: DPI compression rasterizes pages to optimize image-heavy
                  files. Choose Lossless Structure to preserve selectable text.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!pdfBytes || isWorking}
              onClick={() => void handleCompress()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isWorking
                ? progress
                  ? `Compressing page ${progress.done}/${progress.total}...`
                  : "Compressing PDF..."
                : "Compress & Download PDF"}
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
                ? `Loaded: ${pdfFile.name} (${pageCount} pages · ${formatBytes(pdfFile.size)})`
                : "Drop a PDF file to compress locally"
            }
            hint="Zero uploads - compression runs completely inside your browser"
            buttonLabel={pdfFile ? "Replace PDF" : "Choose PDF"}
            onFiles={(files) => void loadFile(files)}
          />

          {result && (
            <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs uppercase tracking-wider text-[#000000]">
                  Compression Result
                </span>
                <span
                  className={`px-2 py-0.5 font-mono text-xs ${
                    savedPercent > 0
                      ? "bg-[#000000] text-[#ffffff]"
                      : "border border-[#d4d4d4] bg-[#ffffff] text-[#525252]"
                  }`}
                >
                  {savedPercent > 0
                    ? `-${savedPercent}% smaller`
                    : "Already optimized"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="border border-[#d4d4d4] bg-[#ffffff] p-3">
                  <span className="block text-[10px] uppercase text-[#525252]">
                    Original
                  </span>
                  <span className="text-base font-medium text-[#000000]">
                    {formatBytes(result.originalSize)}
                  </span>
                </div>
                <div className="border border-[#000000] bg-[#ffffff] p-3">
                  <span className="block text-[10px] uppercase text-[#525252]">
                    Output
                  </span>
                  <span className="text-base font-medium text-[#d71921]">
                    {formatBytes(result.compressedSize)}
                  </span>
                </div>
              </div>

              <HandoffBar
                files={[result.file]}
                sourceToolId="pdf-compress"
                targets={handoffTargets}
              />
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
