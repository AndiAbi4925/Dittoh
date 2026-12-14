import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import { sanitizePdfText } from "@/lib/export/spec-sheet-pdf";
import { countWords, type PdfOcrPageResult } from "@/lib/pdf/pdf-ocr-types";

const LOCAL_PDF_WORKER_SRC = "/wasm/pdf/pdf.worker.min.mjs";

type PdfJsModule = typeof import("pdfjs-dist");
let cachedPdfJs: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!cachedPdfJs) {
    cachedPdfJs = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = LOCAL_PDF_WORKER_SRC;
      return mod;
    });
  }
  return cachedPdfJs;
}

interface BrowserTextDetector {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string }>>;
}

function createBrowserTextDetector(): BrowserTextDetector | null {
  if (typeof window === "undefined") return null;
  const ctor = (
    window as unknown as { TextDetector?: new () => BrowserTextDetector }
  ).TextDetector;
  if (!ctor) return null;
  try {
    return new ctor();
  } catch {
    return null;
  }
}

/**
 * Generates a realistic 2-page warm-paper sample PDF in memory so users can test
 * local text extraction, Cmd+F search, and searchable overlay export immediately.
 */
export async function buildSampleOcrPdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const mono = await doc.embedFont(StandardFonts.Courier);
  const serif = await doc.embedFont(StandardFonts.TimesRoman);

  const p1 = doc.addPage([595.28, 841.89]);
  p1.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(0.97, 0.95, 0.92) });
  p1.drawText("DITTOH FIELD STUDIO SPECIFICATION", { x: 48, y: 780, size: 11, font: mono, color: rgb(0.84, 0.33, 0.19) });
  p1.drawText("Local PDF OCR & Searchable Archive", { x: 48, y: 742, size: 22, font: serif, color: rgb(0.12, 0.1, 0.08) });
  p1.drawText("Invoice #DT-2026-0419  |  Client: Studio Koto  |  Total: $1,480.00", { x: 48, y: 700, size: 10.5, font: mono, color: rgb(0.12, 0.1, 0.08) });
  p1.drawText("All document indexing, text extraction, and invisible PDF text layer", { x: 48, y: 660, size: 12, font: serif, color: rgb(0.25, 0.22, 0.19) });
  p1.drawText("embedding occur inside browser memory with zero remote uploads.", { x: 48, y: 640, size: 12, font: serif, color: rgb(0.25, 0.22, 0.19) });

  const p2 = doc.addPage([595.28, 841.89]);
  p2.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(0.97, 0.95, 0.92) });
  p2.drawText("PAGE 02  |  OFFLINE VERIFICATION NOTES", { x: 48, y: 780, size: 11, font: mono, color: rgb(0.18, 0.48, 0.31) });
  p2.drawText("Checklist for Scanned Contracts & Receipts", { x: 48, y: 742, size: 20, font: serif, color: rgb(0.12, 0.1, 0.08) });
  p2.drawText("1. Drop any scanned PDF or photo receipt into Dittoh PDF OCR.", { x: 48, y: 696, size: 12, font: serif, color: rgb(0.2, 0.18, 0.15) });
  p2.drawText("2. Review or edit recognized page text inline with Cmd+F search.", { x: 48, y: 672, size: 12, font: serif, color: rgb(0.2, 0.18, 0.15) });
  p2.drawText("3. Export a Searchable PDF with embedded text or clean Markdown.", { x: 48, y: 648, size: 12, font: serif, color: rgb(0.2, 0.18, 0.15) });

  return doc.save();
}

export async function extractPdfOcrPages(
  bytes: Uint8Array,
  maxPages = 24
): Promise<PdfOcrPageResult[]> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
  });
  const detector = createBrowserTextDetector();

  try {
    const doc = await loadingTask.promise;
    const total = Math.min(doc.numPages, maxPages);
    const results: PdfOcrPageResult[] = [];

    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const rawItems = textContent.items as Array<{
        str?: string;
        hasEOL?: boolean;
      }>;
      let extractedText = rawItems
        .map((it) => `${it.str ?? ""}${it.hasEOL ? "\n" : " "}`)
        .join("")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      let method: PdfOcrPageResult["method"] = "pdf-text-layer";
      let previewDataUrl: string | undefined;

      if (typeof document !== "undefined") {
        const viewport = page.getViewport({ scale: extractedText ? 0.65 : 1.4 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          previewDataUrl = canvas.toDataURL("image/jpeg", 0.78);

          if (!extractedText && detector) {
            try {
              const detected = await detector.detect(canvas);
              const joined = detected
                .map((b) => (b.rawValue ?? "").trim())
                .filter(Boolean)
                .join("\n");
              if (joined) {
                extractedText = joined;
                method = "browser-text-detector";
              }
            } catch {
              // Ignore native TextDetector failure
            }
          }
        }
        canvas.width = 0;
        canvas.height = 0;
      }

      results.push({
        pageNumber,
        text: extractedText,
        wordCount: countWords(extractedText),
        method,
        previewDataUrl,
      });
    }

    return results;
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Wraps an existing PDF with a clean invisible selectable text layer per page
 * (opacity 0.01) so scanned PDFs become Cmd+F searchable in Preview, Acrobat, and Chrome.
 */
export async function buildSearchableOverlayPdf(
  sourcePdfBytes: Uint8Array,
  pages: readonly PdfOcrPageResult[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(sourcePdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pdfPages = doc.getPages();

  for (let i = 0; i < pdfPages.length; i += 1) {
    const page = pdfPages[i]!;
    const ocr = pages[i];
    if (!ocr || !ocr.text.trim()) continue;

    const { width, height } = page.getSize();
    const lines = ocr.text
      .split(/\r?\n/)
      .map((l) => sanitizePdfText(l, 120))
      .filter(Boolean);

    const fontSize = 8;
    const lineStep = 11;
    let y = height - 32;

    for (const line of lines) {
      if (y < 24) break;
      page.drawText(line, {
        x: 24,
        y,
        size: fontSize,
        font,
        maxWidth: Math.max(120, width - 48),
        color: rgb(0, 0, 0),
        opacity: 0.01,
      });
      y -= lineStep;
    }
  }

  return doc.save();
}
