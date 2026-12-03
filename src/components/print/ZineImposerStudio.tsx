"use client";

import { useEffect, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  normalizeBrowserImageForPdf,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  computeSaddleStitchSpreads,
  createMiniZinePdf,
  imposeBookletPdf,
  MINI_ZINE_SLOTS,
  type ImposePaperSize,
} from "@/lib/pdf/impose-engine";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { inspectPdfDocument } from "@/lib/pdf/pdf-renderer";

interface ZineSlotFile {
  file: File;
  previewUrl: string;
}

export function ZineImposerStudio() {
  const [tab, setTab] = useState<"zine" | "booklet">("zine");
  const [paper, setPaper] = useState<ImposePaperSize>("a4");
  const [drawGuides, setDrawGuides] = useState(true);

  // 8-page mini zine slots (index 0..7 = Page 1..8)
  const [slots, setSlots] = useState<Array<ZineSlotFile | null>>(
    Array.from({ length: 8 }, () => null)
  );
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Booklet state
  const [bookletFile, setBookletFile] = useState<File | null>(null);
  const [bookletBytes, setBookletBytes] = useState<Uint8Array | null>(null);
  const [bookletPages, setBookletPages] = useState(0);

  const slotsRef = useRef(slots);
  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    return () => {
      for (const s of slotsRef.current) {
        if (s) URL.revokeObjectURL(s.previewUrl);
      }
    };
  }, []);

  const handleBatchZineImages = (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith("image/")).slice(0, 8);
    if (valid.length === 0) return;
    setError(null);
    setNotice(null);
    setSlots((prev) => {
      const next = [...prev];
      let cursor = 0;
      for (const file of valid) {
        while (cursor < 8 && next[cursor] !== null) cursor += 1;
        if (cursor >= 8) break;
        next[cursor] = { file, previewUrl: URL.createObjectURL(file) };
        cursor += 1;
      }
      return next;
    });
  };

  const setSingleSlot = (pageIndex: number, file: File | undefined) => {
    if (!file) return;
    setSlots((prev) => {
      const next = [...prev];
      const existing = next[pageIndex];
      if (existing) URL.revokeObjectURL(existing.previewUrl);
      next[pageIndex] = { file, previewUrl: URL.createObjectURL(file) };
      return next;
    });
  };

  const handleExportZine = async () => {
    const filledCount = slots.filter(Boolean).length;
    if (filledCount === 0) {
      setError("Add at least one page image to impose your 8-page mini-zine.");
      return;
    }
    setIsWorking(true);
    setError(null);
    try {
      const normalized = await Promise.all(
        slots.map((s) =>
          s ? normalizeBrowserImageForPdf(s.file) : Promise.resolve(null)
        )
      );
      const bytes = await createMiniZinePdf(normalized, {
        paper,
        drawFoldGuides: drawGuides,
      });
      triggerPdfBytesDownload(bytes, `dittoh-mini-zine-${paper}.pdf`);
      setNotice(
        `Exported printable single-sheet 8-page zine (${paper.toUpperCase()} landscape, ${formatBytes(bytes.byteLength)}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build zine PDF.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleLoadBooklet = async (files: File[]) => {
    const first = files.find(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!first) return;
    setError(null);
    setNotice(null);
    try {
      const bytes = new Uint8Array(await first.arrayBuffer());
      const info = await inspectPdfDocument(bytes);
      setBookletFile(first);
      setBookletBytes(bytes);
      setBookletPages(info.pageCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not inspect this PDF."
      );
    }
  };

  const handleExportBooklet = async () => {
    if (!bookletBytes || !bookletFile) return;
    setIsWorking(true);
    setError(null);
    try {
      const res = await imposeBookletPdf(bookletBytes, {
        paper,
        drawFoldMarks: drawGuides,
      });
      const outName = `${sanitizePdfStem(bookletFile.name, "dittoh")}-booklet-${paper}.pdf`;
      triggerPdfBytesDownload(res.bytes, outName);
      setNotice(
        `Imposed ${bookletPages} pages onto ${res.sheetCount} duplex sheet(s) (${res.spreadCount} sides). Print double-sided, flip on short edge.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not impose booklet PDF."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const spreadsPreview =
    bookletPages > 0 ? computeSaddleStitchSpreads(bookletPages) : [];

  return (
    <StudioShell
      toolId="print-zine"
      sectionLabel="Print Lab"
      sectionHref="/tools"
      title="Print Zine & Booklet Imposer"
      description="Impose 8-page single-sheet mini-zines with folding cut marks, or arrange any PDF into 2-up saddle-stitch duplex booklets locally."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("zine");
                setError(null);
                setNotice(null);
              }}
              className={`dittoh-btn border px-4 py-2.5 font-mono text-xs ${
                tab === "zine"
                  ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                  : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
              }`}
            >
              8-Page Mini-Zine
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("booklet");
                setError(null);
                setNotice(null);
              }}
              className={`dittoh-btn border px-4 py-2.5 font-mono text-xs ${
                tab === "booklet"
                  ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                  : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
              }`}
            >
              2-Up Booklet Imposer
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <div className="flex gap-1">
              {(["a4", "letter"] as ImposePaperSize[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaper(p)}
                  className={`border px-2.5 py-1.5 uppercase ${
                    paper === p
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={drawGuides}
                onChange={(e) => setDrawGuides(e.target.checked)}
                className="h-4 w-4 accent-[#d71921]"
              />
              <span>Fold &amp; cut marks</span>
            </label>
          </div>
        </div>

        {tab === "zine" ? (
          <div className="space-y-6">
            <PdfDropzone
              accept="image/png,image/jpeg,image/webp"
              multiple
              label="Drop up to 8 page images to auto-fill your single-sheet mini-zine"
              hint="Or click any individual slot on the imposed sheet below to replace a page"
              buttonLabel="Batch Fill Pages (1-8)"
              onFiles={handleBatchZineImages}
            />

            {/* Visual Imposed Sheet Map */}
            <div className="space-y-3 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span>
                  Single-Sheet Layout ({paper.toUpperCase()} Landscape · Top row
                  auto-rotates 180 deg)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    for (const s of slots) if (s) URL.revokeObjectURL(s.previewUrl);
                    setSlots(Array.from({ length: 8 }, () => null));
                  }}
                  className="text-[#d71921] underline"
                >
                  Clear all slots
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MINI_ZINE_SLOTS.map((slotDef) => {
                  const item = slots[slotDef.pageNumber - 1];
                  return (
                    <label
                      key={slotDef.pageNumber}
                      className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-between overflow-hidden border border-[#000000] bg-[#ffffff] p-2 text-center hover:border-[#d71921]"
                    >
                      <span className="font-mono text-[10px] font-medium text-[#000000]">
                        {slotDef.label}
                        {slotDef.upsideDown ? " (180)" : ""}
                      </span>
                      {item ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.previewUrl}
                          alt={slotDef.label}
                          style={{
                            transform: slotDef.upsideDown
                              ? "rotate(180deg)"
                              : undefined,
                          }}
                          className="max-h-28 max-w-full object-contain"
                        />
                      ) : (
                        <span className="font-mono text-[10px] text-[#737373]">
                          Click to add
                        </span>
                      )}
                      <span className="font-mono text-[9px] uppercase text-[#525252]">
                        {item ? "Replace" : "Empty"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          setSingleSlot(
                            slotDef.pageNumber - 1,
                            e.target.files?.[0]
                          );
                          e.target.value = "";
                        }}
                      />
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-[#d4d4d4] pt-4 sm:flex-row sm:items-center">
                <p className="font-mono text-[11px] text-[#525252]">
                  Folding guide: Fold in half lengthwise, fold into 8ths, cut the
                  center red slit between Pages 4/3 &amp; 7/8, then collapse into
                  an 8-page booklet!
                </p>
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void handleExportZine()}
                  className="dittoh-btn shrink-0 border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
                >
                  {isWorking ? "Building Zine PDF..." : "Export Zine PDF"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <PdfDropzone
              accept="application/pdf,.pdf"
              label={
                bookletFile
                  ? `Loaded: ${bookletFile.name} (${bookletPages} pages)`
                  : "Drop a PDF document to impose for 2-up saddle-stitch printing"
              }
              hint="Auto-pads to a multiple of 4 pages for double-sided short-edge printing"
              buttonLabel={bookletFile ? "Replace PDF" : "Choose PDF"}
              onFiles={(files) => void handleLoadBooklet(files)}
            />

            {spreadsPreview.length > 0 && (
              <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#ffffff] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="font-mono text-xs">
                    <strong>{spreadsPreview.length / 2} physical sheet(s)</strong>{" "}
                    ({spreadsPreview.length} sides · Print double-sided, flip on
                    short edge)
                  </div>
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={() => void handleExportBooklet()}
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
                  >
                    {isWorking ? "Imposing..." : "Export Booklet PDF"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {spreadsPreview.map((sp, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between border border-[#d4d4d4] bg-[#f4f4f4] px-3 py-2 font-mono text-xs"
                    >
                      <span className="uppercase text-[#525252]">
                        Sheet {sp.sheet} · {sp.side}
                      </span>
                      <span>
                        [ {sp.left !== null ? `P${sp.left + 1}` : "Blank"} |{" "}
                        {sp.right !== null ? `P${sp.right + 1}` : "Blank"} ]
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="border border-[#d71921] bg-[#f4f4f4] p-3 font-mono text-xs text-[#d71921]">
            {error}
          </p>
        )}
        {notice && (
          <p className="border border-[#000000] bg-[#f4f4f4] p-3 font-mono text-xs text-[#000000]">
            {notice}
          </p>
        )}
      </div>
    </StudioShell>
  );
}
