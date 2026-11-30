import { describe, expect, it } from "vitest";
import { convertRgbaToAsciiGrid } from "@/lib/ascii/engine";
import {
  exportAsciiAsAnsi,
  exportAsciiAsReactComponent,
} from "@/lib/ascii/exporters";
import {
  ASCII_PALETTES,
  ASCII_PRESETS,
  ASCII_RECIPES,
  applyRecipeToSettings,
  DEFAULT_ASCII_SETTINGS,
} from "@/lib/ascii/presets";
import {
  decodeShareableRecipe,
  encodeShareableRecipe,
} from "@/lib/ascii/storage";
import { applyCorsHeaders, evaluateApiCors } from "@/lib/cors";
import { transformDecodedImage } from "@/lib/media/transform";
import type { DecodedImagePayload } from "@/lib/media/types";

function makeGradientRgba(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const v = Math.round((x / Math.max(1, width - 1)) * 255);
      rgba[idx] = v;
      rgba[idx + 1] = Math.round((y / Math.max(1, height - 1)) * 255);
      rgba[idx + 2] = 255 - v;
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

describe("Studio v2 ASCII engine upgrades", () => {
  it("exposes 12 character presets, 8 palettes, and 10 one-click recipes", () => {
    expect(ASCII_PRESETS.length).toBe(12);
    expect(ASCII_PALETTES.length).toBe(8);
    expect(ASCII_RECIPES.length).toBe(10);
  });

  it("renders 2x4 Unicode Braille and 2x2 Quadrant spatial blocks", () => {
    const rgba = makeGradientRgba(24, 16);

    const braille = convertRgbaToAsciiGrid(rgba, 24, 16, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "braille",
      columns: 12,
      aspectRatioCorrection: 0.5,
    });
    const brailleChars = braille.lines.join("");
    expect([...brailleChars].some((ch) => ch.charCodeAt(0) >= 0x2800 && ch.charCodeAt(0) <= 0x28ff)).toBe(true);

    const quadrants = convertRgbaToAsciiGrid(rgba, 24, 16, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "quadrants",
      columns: 12,
      aspectRatioCorrection: 0.5,
    });
    const quadChars = quadrants.lines.join("");
    expect([...quadChars].some((ch) => "▘▝▀▖▌▞▛▗▚▐▜▄▙▟█".includes(ch))).toBe(true);
  });

  it("renders Sobel directional edge characters on sharp high-contrast shapes", () => {
    const w = 20;
    const h = 20;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const idx = (y * w + x) * 4;
        const inside = x >= 6 && x <= 14 && y >= 6 && y <= 14;
        const v = inside ? 10 : 245;
        rgba[idx] = v;
        rgba[idx + 1] = v;
        rgba[idx + 2] = v;
        rgba[idx + 3] = 255;
      }
    }

    const edge = convertRgbaToAsciiGrid(rgba, w, h, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "edge",
      columns: 20,
      aspectRatioCorrection: 1.0,
    });
    const all = edge.lines.join("");
    expect(all.includes("|") || all.includes("-")).toBe(true);
  });

  it("supports Atkinson and Bayer ordered dithering modes", () => {
    const w = 16;
    const h = 8;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      rgba[i * 4] = 140;
      rgba[i * 4 + 1] = 140;
      rgba[i * 4 + 2] = 140;
      rgba[i * 4 + 3] = 255;
    }

    for (const ditherMode of ["atkinson", "bayer-4x4", "bayer-8x8"] as const) {
      const grid = convertRgbaToAsciiGrid(rgba, w, h, {
        ...DEFAULT_ASCII_SETTINGS,
        presetId: "custom",
        customCharacters: " #",
        columns: 16,
        aspectRatioCorrection: 1.0,
        ditherMode,
      });
      const unique = new Set(grid.lines.join(""));
      expect(unique.size).toBe(2);
    }
  });

  it("applies curated palettes and fixes QA-002 white-on-white transparent PNGs in Photo Colors", () => {
    const rgba = makeGradientRgba(12, 8);
    const amber = convertRgbaToAsciiGrid(rgba, 12, 8, {
      ...DEFAULT_ASCII_SETTINGS,
      paletteId: "amber-crt",
      columns: 12,
    });
    expect(amber.backgroundColorHex).toBe("#0e0802");

    // QA-002: Pure white transparent PNG in Photo Colors with solid default white background
    const w = 10;
    const h = 10;
    const whiteStar = new Uint8ClampedArray(w * h * 4);
    for (let y = 3; y < 7; y += 1) {
      for (let x = 3; x < 7; x += 1) {
        const idx = (y * w + x) * 4;
        whiteStar[idx] = 255;
        whiteStar[idx + 1] = 255;
        whiteStar[idx + 2] = 255;
        whiteStar[idx + 3] = 255;
      }
    }
    const fixed = convertRgbaToAsciiGrid(whiteStar, w, h, {
      ...DEFAULT_ASCII_SETTINGS,
      presetId: "minimal",
      columns: 10,
      aspectRatioCorrection: 1.0,
      colorMode: "original",
      customBackgroundHex: "#ffffff",
      transparentBackground: false,
    });
    expect(fixed.autoContrastBackgroundApplied).toBe(true);
    expect(fixed.backgroundColorHex).toBe("#0a0a0a");
    expect(fixed.lines[4]?.charAt(4)).toBe("#");
  });

  it("exports valid TrueColor ANSI and React TSX components and round-trips shareable recipes", () => {
    const rgba = makeGradientRgba(12, 8);
    const recipeSettings = applyRecipeToSettings(
      DEFAULT_ASCII_SETTINGS,
      ASCII_RECIPES[2]!
    );
    const grid = convertRgbaToAsciiGrid(rgba, 12, 8, {
      ...recipeSettings,
      columns: 12,
    });

    const ansi = exportAsciiAsAnsi(grid);
    expect(ansi).toContain("\x1b[38;2;");
    expect(ansi).toContain("\x1b[0m");

    const tsx = exportAsciiAsReactComponent(grid, "Test Art");
    expect(tsx).toContain("export function DittohAsciiArt");
    expect(tsx).toContain("aria-label=\"Test Art\"");

    const token = encodeShareableRecipe(recipeSettings);
    const decoded = decodeShareableRecipe(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.paletteId).toBe("amber-crt");
    expect(decoded?.effects?.scanlines).toBe(36);
  });

  it("rotates, flips, and aspect-crops decoded RGBA buffers accurately", () => {
    const payload: DecodedImagePayload = {
      width: 4,
      height: 2,
      originalWidth: 4,
      originalHeight: 2,
      wasDownsampled: false,
      rgba: makeGradientRgba(4, 2),
      format: "png",
      kind: "raster",
    };

    const rotated = transformDecodedImage(payload, {
      rotationDeg: 90,
      flipHorizontal: false,
      aspectCrop: "original",
    });
    expect(rotated.width).toBe(2);
    expect(rotated.height).toBe(4);

    const square = transformDecodedImage(payload, {
      rotationDeg: 0,
      flipHorizontal: true,
      aspectCrop: "1:1",
    });
    expect(square.width).toBe(2);
    expect(square.height).toBe(2);
  });

  it("fixes QA-001 loopback host CORS alias and QA-004 DELETE method header", () => {
    const decision = evaluateApiCors({
      method: "POST",
      originHeader: "http://127.0.0.1:3199",
      requestUrl: "http://localhost:3199/api/telemetry",
      hostHeader: "127.0.0.1:3199",
    });
    expect(decision.allowed).toBe(true);
    expect(decision.allowOrigin).toBe("http://127.0.0.1:3199");

    const headers = new Headers();
    applyCorsHeaders(headers, decision.allowOrigin);
    expect(headers.get("Access-Control-Allow-Methods")).toContain("DELETE");
  });
});
