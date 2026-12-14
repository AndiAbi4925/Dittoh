import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  buildSampleOcrPdfBytes,
  buildSearchableOverlayPdf,
} from "@/lib/pdf/pdf-ocr-engine";
import {
  countSearchMatches,
  countWords,
  formatOcrMarkdown,
  summarizeOcrPages,
  type PdfOcrPageResult,
} from "@/lib/pdf/pdf-ocr-types";

describe("Local PDF OCR & Searchable Text Layer Engine", () => {
  it("builds a valid 2-page A4 sample PDF and embeds an invisible searchable text overlay", async () => {
    const sampleBytes = await buildSampleOcrPdfBytes();
    expect(sampleBytes.byteLength).toBeGreaterThan(1000);

    const parsedSample = await PDFDocument.load(sampleBytes);
    expect(parsedSample.getPageCount()).toBe(2);

    const editedPages: PdfOcrPageResult[] = [
      {
        pageNumber: 1,
        text: "Invoice #DT-2026-0419\nClient: Studio Koto\nTotal: $1,480.00",
        wordCount: 7,
        method: "manual-edit",
      },
      {
        pageNumber: 2,
        text: "Offline verification checklist complete for archive indexing.",
        wordCount: 7,
        method: "pdf-text-layer",
      },
    ];

    const searchableBytes = await buildSearchableOverlayPdf(
      sampleBytes,
      editedPages
    );
    expect(searchableBytes.byteLength).toBeGreaterThan(sampleBytes.byteLength);

    const parsedOut = await PDFDocument.load(searchableBytes);
    expect(parsedOut.getPageCount()).toBe(2);
  });

  it("counts words, matches case-insensitive search queries, and formats clean Markdown", () => {
    const pages: PdfOcrPageResult[] = [
      {
        pageNumber: 1,
        text: "Dittoh runs local PDF OCR inside browser RAM.",
        wordCount: countWords("Dittoh runs local PDF OCR inside browser RAM."),
        method: "pdf-text-layer",
      },
      {
        pageNumber: 2,
        text: "Local archive exports searchable PDF and Markdown.",
        wordCount: countWords("Local archive exports searchable PDF and Markdown."),
        method: "browser-text-detector",
      },
    ];

    const summary = summarizeOcrPages(pages);
    expect(summary.pageCount).toBe(2);
    expect(summary.searchablePages).toBe(2);
    expect(summary.totalWords).toBe(15);

    expect(countSearchMatches(pages, "pdf")).toBe(2);
    expect(countSearchMatches(pages, "LOCAL")).toBe(2);
    expect(countSearchMatches(pages, "   ")).toBe(0);

    const md = formatOcrMarkdown("receipt-2026.pdf", pages);
    expect(md).toContain("# receipt-2026.pdf");
    expect(md).toContain("## Page 1");
    expect(md).toContain("## Page 2");
    expect(md).toContain("0 KB uploaded");
  });
});
