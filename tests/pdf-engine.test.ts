import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  annotatePdfBuffer,
  compressPdfStructureOnly,
  createPdfFromImageBuffers,
  formatPageLabel,
  organizePdfBuffers,
  parsePageRanges,
  protectPdfBuffer,
  signPdfBuffer,
  splitPdfBuffer,
  unlockPdfBuffer,
} from "@/lib/pdf/pdf-operations";

// Valid 1x1 red PNG
const SAMPLE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const SAMPLE_PNG_BYTES = Uint8Array.from(
  Buffer.from(SAMPLE_PNG_BASE64, "base64")
);

async function makeBlankPdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Page ${i + 1}`, { x: 40, y: 540, size: 18 });
  }
  return doc.save();
}

describe("Client-side PDF operations engine", () => {
  it("parses page ranges and formats Arabic, Roman, and Alpha page labels", () => {
    expect(parsePageRanges("1-3, 5, 7-8", 8)).toEqual([
      [0, 1, 2],
      [4],
      [6, 7],
    ]);
    expect(formatPageLabel(4, 10, "roman-lower", "{n} / {N}")).toBe("iv / x");
    expect(formatPageLabel(2, 5, "alpha-upper", "Page {n}")).toBe("Page B");
  });

  it("creates a multi-page PDF from PNG buffers with A4 and 3mm bleed", async () => {
    const bytes = await createPdfFromImageBuffers(
      [
        { bytes: SAMPLE_PNG_BYTES, mime: "image/png", name: "a.png" },
        { bytes: SAMPLE_PNG_BYTES, mime: "image/png", name: "b.png" },
      ],
      {
        pageSize: "a4",
        orientation: "portrait",
        fit: "contain",
        marginMm: 10,
        addBleed3mm: true,
      }
    );

    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBe(2);
    const { width } = loaded.getPage(0).getSize();
    // A4 width (595.28pt) + 6mm bleed (~17pt)
    expect(width).toBeGreaterThan(608);
  });

  it("merges, reorders, rotates, and splits PDF documents cleanly", async () => {
    const pdfA = await makeBlankPdf(2);
    const pdfB = await makeBlankPdf(2);

    const organized = await organizePdfBuffers([pdfA, pdfB], [
      { id: "1", sourceIndex: 1, pageIndex: 0, rotation: 90 },
      { id: "2", sourceIndex: 0, pageIndex: 1, rotation: 180 },
      { id: "3", sourceIndex: 0, pageIndex: 0, rotation: 0 },
    ]);

    const mergedDoc = await PDFDocument.load(organized);
    expect(mergedDoc.getPageCount()).toBe(3);
    expect(mergedDoc.getPage(0).getRotation().angle).toBe(90);
    expect(mergedDoc.getPage(1).getRotation().angle).toBe(180);

    const rangeParts = await splitPdfBuffer(organized, "ranges", {
      ranges: "1-2, 3",
      stem: "deck",
    });
    expect(rangeParts).toHaveLength(2);
    expect((await PDFDocument.load(rangeParts[0]!.bytes)).getPageCount()).toBe(2);
    expect((await PDFDocument.load(rangeParts[1]!.bytes)).getPageCount()).toBe(1);

    const everyParts = await splitPdfBuffer(organized, "every");
    expect(everyParts).toHaveLength(3);
  });

  it("stamps page numbers, watermarks, signatures, and structure-compresses PDFs", async () => {
    const base = await makeBlankPdf(2);

    const stamped = await annotatePdfBuffer(base, {
      enablePageNumbers: true,
      numberFormat: "arabic",
      numberTemplate: "{n} / {N}",
      numberPosition: "bottom-center",
      startNumber: 1,
      numberFontSize: 11,
      marginPt: 24,
      enableWatermark: true,
      watermarkText: "CONFIDENTIAL",
      watermarkOpacity: 0.2,
      watermarkAngle: 45,
      watermarkFontSize: 42,
      watermarkColorHex: "#d71921",
    });
    expect((await PDFDocument.load(stamped)).getPageCount()).toBe(2);

    const signed = await signPdfBuffer(stamped, [
      {
        pageIndex: 0,
        pngBytes: SAMPLE_PNG_BYTES,
        xRatio: 0.6,
        yRatio: 0.8,
        widthRatio: 0.25,
        aspectRatio: 0.4,
      },
    ]);
    expect((await PDFDocument.load(signed)).getPageCount()).toBe(2);

    const compacted = await compressPdfStructureOnly(signed);
    expect((await PDFDocument.load(compacted)).getPageCount()).toBe(2);
  });

  it("encrypts a PDF with AES-256 and unlocks it locally with the password", async () => {
    const base = await makeBlankPdf(2);

    const encrypted = await protectPdfBuffer(base, {
      userPassword: "dittoh-secret-2026",
      allowPrinting: true,
      allowCopying: false,
      allowModifying: false,
    });

    // Encrypted PDF trailer must contain /Encrypt dictionary
    const rawAscii = Buffer.from(encrypted).toString("latin1");
    expect(rawAscii).toContain("/Encrypt");

    // Loading without password must throw
    await expect(PDFDocument.load(encrypted)).rejects.toThrow();

    // Unlocking with the correct password succeeds and produces an unencrypted PDF
    const unlocked = await unlockPdfBuffer(encrypted, "dittoh-secret-2026");
    const unlockedRaw = Buffer.from(unlocked).toString("latin1");
    expect(unlockedRaw).not.toContain("/Encrypt");

    const unlockedDoc = await PDFDocument.load(unlocked);
    expect(unlockedDoc.getPageCount()).toBe(2);
  });
});
