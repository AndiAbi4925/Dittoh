import { describe, expect, it } from "vitest";
import { convertRgbaToAsciiGrid } from "@/lib/ascii/engine";
import {
  ASCII_MOTION_STYLES,
  buildMotionFrameGrid,
} from "@/lib/ascii/motion";
import { DEFAULT_ASCII_SETTINGS } from "@/lib/ascii/presets";
import {
  BANNER_FONTS,
  DEFAULT_BANNER_SETTINGS,
  renderTextBannerToAsciiGrid,
} from "@/lib/text/banner-engine";

describe("Tier 3 Text Banner Studio and Still-Photo Motion Loop engines", () => {
  it("renders all 8 self-hosted banner fonts with valid grid dimensions and colors", () => {
    expect(BANNER_FONTS.length).toBe(8);

    for (const font of BANNER_FONTS) {
      const grid = renderTextBannerToAsciiGrid({
        ...DEFAULT_BANNER_SETTINGS,
        text: "DITTOH",
        fontId: font.id,
        paletteId: "amber-crt",
      });
      expect(grid.columns).toBeGreaterThan(10);
      expect(grid.rows).toBeGreaterThanOrEqual(3);
      expect(grid.backgroundColorHex).toBe("#0e0802");
      expect(grid.lines.join("").trim().length).toBeGreaterThan(0);
    }
  });

  it("wraps text banners cleanly with single, double, and ascii frame borders and multi-line alignment", () => {
    const doubleBox = renderTextBannerToAsciiGrid({
      ...DEFAULT_BANNER_SETTINGS,
      text: "HI\nDITTOH",
      fontId: "block",
      align: "center",
      border: "double",
    });

    expect(doubleBox.lines[0]?.startsWith("╔")).toBe(true);
    expect(doubleBox.lines[0]?.endsWith("╗")).toBe(true);
    expect(doubleBox.lines[doubleBox.rows - 1]?.startsWith("╚")).toBe(true);

    const asciiBox = renderTextBannerToAsciiGrid({
      ...DEFAULT_BANNER_SETTINGS,
      text: "OK",
      fontId: "retro-hash",
      border: "ascii",
    });
    expect(asciiBox.lines[0]?.startsWith("+")).toBe(true);
    expect(asciiBox.lines[0]?.endsWith("+")).toBe(true);
  });

  it("generates seamless looping animated frames across all 5 motion patterns", () => {
    expect(ASCII_MOTION_STYLES.length).toBe(5);

    const w = 16;
    const h = 10;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      rgba[i * 4] = 80;
      rgba[i * 4 + 1] = 140;
      rgba[i * 4 + 2] = 200;
      rgba[i * 4 + 3] = 255;
    }

    const baseGrid = convertRgbaToAsciiGrid(rgba, w, h, {
      ...DEFAULT_ASCII_SETTINGS,
      columns: 16,
      aspectRatioCorrection: 1.0,
    });

    for (const style of ASCII_MOTION_STYLES) {
      const f0 = buildMotionFrameGrid(baseGrid, style.id, 0);
      const fMid = buildMotionFrameGrid(baseGrid, style.id, 0.5);
      const fLoop = buildMotionFrameGrid(baseGrid, style.id, 1.0);

      expect(f0.columns).toBe(baseGrid.columns);
      expect(f0.rows).toBe(baseGrid.rows);
      // Seamless loop: phase 0 and phase 1 produce identical output
      expect(fLoop.lines).toEqual(f0.lines);
      // Reveal starts mostly blank at phase 0 and reveals progressively by phase 0.5
      if (style.id === "reveal") {
        const visible0 = f0.lines.join("").replaceAll(" ", "").length;
        const visibleMid = fMid.lines.join("").replaceAll(" ", "").length;
        expect(visibleMid).toBeGreaterThan(visible0);
      }
    }
  });
});
