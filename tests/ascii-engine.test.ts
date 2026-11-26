import { describe, expect, it } from "vitest";
import {
  applyTonalAdjustments,
  computeAsciiRows,
  convertRgbaToAsciiGrid,
} from "@/lib/ascii/engine";
import { DEFAULT_ASCII_SETTINGS, sanitizeCharacterRamp } from "@/lib/ascii/presets";
import type { AsciiConversionSettings } from "@/lib/ascii/types";

function makeSolidQuadRgba(): Uint8ClampedArray {
  // 4x2 image:
  // row 0: [black, black, white, white]
  // row 1: [red,   green, transparent, blue]
  const rgba = new Uint8ClampedArray(4 * 2 * 4);
  const pixels: Array<[number, number, number, number]> = [
    [0, 0, 0, 255],
    [0, 0, 0, 255],
    [255, 255, 255, 255],
    [255, 255, 255, 255],
    [220, 20, 20, 255],
    [20, 200, 20, 255],
    [120, 120, 120, 0],
    [20, 20, 220, 255],
  ];

  pixels.forEach(([r, g, b, a], i) => {
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = a;
  });

  return rgba;
}

describe("ASCII engine and tonal math", () => {
  it("clamps row calculation and applies tonal adjustments safely", () => {
    expect(computeAsciiRows(1000, 500, 100, 0.5)).toBe(25);
    expect(computeAsciiRows(10, 10000, 300, 1.0)).toBe(480);

    expect(applyTonalAdjustments(0.5, 100, 0, 1)).toBe(1);
    expect(applyTonalAdjustments(0.5, -100, 0, 1)).toBe(0);
    expect(applyTonalAdjustments(0.8, 0, 80, 1)).toBeGreaterThan(0.8);
    expect(applyTonalAdjustments(0.5, 0, 0, 2.0)).toBeGreaterThan(0.5);
  });

  it("strips control characters from custom character ramps", () => {
    const cleaned = sanitizeCharacterRamp("\u0000\n .+*#\u0007");
    expect(cleaned.join("")).toBe(" .+*#");

    const fallback = sanitizeCharacterRamp("a");
    expect(fallback.length).toBeGreaterThanOrEqual(2);
  });

  it("maps monochrome luminance, invert flag, and alpha transparency spaces accurately", () => {
    const rgba = makeSolidQuadRgba();
    const settings: AsciiConversionSettings = {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "binary",
      columns: 8,
      aspectRatioCorrection: 0.5,
      transparentBackground: false,
      invert: false,
    };

    const normal = convertRgbaToAsciiGrid(rgba, 4, 2, settings);
    expect(normal.columns).toBe(8);
    expect(normal.rows).toBe(2);
    // Row 0 left columns are black (darkest -> '1' in " 01" on light background), right are white (' ').
    expect(normal.lines[0]?.slice(0, 2)).toBe("11");
    expect(normal.lines[0]?.slice(-2)).toBe("  ");

    const inverted = convertRgbaToAsciiGrid(rgba, 4, 2, {
      ...settings,
      invert: true,
    });
    expect(inverted.lines[0]?.slice(0, 2)).toBe("  ");
    expect(inverted.lines[0]?.slice(-2)).toBe("11");

    // Transparent cell in row 1 col 2 (mapped around col indices 4..5 in 8-col output) stays space & alpha 0.
    const transparentCellIdx = (1 * 8 + 4) * 4;
    expect(normal.lines[1]?.charAt(4)).toBe(" ");
    expect(normal.cellRgba[transparentCellIdx + 3]).toBe(0);
  });

  it("preserves original pixel RGB and applies custom FG/BG hex sanitization", () => {
    const rgba = makeSolidQuadRgba();
    const original = convertRgbaToAsciiGrid(rgba, 4, 2, {
      ...DEFAULT_ASCII_SETTINGS,
      columns: 8,
      aspectRatioCorrection: 0.5,
      colorMode: "original",
      transparentBackground: true,
    });

    expect(original.backgroundColorHex).toBeNull();
    // Red pixel sampled into row 1 cols 0..1
    const redIdx = (1 * 8 + 0) * 4;
    expect(original.cellRgba[redIdx]).toBeGreaterThan(180);
    expect(original.cellRgba[redIdx + 1]).toBeLessThan(40);

    const custom = convertRgbaToAsciiGrid(rgba, 4, 2, {
      ...DEFAULT_ASCII_SETTINGS,
      columns: 8,
      aspectRatioCorrection: 0.5,
      colorMode: "custom",
      customForegroundHex: "#d71921",
      customBackgroundHex: "#000000",
      transparentBackground: false,
    });

    expect(custom.backgroundColorHex).toBe("#000000");
    expect(custom.defaultForegroundHex).toBe("#d71921");
    expect(custom.cellRgba[redIdx]).toBe(215);
    expect(custom.cellRgba[redIdx + 1]).toBe(25);
    expect(custom.cellRgba[redIdx + 2]).toBe(33);
  });

  it("diffuses quantization error across mid-tone cells when dithering is enabled", () => {
    const width = 12;
    const height = 6;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i += 1) {
      rgba[i * 4] = 150;
      rgba[i * 4 + 1] = 150;
      rgba[i * 4 + 2] = 150;
      rgba[i * 4 + 3] = 255;
    }

    const baseSettings: AsciiConversionSettings = {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "custom",
      customCharacters: " #",
      columns: 12,
      aspectRatioCorrection: 1.0,
      dithering: false,
    };

    const flat = convertRgbaToAsciiGrid(rgba, width, height, baseSettings);
    const dithered = convertRgbaToAsciiGrid(rgba, width, height, {
      ...baseSettings,
      dithering: true,
    });

    const flatUniqueChars = new Set(flat.lines.join(""));
    const ditheredUniqueChars = new Set(dithered.lines.join(""));

    expect(flatUniqueChars.size).toBe(1);
    expect(ditheredUniqueChars.size).toBe(2);
    expect(ditheredUniqueChars.has(" ")).toBe(true);
    expect(ditheredUniqueChars.has("#")).toBe(true);
  });

  it("renders pure white shapes on transparent PNG backgrounds instead of collapsing to spaces", () => {
    // 10x10 transparent canvas with a pure white 4x4 star/block in the center
    const width = 10;
    const height = 10;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 3; y < 7; y += 1) {
      for (let x = 3; x < 7; x += 1) {
        const idx = (y * width + x) * 4;
        rgba[idx] = 255;
        rgba[idx + 1] = 255;
        rgba[idx + 2] = 255;
        rgba[idx + 3] = 255;
      }
    }

    const result = convertRgbaToAsciiGrid(rgba, width, height, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "minimal",
      columns: 10,
      aspectRatioCorrection: 1.0,
      colorMode: "custom",
      customForegroundHex: "#000000",
      customBackgroundHex: "#ffffff",
      transparentBackground: true,
      invert: false,
    });

    // Transparent corners remain empty spaces
    expect(result.lines[0]?.charAt(0)).toBe(" ");
    expect(result.lines[9]?.charAt(9)).toBe(" ");
    // Opaque pure-white center renders dense visible glyph ('#')
    expect(result.lines[4]?.charAt(4)).toBe("#");
    expect(result.lines[5]?.charAt(5)).toBe("#");
  });

  it("renders pure black shapes on transparent PNG backgrounds when using a dark background", () => {
    const width = 8;
    const height = 8;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 2; y < 6; y += 1) {
      for (let x = 2; x < 6; x += 1) {
        const idx = (y * width + x) * 4;
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 255;
      }
    }

    const result = convertRgbaToAsciiGrid(rgba, width, height, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "minimal",
      columns: 8,
      aspectRatioCorrection: 1.0,
      colorMode: "custom",
      customForegroundHex: "#ffffff",
      customBackgroundHex: "#000000",
      transparentBackground: false,
      invert: false,
    });

    expect(result.lines[0]?.charAt(0)).toBe(" ");
    expect(result.lines[3]?.charAt(3)).toBe("#");
  });
});
