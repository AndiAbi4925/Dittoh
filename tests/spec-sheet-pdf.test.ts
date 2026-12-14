import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  computeSpecSheetLayout,
  fitAspectRect,
} from "@/lib/export/spec-sheet-layout";
import {
  buildSpecSheetPdfBytes,
  sanitizePdfText,
} from "@/lib/export/spec-sheet-pdf";
import {
  parseHexToRgb01,
  resolveSpecSheetPageBox,
  sanitizeSpecSheetMeta,
  sanitizeSpecSheetSwatches,
} from "@/lib/export/spec-sheet-types";

describe("Editorial Spec Sheet types and layout geometry", () => {
  it("resolves exact A4 and US Letter dimensions in both portrait and landscape", () => {
    const a4p = resolveSpecSheetPageBox("a4", "portrait");
    const a4l = resolveSpecSheetPageBox("a4", "landscape");
    const lp = resolveSpecSheetPageBox("letter", "portrait");
    const ll = resolveSpecSheetPageBox("letter", "landscape");

    expect(a4p.width).toBeCloseTo(595.28, 2);
    expect(a4p.height).toBeCloseTo(841.89, 2);
    expect(a4l.width).toBeCloseTo(841.89, 2);
    expect(a4l.height).toBeCloseTo(595.28, 2);
    expect(lp.width).toBe(612);
    expect(lp.height).toBe(792);
    expect(ll.width).toBe(792);
    expect(ll.height).toBe(612);
  });

  it("parses valid hex swatches, strips invalid entries, and computes non-overlapping bands with 8 crop marks", () => {
    expect(parseHexToRgb01("#d65530")).toEqual([
      214 / 255,
      85 / 255,
      48 / 255,
    ]);
    expect(parseHexToRgb01("#fff")).toEqual([1, 1, 1]);
    expect(parseHexToRgb01("not-a-hex")).toBeNull();

    const meta = sanitizeSpecSheetMeta([
      { label: "Projection", value: "44 deg" },
      { label: " ", value: "ignored" },
      { label: "Local", value: "0 KB" },
    ]);
    expect(meta).toHaveLength(2);

    const swatches = sanitizeSpecSheetSwatches([
      { label: "Signal", hex: "#d65530" },
      { label: "Bad", hex: "xyz" },
    ]);
    expect(swatches).toHaveLength(1);
    expect(swatches[0]?.hex).toBe("#D65530");

    const page = resolveSpecSheetPageBox("a4", "portrait");
    const layout = computeSpecSheetLayout(page, {
      hasSwatches: true,
      metaCount: 6,
    });
    expect(layout.cropMarks).toHaveLength(8);
    expect(layout.swatchBand).not.toBeNull();
    expect(layout.plateBox.height).toBeGreaterThan(200);
    expect(layout.plateBox.y).toBeGreaterThan(
      (layout.swatchBand?.y ?? 0) + (layout.swatchBand?.height ?? 0)
    );

    const fitted = fitAspectRect(1600, 900, layout.plateBox, 12);
    expect(fitted.width / fitted.height).toBeCloseTo(16 / 9, 2);
    expect(fitted.x).toBeGreaterThanOrEqual(layout.plateBox.x);
    expect(fitted.y).toBeGreaterThanOrEqual(layout.plateBox.y);
  });
});

// Minimal valid 1x1 solid orange PNG for embedding tests
const TINY_PNG_BYTES = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  )
);

describe("Editorial Spec Sheet PDF generator (@cantoo/pdf-lib)", () => {
  it("sanitizes Unicode punctuation cleanly into WinAnsi-safe text", () => {
    expect(sanitizePdfText("Plate 01 · 1920×1080 → “4K”")).toBe(
      'Plate 01 | 1920x1080 -> "4K"'
    );
  });

  it("generates valid A4 portrait and US Letter landscape PDF documents with embedded PNG and swatches", async () => {
    const a4Bytes = await buildSpecSheetPdfBytes({
      paper: "a4",
      orientation: "portrait",
      theme: "paper",
      plateCode: "CH 03 | FIG 01",
      studioName: "Isometric Diagram Lab",
      title: "Exploded System Stack · 4K",
      subtitle: "4 parts | Azimuth 44 deg",
      pngBytes: TINY_PNG_BYTES,
      meta: [
        { label: "Projection", value: "44 deg / 29 deg" },
        { label: "Explode", value: "36%" },
      ],
      swatches: [
        { label: "Paper", hex: "#f7f2ea" },
        { label: "Signal", hex: "#d65530" },
      ],
      issuedDate: "2026-12-14",
    });

    expect(a4Bytes.byteLength).toBeGreaterThan(1000);
    const a4Header = Buffer.from(a4Bytes.slice(0, 5)).toString("ascii");
    expect(a4Header).toBe("%PDF-");

    const loadedA4 = await PDFDocument.load(a4Bytes);
    expect(loadedA4.getPageCount()).toBe(1);
    const a4Size = loadedA4.getPage(0).getSize();
    expect(a4Size.width).toBeCloseTo(595.28, 1);
    expect(a4Size.height).toBeCloseTo(841.89, 1);

    const letterBytes = await buildSpecSheetPdfBytes({
      paper: "letter",
      orientation: "landscape",
      theme: "archival",
      plateCode: "CH 03 | CA",
      studioName: "Colour Atlas",
      title: "Brand Palette #D65530",
      meta: [{ label: "OKLCH", value: "oklch(0.61 0.16 36)" }],
    });

    const loadedLetter = await PDFDocument.load(letterBytes);
    expect(loadedLetter.getPageCount()).toBe(1);
    const letterSize = loadedLetter.getPage(0).getSize();
    expect(letterSize.width).toBeCloseTo(792, 1);
    expect(letterSize.height).toBeCloseTo(612, 1);
  });
});
