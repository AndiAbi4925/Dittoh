"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import {
  triggerBlobDownload,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  buildSampleOcrPdfBytes,
  buildSearchableOverlayPdf,
  extractPdfOcrPages,
} from "@/lib/pdf/pdf-ocr-engine";
import {
  countSearchMatches,
  countWords,
  formatOcrMarkdown,
  summarizeOcrPages,
  type PdfOcrPageResult,
} from "@/lib/pdf/pdf-ocr-types";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import {
  consumeHandoffFiles,
  stageHandoffFiles,
} from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

export function PdfOcrStudio() {
  const router = useRouter();
  const [docName, setDocName] = useState("dittoh-sample-spec.pdf");
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<PdfOcrPageResult[]>([]);
  const [selectedPageIdx, setSelectedPageIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Loading 2-page sample PDF locally so you can inspect search & searchable PDF export immediately..."
  );

  const summary = useMemo(() => summarizeOcrPages(pages), [pages]);
  const matchCount = useMemo(
    () => countSearchMatches(pages, searchQuery),
    [pages, searchQuery]
  );

  const loadPdfBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    setIsScanning(true);
    setDocName(name);
    setPdfBytes(bytes);
    setStatusMessage(`Scanning ${name} locally inside browser RAM...`);
    try {
      const extracted = await extractPdfOcrPages(bytes);
      setPages(extracted);
      setSelectedPageIdx(0);
      const stats = summarizeOcrPages(extracted);
      setStatusMessage(
        `Scanned ${stats.pageCount} page(s) · ${stats.totalWords} words recognized locally (0 KB uploaded).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not scan this PDF document."
      );
    } finally {
      setIsScanning(false);
    }
  }, []);

  const handleLoadSample = useCallback(async () => {
    const sample = await buildSampleOcrPdfBytes();
    await loadPdfBytes(sample, "dittoh-field-spec-sample.pdf");
  }, [loadPdfBytes]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const staged = consumeHandoffFiles("pdf-ocr");
      if (active && staged.length > 0 && staged[0]) {
        const bytes = new Uint8Array(await staged[0].arrayBuffer());
        await loadPdfBytes(bytes, staged[0].name);
        return;
      }
      if (active) {
        await handleLoadSample();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [handleLoadSample, loadPdfBytes]);

  const handleFiles = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    if (
      first.type === "application/pdf" ||
      first.name.toLowerCase().endsWith(".pdf")
    ) {
      const bytes = new Uint8Array(await first.arrayBuffer());
      await loadPdfBytes(bytes, first.name);
      return;
    }
    setStatusMessage("Drop a .pdf file to extract and embed searchable text.");
  };

  const handlePageTextChange = (idx: number, nextText: string) => {
    setPages((prev) =>
      prev.map((p, i) =>
        i === idx
          ? {
              ...p,
              text: nextText,
              wordCount: countWords(nextText),
              method: "manual-edit",
            }
          : p
      )
    );
  };

  const handleExportSearchablePdf = async () => {
    if (!pdfBytes || pages.length === 0) return;
    setIsExportingPdf(true);
    try {
      const outBytes = await buildSearchableOverlayPdf(pdfBytes, pages);
      const stem = sanitizePdfStem(docName, "dittoh-doc");
      const outName = `${stem}-searchable.pdf`;
      triggerPdfBytesDownload(outBytes, outName);
      setStatusMessage(
        `Saved Searchable PDF (${formatBytes(outBytes.byteLength)}) with embedded selectable text layer.`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not build searchable PDF."
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatOcrMarkdown(docName, pages);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const stem = sanitizePdfStem(docName, "dittoh-doc");
    triggerBlobDownload(blob, `${stem}-ocr.md`);
    setStatusMessage(`Saved extracted Markdown (${formatBytes(blob.size)}).`);
  };

  const handleCopyAll = async () => {
    const combined = pages
      .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
      .join("\n\n");
    try {
      await navigator.clipboard?.writeText(combined);
      setCopiedAll(true);
      setStatusMessage("Copied full extracted document text to clipboard.");
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      setStatusMessage("Clipboard write unavailable.");
    }
  };

  const handleSendToPdfTool = async (toolId: string) => {
    if (!pdfBytes) return;
    const target = getToolById(toolId);
    if (!target) return;
    const outBytes = await buildSearchableOverlayPdf(pdfBytes, pages);
    const stem = sanitizePdfStem(docName, "dittoh-doc");
    const file = new File([outBytes as BlobPart], `${stem}-searchable.pdf`, {
      type: "application/pdf",
    });
    stageHandoffFiles([file], {
      sourceToolId: "pdf-ocr",
      targetToolId: target.id,
    });
    router.push(target.href);
  };

  const activePage = pages[selectedPageIdx] ?? null;

  return (
    <StudioShell
      toolId="pdf-ocr"
      sectionLabel="PDF & Docs"
      sectionHref="/tools#pdf"
      title="Local PDF OCR & Searchable Text Layer"
      description="Extract text per page locally, search across scanned documents, edit transcripts inline, export Markdown, or embed a selectable Cmd+F text layer directly into your PDF."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PdfDropzone
              accept="application/pdf,.pdf"
              label={`Active PDF: ${docName}`}
              hint="Drop any PDF to inspect text layers, run browser OCR, or embed searchable text"
              buttonLabel="Choose PDF"
              onFiles={(files) => void handleFiles(files)}
            />
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4 lg:col-span-4">
            <div className="space-y-1">
              <span className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--highlight)]">
                Quick Actions
              </span>
              <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
                Zero uploads. Test with the built-in 2-page sample or pipe your searchable PDF into Sign / Compress.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isScanning}
                onClick={() => void handleLoadSample()}
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-3 py-2 font-mono text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Load Sample PDF
              </button>
              <button
                type="button"
                disabled={!pdfBytes || isScanning}
                onClick={() => void handleSendToPdfTool("pdf-sign")}
                className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 font-mono text-[11px] font-medium text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              >
                Send to Sign PDF -&gt;
              </button>
            </div>
          </div>
        </div>

        <StudioPlateFrame
          plateCode="CH 02 · PLATE OC"
          title={`Searchable Text Inspector (${docName})`}
          channel="blue"
          hint="Edit any page text inline · Invisible selectable text embeds on PDF export"
          readout={`${summary.pageCount} PAGES · ${summary.totalWords} WORDS · ${searchQuery ? `${matchCount} MATCHES` : "0 KB UPLOADED"}`}
          topActions={
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search extracted PDF text"
                placeholder="Search in PDF..."
                className="w-40 rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink)]"
              />
              <button
                type="button"
                disabled={pages.length === 0}
                onClick={() => void handleCopyAll()}
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                {copiedAll ? "Copied!" : "Copy All"}
              </button>
              <button
                type="button"
                disabled={pages.length === 0}
                onClick={handleDownloadMarkdown}
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Export .MD
              </button>
              <button
                type="button"
                disabled={!pdfBytes || isExportingPdf || pages.length === 0}
                onClick={() => void handleExportSearchablePdf()}
                className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-3 py-1 font-sans text-xs font-semibold text-[var(--pure-white)] hover:opacity-90 disabled:opacity-50"
              >
                {isExportingPdf ? "Embedding..." : "Download Searchable PDF"}
              </button>
            </div>
          }
          footer={
            <p
              role="status"
              className="text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
            >
              {statusMessage}
            </p>
          }
        >
          {isScanning ? (
            <div className="flex min-h-[260px] items-center justify-center font-mono text-xs text-[var(--muted-ink)]">
              Extracting PDF text layers locally...
            </div>
          ) : activePage ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-4">
                <div className="flex flex-wrap gap-1.5">
                  {pages.map((p, idx) => (
                    <button
                      key={p.pageNumber}
                      type="button"
                      onClick={() => setSelectedPageIdx(idx)}
                      className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                        idx === selectedPageIdx
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      P{p.pageNumber} ({p.wordCount}w)
                    </button>
                  ))}
                </div>

                {activePage.previewDataUrl && (
                  <div className="overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePage.previewDataUrl}
                      alt={`Page ${activePage.pageNumber} preview`}
                      className="mx-auto max-h-[340px] w-auto rounded-[4px] border border-[var(--rule)] object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  <span>
                    Page {activePage.pageNumber} Transcript ({activePage.wordCount} words)
                  </span>
                  <span>Source: {activePage.method}</span>
                </div>
                <textarea
                  rows={14}
                  aria-label={`Editable text layer for page ${activePage.pageNumber}`}
                  value={activePage.text}
                  onChange={(e) =>
                    handlePageTextChange(selectedPageIdx, e.target.value)
                  }
                  placeholder="No text found on this page yet. Type or paste text here to embed a searchable Cmd+F text layer."
                  className="w-full rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-3.5 font-mono text-xs leading-relaxed text-[var(--ink)]"
                />
              </div>
            </div>
          ) : (
            <div className="flex min-h-[220px] items-center justify-center font-mono text-xs text-[var(--muted-ink)]">
              Drop a PDF or click Load Sample PDF above to inspect searchable text.
            </div>
          )}
        </StudioPlateFrame>
      </div>
    </StudioShell>
  );
}
