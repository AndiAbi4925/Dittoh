import { describe, expect, it } from "vitest";
import { traceRgbaToSvg } from "@/lib/image/svg-vectorizer";
import {
  DEFAULT_VECTORIZER_CONFIG,
  VECTORIZER_PRESETS,
  getVectorizerPresetById,
  resolveInitialVectorizerPreset,
  sanitizeVectorizerConfig,
  toVectorizerVisualRailItems,
} from "@/lib/image/svg-vectorizer-types";

function buildSyntheticLogoRgba(w: number, h: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const off = (y * w + x) * 4;
      const dx = x - w / 2;
      const dy = y - h / 2;
      const r = Math.hypot(dx, dy);
      if (r < Math.min(w, h) * 0.22) {
        // Vermilion core
        buf[off] = 214;
        buf[off + 1] = 85;
        buf[off + 2] = 48;
        buf[off + 3] = 255;
      } else if (x > w * 0.15 && x < w * 0.85 && y > h * 0.2 && y < h * 0.8) {
        // Espresso frame
        buf[off] = 31;
        buf[off + 1] = 26;
        buf[off + 2] = 20;
        buf[off + 3] = 255;
      } else {
        // Warm paper background
        buf[off] = 247;
        buf[off + 1] = 242;
        buf[off + 2] = 234;
        buf[off + 3] = 255;
      }
    }
  }
  return buf;
}

describe("Local Image-to-SVG Vectorizer & Path Tracer", () => {
  it("quantizes RGBA artwork into valid multi-layer Vector SVG without NaN coordinates", () => {
    const rgba = buildSyntheticLogoRgba(120, 90);
    const result = traceRgbaToSvg(rgba, 120, 90, {
      colorCount: 4,
      gridCols: 64,
      roundnessPct: 40,
      minRunPx: 1,
      transparentBg: false,
      strokeOutline: false,
      bgHex: "#fbf8f3",
    });

    expect(result.width).toBe(1000);
    expect(result.height).toBe(750);
    expect(result.svg.startsWith("<svg ")).toBe(true);
    expect(result.svg.endsWith("</svg>")).toBe(true);
    expect(result.svg).not.toContain("NaN");
    expect(result.svg).not.toContain("undefined");
    expect(result.pathCount).toBeGreaterThanOrEqual(2);
    expect(result.paletteHex.length).toBeGreaterThanOrEqual(2);
    expect(result.paletteHex.length).toBeLessThanOrEqual(4);
    expect(result.byteSize).toBeGreaterThan(200);
  });

  it("drops dominant background layer and backdrop rect in transparentBg mode", () => {
    const rgba = buildSyntheticLogoRgba(96, 96);
    const opaque = traceRgbaToSvg(rgba, 96, 96, {
      colorCount: 3,
      gridCols: 48,
      transparentBg: false,
    });
    const transparent = traceRgbaToSvg(rgba, 96, 96, {
      colorCount: 3,
      gridCols: 48,
      transparentBg: true,
    });

    expect(opaque.svg).toContain("<rect width=");
    expect(transparent.svg).not.toContain("<rect width=");
    expect(transparent.paletteHex.length).toBeLessThan(opaque.paletteHex.length);
  });

  it("supports outline plotter mode and clamps invalid configs safely", () => {
    const rgba = buildSyntheticLogoRgba(64, 64);
    const outlined = traceRgbaToSvg(rgba, 64, 64, {
      colorCount: 99,
      gridCols: 999,
      roundnessPct: -20,
      strokeOutline: true,
    });
    expect(outlined.svg).toContain('fill-opacity="0.16"');
    expect(outlined.svg).toContain('stroke-width="1.2"');

    const safe = sanitizeVectorizerConfig(
      {
        colorCount: 1,
        gridCols: 5,
        roundnessPct: 250,
        minRunPx: 12,
        bgHex: "not-a-hex",
      },
      DEFAULT_VECTORIZER_CONFIG
    );
    expect(safe.colorCount).toBe(2);
    expect(safe.gridCols).toBe(32);
    expect(safe.roundnessPct).toBe(100);
    expect(safe.minRunPx).toBe(4);
    expect(safe.bgHex).toBe(DEFAULT_VECTORIZER_CONFIG.bgHex);
  });

  it("exposes valid trace presets and VisualPresetRail items", () => {
    expect(VECTORIZER_PRESETS.length).toBe(6);
    expect(getVectorizerPresetById("riso-3")?.config.colorCount).toBe(3);
    expect(resolveInitialVectorizerPreset("blueprint").id).toBe("blueprint");
    expect(resolveInitialVectorizerPreset("unknown").id).toBe("editorial-4");

    const rail = toVectorizerVisualRailItems();
    expect(rail.length).toBe(6);
    for (const item of rail) {
      expect(item.glyph.length).toBeGreaterThanOrEqual(2);
      expect(item.bgHex.startsWith("#")).toBe(true);
    }
  });
});
