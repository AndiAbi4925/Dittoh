import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { convertRgbaToAsciiGrid } from "@/lib/ascii/engine";
import { DEFAULT_ASCII_SETTINGS } from "@/lib/ascii/presets";
import type { AsciiConversionSettings, AsciiDitherMode } from "@/lib/ascii/types";
import { PixelWasmEngine, PIXEL_WASM_URL } from "@/lib/wasm/pixel-engine";

const WASM_DISK_PATH = path.join(
  process.cwd(),
  "public",
  PIXEL_WASM_URL.replace(/^\//, "")
);

const QUADRANT_CHARS = [
  " ", "▘", "▝", "▀",
  "▖", "▌", "▞", "▛",
  "▗", "▚", "▐", "▜",
  "▄", "▙", "▟", "█",
];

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

  it("matches TypeScript Braille 2x4 and Quadrants 2x2 character-for-character in compiled Rust/WASM", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);

    try {
      const src = makeTestPortrait(120, 90, false);
      const cases: Array<{
        presetId: "braille" | "quadrants";
        ditherMode: AsciiDitherMode;
        ditherCode: 0 | 1 | 2 | 3;
        darkBg: boolean;
        invert: boolean;
        brightness: number;
        contrast: number;
        gamma: number;
      }> = [
        { presetId: "braille", ditherMode: "none", ditherCode: 0, darkBg: false, invert: false, brightness: 0, contrast: 0, gamma: 1 },
        { presetId: "braille", ditherMode: "bayer-4x4", ditherCode: 1, darkBg: false, invert: false, brightness: 10, contrast: 20, gamma: 1.2 },
        { presetId: "braille", ditherMode: "bayer-8x8", ditherCode: 2, darkBg: true, invert: true, brightness: -12, contrast: -15, gamma: 0.85 },
        { presetId: "braille", ditherMode: "floyd-steinberg", ditherCode: 3, darkBg: false, invert: false, brightness: 0, contrast: 15, gamma: 1.0 },
        { presetId: "quadrants", ditherMode: "bayer-4x4", ditherCode: 1, darkBg: true, invert: false, brightness: 5, contrast: 10, gamma: 1.1 },
      ];

      for (const c of cases) {
        const settings: AsciiConversionSettings = {
          ...DEFAULT_ASCII_SETTINGS,
          presetId: c.presetId,
          columns: 40,
          ditherMode: c.ditherMode,
          dithering: c.ditherMode !== "none",
          colorMode: "custom",
          customBackgroundHex: c.darkBg ? "#0a0a0a" : "#ffffff",
          transparentBackground: false,
          invert: c.invert,
          brightness: c.brightness,
          contrast: c.contrast,
          gamma: c.gamma,
        };
        const tsGrid = convertRgbaToAsciiGrid(src, 120, 90, settings);
        const opaque = new Uint8Array(tsGrid.columns * tsGrid.rows).fill(1);
        const masks = engine.computeAsciiSpatialMasks(src, 120, 90, opaque, {
          columns: tsGrid.columns,
          rows: tsGrid.rows,
          isBraille: c.presetId === "braille",
          alphaThreshold: settings.alphaThreshold,
          brightness: settings.brightness,
          contrast: settings.contrast,
          gamma: settings.gamma,
          darkBackground: c.darkBg,
          invert: c.invert,
          alphaSilhouetteFallback: false,
          ditherCode: c.ditherCode,
        });

        expect(masks).not.toBeNull();
        const wasmLines: string[] = [];
        for (let r = 0; r < tsGrid.rows; r += 1) {
          let rowStr = "";
          const off = r * tsGrid.columns;
          for (let col = 0; col < tsGrid.columns; col += 1) {
            const m = masks![off + col] ?? 0;
            rowStr +=
              c.presetId === "braille"
                ? m === 0
                  ? " "
                  : String.fromCharCode(0x2800 + m)
                : (QUADRANT_CHARS[m] ?? " ");
          }
          wasmLines.push(rowStr);
        }
        expect(wasmLines).toEqual(tsGrid.lines);
      }
    } finally {
      engine.dispose();
    }
  });

  it("integrates seamlessly through convertRgbaToAsciiGrid accelerator hook including transparent cutouts", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);

    try {
      const cutout = makeTestPortrait(120, 90, true);
      for (const presetId of ["braille", "quadrants"] as const) {
        const settings: AsciiConversionSettings = {
          ...DEFAULT_ASCII_SETTINGS,
          presetId,
          columns: 48,
          transparentBackground: true,
          ditherMode: "bayer-4x4",
          brightness: 4,
          contrast: 12,
          gamma: 1.05,
        };
        const tsGrid = convertRgbaToAsciiGrid(cutout, 120, 90, settings);
        const wasmGrid = convertRgbaToAsciiGrid(cutout, 120, 90, settings, engine);

        expect(wasmGrid.columns).toBe(tsGrid.columns);
        expect(wasmGrid.rows).toBe(tsGrid.rows);
        expect(wasmGrid.lines).toEqual(tsGrid.lines);
        expect(wasmGrid.cellRgba).toEqual(tsGrid.cellRgba);
        expect(wasmGrid.backgroundColorHex).toBe(tsGrid.backgroundColorHex);
        expect(wasmGrid.defaultForegroundHex).toBe(tsGrid.defaultForegroundHex);
      }
    } finally {
      engine.dispose();
    }
  });

  it("handles alpha-silhouette fallback parity and transparently falls back to JS if accelerator is disposed", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);

    // Pure white square on transparent background triggers alpha-silhouette fallback
    const w = 32;
    const h = 32;
    const whiteCutout = new Uint8ClampedArray(w * h * 4);
    for (let y = 8; y < 24; y += 1) {
      for (let x = 8; x < 24; x += 1) {
        const idx = (y * w + x) * 4;
        whiteCutout[idx] = 255;
        whiteCutout[idx + 1] = 255;
        whiteCutout[idx + 2] = 255;
        whiteCutout[idx + 3] = 255;
      }
    }
    const settings: AsciiConversionSettings = {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "braille",
      columns: 16,
      aspectRatioCorrection: 1.0,
      transparentBackground: true,
      colorMode: "custom",
      customForegroundHex: "#000000",
      ditherMode: "none",
    };

    const tsGrid = convertRgbaToAsciiGrid(whiteCutout, w, h, settings);
    const wasmGrid = convertRgbaToAsciiGrid(whiteCutout, w, h, settings, engine);
    expect(wasmGrid.lines).toEqual(tsGrid.lines);

    // Disposed engine returns null masks -> convertRgbaToAsciiGrid falls back cleanly to TS
    engine.dispose();
    expect(
      engine.computeAsciiSpatialMasks(whiteCutout, w, h, new Uint8Array(16 * 16).fill(1), {
        columns: 16,
        rows: 16,
        isBraille: true,
        alphaThreshold: 24,
        brightness: 0,
        contrast: 0,
        gamma: 1,
        darkBackground: false,
        invert: false,
        alphaSilhouetteFallback: false,
        ditherCode: 0,
      })
    ).toBeNull();
    const fallbackGrid = convertRgbaToAsciiGrid(whiteCutout, w, h, settings, engine);
    expect(fallbackGrid.lines).toEqual(tsGrid.lines);
  });
});
