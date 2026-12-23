import { describe, expect, it } from "vitest";
import { convertRgbaToAsciiGrid } from "@/lib/ascii/engine";
import { DEFAULT_ASCII_SETTINGS } from "@/lib/ascii/presets";
import type { AsciiConversionSettings, AsciiDitherMode } from "@/lib/ascii/types";

function makeTestPortrait(width: number, height: number, withCutout = false): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const nx = x / Math.max(1, width - 1);
      const ny = y / Math.max(1, height - 1);
      const wave = Math.sin(nx * 12) * Math.cos(ny * 9);
      rgba[idx] = Math.max(0, Math.min(255, Math.round(35 + 190 * nx + 25 * wave)));
      rgba[idx + 1] = Math.max(0, Math.min(255, Math.round(45 + 160 * ny - 20 * wave)));
      rgba[idx + 2] = Math.max(0, Math.min(255, Math.round(215 - 150 * nx * ny)));
      if (withCutout) {
        const dx = (x - width * 0.5) / (width * 0.35);
        const dy = (y - height * 0.5) / (height * 0.35);
        rgba[idx + 3] = Math.hypot(dx, dy) < 0.9 ? 255 : 0;
      } else {
        rgba[idx + 3] = 255;
      }
    }
  }
  return rgba;
}

describe("ASCII Braille 2x4 and Quadrants 2x2 spatial baseline behavior", () => {
  it("renders valid Unicode Braille (U+2800..U+28FF) across all dither modes", () => {
    const src = makeTestPortrait(96, 72, false);
    const ditherModes: AsciiDitherMode[] = [
      "none",
      "bayer-4x4",
      "bayer-8x8",
      "floyd-steinberg",
      "atkinson",
    ];

    for (const ditherMode of ditherModes) {
      const settings: AsciiConversionSettings = {
        ...DEFAULT_ASCII_SETTINGS,
        presetId: "braille",
        columns: 32,
        ditherMode,
        brightness: 8,
        contrast: 15,
        gamma: 1.15,
      };
      const grid = convertRgbaToAsciiGrid(src, 96, 72, settings);
      expect(grid.columns).toBe(32);
      expect(grid.lines.length).toBe(grid.rows);

      let brailleCount = 0;
      for (const line of grid.lines) {
        expect(line.length).toBe(32);
        for (let i = 0; i < line.length; i += 1) {
          const code = line.charCodeAt(i);
          if (code !== 0x20) {
            expect(code).toBeGreaterThanOrEqual(0x2801);
            expect(code).toBeLessThanOrEqual(0x28ff);
            brailleCount += 1;
          }
        }
      }
      expect(brailleCount).toBeGreaterThan(20);
    }
  });

  it("renders 2x2 Quadrant block characters and preserves transparent cutout corners", () => {
    const src = makeTestPortrait(80, 80, true);
    const grid = convertRgbaToAsciiGrid(src, 80, 80, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "quadrants",
      columns: 24,
      transparentBackground: true,
      ditherMode: "bayer-4x4",
    });

    // Transparent corners stay empty spaces with alpha = 0
    expect(grid.lines[0]?.charAt(0)).toBe(" ");
    expect(grid.cellRgba[3]).toBe(0);
    const nonSpaceChars = grid.lines.join("").replace(/ /g, "").length;
    expect(nonSpaceChars).toBeGreaterThan(20);
  });
});
