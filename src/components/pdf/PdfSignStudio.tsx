"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { triggerPdfBytesDownload } from "@/lib/pdf/browser-utils";
import {
  formatBytes,
  sanitizePdfStem,
  signPdfBuffer,
} from "@/lib/pdf/pdf-operations";
import { renderSinglePdfPagePreview } from "@/lib/pdf/pdf-renderer";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

interface SignatureAsset {
  dataUrl: string;
  pngBytes: Uint8Array;
  aspectRatio: number;
}

export function PdfSignStudio() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [pagePreviewUrl, setPagePreviewUrl] = useState<string | null>(null);

  const [sigMode, setSigMode] = useState<"draw" | "type" | "upload">("draw");
  const [typedText, setTypedText] = useState("A. Dittoh");
  const [inkColor, setInkColor] = useState("#000000");
  const [signature, setSignature] = useState<SignatureAsset | null>(null);

  const [xRatio, setXRatio] = useState(0.58);
  const [yRatio, setYRatio] = useState(0.78);
  const [widthRatio, setWidthRatio] = useState(0.28);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  const padCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const renderPreviewForPage = async (bytes: Uint8Array, page: number) => {
    const rendered = await renderSinglePdfPagePreview(bytes, page, 720);
    setPagePreviewUrl(rendered.dataUrl);
    setPageCount(rendered.pageCount);
  };

  const loadPdf = async (files: File[]) => {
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
      setPdfFile(first);
      setPdfBytes(bytes);
      setPageNumber(1);
      await renderPreviewForPage(bytes, 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this PDF file."
      );
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("pdf-sign");
      if (active && staged.length > 0) {
        await loadPdf(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capturePadAsSignature = async () => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) return;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    setSignature({
      dataUrl: canvas.toDataURL("image/png"),
      pngBytes: bytes,
      aspectRatio: canvas.height / canvas.width,
    });
  };

  const clearPad = () => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setSignature(null);
  };

  const generateTypedSignature = async () => {
    const clean = typedText.trim();
    if (!clean) return;
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = inkColor;
    ctx.font = "italic 64px Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) return;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    setSignature({
      dataUrl: canvas.toDataURL("image/png"),
      pngBytes: bytes,
      aspectRatio: canvas.height / canvas.width,
    });
  };

  const handleUploadSignature = async (file: File | undefined) => {
    if (!file) return;
    let bitmap: ImageBitmap;
    try {
      bitmap = await decodeImageBitmapResilient(file, {
        maxDimension: 1600,
        fileName: file.name,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Could not decode ${file.name}.`
      );
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return;
    }
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) return;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    setSignature({
      dataUrl: canvas.toDataURL("image/png"),
      pngBytes: bytes,
      aspectRatio: canvas.height / Math.max(1, canvas.width),
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    drawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    void capturePadAsSignature();
  };

  const handlePageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = (event.clientX - rect.left) / rect.width;
    const clickY = (event.clientY - rect.top) / rect.height;
    const sigHeightRatio =
      widthRatio * (signature?.aspectRatio ?? 0.32) * (rect.width / Math.max(1, rect.height));
    setXRatio(Math.max(0, Math.min(1 - widthRatio, clickX - widthRatio / 2)));
    setYRatio(Math.max(0, Math.min(1 - sigHeightRatio, clickY - sigHeightRatio / 2)));
  };

  const handleStepPage = async (delta: -1 | 1) => {
    if (!pdfBytes) return;
    const next = Math.max(1, Math.min(pageCount, pageNumber + delta));
    if (next === pageNumber) return;
    setPageNumber(next);
    await renderPreviewForPage(pdfBytes, next);
  };

  const handleSaveSigned = async () => {
    if (!pdfBytes || !pdfFile || !signature) return;
    setIsWorking(true);
    setError(null);
    try {
      const signedBytes = await signPdfBuffer(pdfBytes, [
        {
          pageIndex: pageNumber - 1,
          pngBytes: signature.pngBytes,
          xRatio,
          yRatio,
          widthRatio,
          aspectRatio: signature.aspectRatio,
        },
      ]);
      const outName = `${sanitizePdfStem(pdfFile.name, "dittoh")}-signed.pdf`;
      const saved = triggerPdfBytesDownload(signedBytes, outName);
      setLastFile(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign PDF.");
    } finally {
      setIsWorking(false);
    }
  };

  const handoffTargets = ["pdf-security", "pdf-compress", "pdf-annotate"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-sign"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF Sign Studio"
      description="Draw, type, or upload a signature and click anywhere on your PDF page to place and flatten it locally."
      showPdfNav
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "draw", label: "Draw" },
                  { id: "type", label: "Type" },
                  { id: "upload", label: "Upload PNG" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSigMode(tab.id)}
                  className={`dittoh-btn border px-2 py-2 font-mono text-xs ${
                    sigMode === tab.id
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {sigMode !== "upload" && (
              <div className="flex items-center justify-between font-mono text-xs">
                <span>Ink colour</span>
                <div className="flex items-center gap-1.5">
                  {[
                    { hex: "#000000", label: "Black" },
                    { hex: "#1d4ed8", label: "Blue" },
                    { hex: "#d71921", label: "Red" },
                  ].map((ink) => (
                    <button
                      key={ink.hex}
                      type="button"
                      onClick={() => setInkColor(ink.hex)}
                      className={`border px-2 py-1 text-[10px] ${
                        inkColor === ink.hex
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {ink.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sigMode === "draw" && (
              <div className="space-y-2">
                <canvas
                  ref={padCanvasRef}
                  width={520}
                  height={180}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  data-theme-preserve="true"
                  className="h-36 w-full cursor-crosshair touch-none border border-[#000000] bg-[#ffffff]"
                />
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#525252]">Draw with mouse or touch</span>
                  <button
                    type="button"
                    onClick={clearPad}
                    className="text-[#d71921] underline"
                  >
                    Clear pad
                  </button>
                </div>
              </div>
            )}

            {sigMode === "type" && (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  placeholder="Type your signature..."
                  className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => void generateTypedSignature()}
                  className="dittoh-btn w-full border border-[#000000] bg-[#f4f4f4] px-3 py-2 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  Use Typed Signature
                </button>
              </div>
            )}

            {sigMode === "upload" && (
              <input
                type="file"
                accept="image/png,image/webp,image/jpeg"
                onChange={(e) => void handleUploadSignature(e.target.files?.[0])}
                className="w-full border border-[#d4d4d4] p-2 font-mono text-xs"
              />
            )}

            <div className="space-y-1.5 border-t border-[#e5e5e5] pt-3">
              <div className="flex justify-between font-mono text-xs">
                <label htmlFor="sig-width">Signature width</label>
                <span>{Math.round(widthRatio * 100)}%</span>
              </div>
              <input
                id="sig-width"
                type="range"
                min={0.12}
                max={0.55}
                step={0.02}
                value={widthRatio}
                onChange={(e) => setWidthRatio(Number(e.target.value))}
                className="w-full accent-[#d71921]"
              />
            </div>

            <button
              type="button"
              disabled={!pdfBytes || !signature || isWorking}
              onClick={() => void handleSaveSigned()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isWorking ? "Embedding signature..." : "Download Signed PDF"}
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
                : "Drop a PDF file to sign locally"
            }
            hint="Click anywhere on the page preview below to place your signature"
            buttonLabel={pdfFile ? "Replace PDF" : "Choose PDF"}
            onFiles={(files) => void loadPdf(files)}
          />

          {pagePreviewUrl && (
            <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-4">
              <div className="flex items-center justify-between font-mono text-xs">
                <span>
                  Click page to position signature (Page {pageNumber} / {pageCount})
                </span>
                {pageCount > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={pageNumber <= 1}
                      onClick={() => void handleStepPage(-1)}
                      className="border border-[#d4d4d4] bg-[#ffffff] px-2 py-1 disabled:opacity-35"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={pageNumber >= pageCount}
                      onClick={() => void handleStepPage(1)}
                      className="border border-[#d4d4d4] bg-[#ffffff] px-2 py-1 disabled:opacity-35"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              <div
                onClick={handlePageClick}
                className="relative mx-auto max-w-lg cursor-crosshair overflow-hidden border border-[#000000] bg-[#ffffff]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pagePreviewUrl}
                  alt={`PDF Page ${pageNumber}`}
                  className="block w-full select-none"
                />
                {signature && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={signature.dataUrl}
                    alt="Placed signature preview"
                    style={{
                      left: `${xRatio * 100}%`,
                      top: `${yRatio * 100}%`,
                      width: `${widthRatio * 100}%`,
                    }}
                    className="pointer-events-none absolute border border-dashed border-[var(--highlight)] bg-[var(--card)]/40"
                  />
                )}
              </div>
            </div>
          )}

          {lastFile && (
            <HandoffBar
              files={[lastFile]}
              sourceToolId="pdf-sign"
              targets={handoffTargets}
            />
          )}
        </div>
      </div>
    </StudioShell>
  );
}
