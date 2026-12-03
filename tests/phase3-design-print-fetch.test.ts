import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  buildColourAtlasReport,
  computeWcagContrast,
  extractPaletteFromRgba,
  generateOklchHarmony,
  generateTailwindScale,
  oklchToRgb,
  rgbToHex,
  rgbToOklch,
} from "@/lib/design/colour-engine";
import { renderPrintFxRgba } from "@/lib/media/halftone-engine";
import {
  validateSocialMediaUrl,
  validateWorkerEndpointUrl,
} from "@/lib/media/media-fetch-validation";
import {
  MINI_ZINE_SLOTS,
  computeSaddleStitchSpreads,
  createMiniZinePdf,
  imposeBookletPdf,
} from "@/lib/pdf/impose-engine";
import { getLiveTools, getToolById } from "@/lib/tools/registry";

// Valid minimal 1x1 red PNG
const SAMPLE_1X1_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  )
);

describe("Phase 3 Colour Atlas, OKLCH, Tailwind scale, and WCAG engine", () => {
  it("computes accurate RGB, OKLCH, CMYK, and WCAG contrast for Dittoh crimson", () => {
    const report = buildColourAtlasReport("#d71921");
    expect(report.hex).toBe("#d71921");
    expect(report.rgb).toEqual({ r: 215, g: 25, b: 33 });
    expect(report.contrastWhite).toBeGreaterThan(4.5);
    expect(report.aaWhite).toBe(true);
    expect(report.cmyk.c).toBe(0);
    expect(report.cmyk.m).toBeGreaterThan(80);
    expect(report.oklch.l).toBeGreaterThan(0.45);
    expect(report.oklch.c).toBeGreaterThan(0.15);

    // Round-trip RGB -> OKLCH -> RGB stays tightly accurate
    const roundTrip = oklchToRgb(rgbToOklch({ r: 37, g: 99, b: 235 }));
    expect(Math.abs(roundTrip.r - 37)).toBeLessThanOrEqual(2);
    expect(Math.abs(roundTrip.g - 99)).toBeLessThanOrEqual(2);
    expect(Math.abs(roundTrip.b - 235)).toBeLessThanOrEqual(2);
  });

  it("generates OKLCH harmonies, 11-step Tailwind ramps, and RGBA palette swatches", () => {
    const triadic = generateOklchHarmony("#2563eb", "triadic");
    expect(triadic).toHaveLength(3);
    expect(triadic[0]).toBe("#2563eb");

    const tetradic = generateOklchHarmony("#d71921", "tetradic");
    expect(tetradic).toHaveLength(4);

    const scale = generateTailwindScale("#2563eb");
    expect(scale).toHaveLength(11);
    expect(scale[0]?.step).toBe(50);
    expect(scale[10]?.step).toBe(950);
    expect(scale[0]!.contrastBlack).toBeGreaterThan(10);
    expect(scale[10]!.contrastWhite).toBeGreaterThan(10);
    expect(computeWcagContrast("#000000", "#ffffff")).toBe(21);

    // 4-pixel buffer with 2 distinct solid blocks (crimson & cobalt)
    const rgba = new Uint8ClampedArray([
      215, 25, 33, 255,
      215, 25, 33, 255,
      37, 99, 235, 255,
      37, 99, 235, 255,
    ]);
    const swatches = extractPaletteFromRgba(rgba, 4);
    expect(swatches).toHaveLength(2);
    expect(swatches).toContain(rgbToHex({ r: 215, g: 25, b: 33 }));
    expect(swatches).toContain(rgbToHex({ r: 37, g: 99, b: 235 }));
  });
});

describe("Phase 3 Print Zine & Saddle-Stitch Booklet Imposer engine", () => {
  it("computes padded 2-up saddle-stitch spreads accurately for 6 pages", () => {
    const spreads = computeSaddleStitchSpreads(6);
    // 6 pages -> padded to 8 -> 2 physical sheets -> 4 spreads
    expect(spreads).toHaveLength(4);
    // Sheet 1 front: [page 8 (null pad), page 1 (idx 0)]
    expect(spreads[0]).toEqual({ left: null, right: 0, side: "front", sheet: 1 });
    // Sheet 1 back: [page 2 (idx 1), page 7 (null pad)]
    expect(spreads[1]).toEqual({ left: 1, right: null, side: "back", sheet: 1 });
    // Sheet 2 front: [page 6 (idx 5), page 3 (idx 2)]
    expect(spreads[2]).toEqual({ left: 5, right: 2, side: "front", sheet: 2 });
    // Sheet 2 back: [page 4 (idx 3), page 5 (idx 4)]
    expect(spreads[3]).toEqual({ left: 3, right: 4, side: "back", sheet: 2 });
  });

  it("imposes a multi-page PDF (including blank pages) into 2-up landscape duplex sheets", async () => {
    const src = await PDFDocument.create();
    for (let i = 0; i < 6; i++) {
      const page = src.addPage([300, 420]);
      // Leave page index 2 intentionally blank to ensure empty pages do not throw
      if (i !== 2) {
        page.drawText(`Page ${i + 1}`, { x: 40, y: 200, size: 18 });
      }
    }
    const srcBytes = await src.save();
    const imposed = await imposeBookletPdf(srcBytes, {
      paper: "a4",
      drawFoldMarks: true,
    });
    expect(imposed.sheetCount).toBe(2);
    expect(imposed.spreadCount).toBe(4);

    const outDoc = await PDFDocument.load(imposed.bytes);
    expect(outDoc.getPageCount()).toBe(4);
    const firstSize = outDoc.getPage(0).getSize();
    expect(firstSize.width).toBeGreaterThan(firstSize.height);
  });

  it("builds a valid 1-page landscape 8-page mini-zine PDF with cut/fold guides", async () => {
    expect(MINI_ZINE_SLOTS).toHaveLength(8);
    const slots = Array.from({ length: 8 }, (_, idx) =>
      idx === 0 || idx === 4
        ? { bytes: SAMPLE_1X1_PNG, mime: "image/png" as const }
        : null
    );
    const bytes = await createMiniZinePdf(slots, {
      paper: "letter",
      drawFoldGuides: true,
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBe(792);
    expect(height).toBe(612);
  });
});

describe("Phase 3 Halftone, Dither & Risograph Print FX engine", () => {
  it("renders distinct ink and paper output across all 4 print FX modes", () => {
    const w = 16;
    const h = 16;
    const gradient = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = Math.round((x / (w - 1)) * 255);
        const idx = (y * w + x) * 4;
        gradient[idx] = v;
        gradient[idx + 1] = v;
        gradient[idx + 2] = v;
        gradient[idx + 3] = 255;
      }
    }

    for (const mode of ["halftone", "risograph", "bayer-dither", "atkinson"] as const) {
      const rendered = renderPrintFxRgba(gradient, w, h, {
        mode,
        cellSize: 4,
        contrast: 10,
        inkPrimaryHex: "#d71921",
        inkSecondaryHex: "#1d4ed8",
        paperHex: "#f7f5f0",
        misalignPx: 2,
        grainAmount: 0,
      });

      expect(rendered.length).toBe(w * h * 4);
      let hasNonPaperPixel = false;
      let hasPaperPixel = false;
      for (let i = 0; i < rendered.length; i += 4) {
        const isPaper =
          rendered[i] === 247 && rendered[i + 1] === 245 && rendered[i + 2] === 240;
        if (isPaper) hasPaperPixel = true;
        else hasNonPaperPixel = true;
      }
      expect(hasNonPaperPixel, `${mode} should draw ink`).toBe(true);
      expect(hasPaperPixel, `${mode} should preserve paper`).toBe(true);
    }
  });
});

describe("Phase 3 SSRF-safe social URL validation and registry integration", () => {
  it("allows only public HTTPS YouTube, X/Twitter, and Instagram URLs", () => {
    expect(
      validateSocialMediaUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    ).toMatchObject({ ok: true, platform: "youtube" });
    expect(validateSocialMediaUrl("https://youtu.be/dQw4w9WgXcQ")).toMatchObject({
      ok: true,
      platform: "youtube",
    });
    expect(
      validateSocialMediaUrl("https://x.com/dittoh/status/123456")
    ).toMatchObject({ ok: true, platform: "x" });
    expect(
      validateSocialMediaUrl("https://www.instagram.com/reel/ABC123/")
    ).toMatchObject({ ok: true, platform: "instagram" });

    // SSRF & unsafe protocol blocks
    expect(validateSocialMediaUrl("http://www.youtube.com/watch?v=1").ok).toBe(false);
    expect(validateSocialMediaUrl("https://localhost/video").ok).toBe(false);
    expect(validateSocialMediaUrl("https://127.0.0.1/video").ok).toBe(false);
    expect(validateSocialMediaUrl("https://169.254.169.254/latest/meta-data").ok).toBe(false);
    expect(validateSocialMediaUrl("https://user:pass@youtube.com/watch?v=1").ok).toBe(false);
    expect(validateSocialMediaUrl("https://example.com/clip.mp4").ok).toBe(false);
  });

  it("blocks private hosts and HTTP for server-proxied worker endpoints", () => {
    expect(validateWorkerEndpointUrl("https://worker.dittoh.example/")).toBe(
      "https://worker.dittoh.example"
    );
    expect(validateWorkerEndpointUrl("http://worker.dittoh.example")).toBeNull();
    expect(validateWorkerEndpointUrl("https://localhost:9000")).toBeNull();
    expect(validateWorkerEndpointUrl("https://127.0.0.1:9000")).toBeNull();
    expect(validateWorkerEndpointUrl("https://169.254.169.254")).toBeNull();
    expect(validateWorkerEndpointUrl("https://user:pass@worker.example.com")).toBeNull();
  });

  it("registers all 6 Phase 3 studios as live with honest execution badges", () => {
    const liveIds = getLiveTools().map((t) => t.id);
    for (const id of [
      "design-colour-atlas",
      "design-mockup",
      "print-zine",
      "design-assets",
      "image-halftone",
      "social-downloader",
    ]) {
      expect(liveIds, `Phase 3 tool ${id} must be live`).toContain(id);
    }

    expect(getToolById("social-downloader")?.execution).toBe("network-assist");
    expect(getToolById("design-colour-atlas")?.execution).toBe("local-offline");
    expect(getToolById("print-zine")?.execution).toBe("local-offline");
  });
});
