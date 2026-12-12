import { describe, expect, it } from "vitest";
import {
  STICKER_SHAPES,
  computePolygonVertices,
  computeShapeBounds,
  computeStarVertices,
} from "@/lib/image/sticker-shapes";
import {
  DEFAULT_STICKER_CONFIG,
  clampStickerNumber,
  sanitizeStickerConfig,
} from "@/lib/image/sticker-types";

describe("Sticker & Stamp Cutter Lab core engine", () => {
  it("clamps and sanitizes sticker configuration bounds cleanly", () => {
    expect(clampStickerNumber(999, 0, 64)).toBe(64);
    expect(clampStickerNumber(-12, 0, 64)).toBe(0);
    expect(clampStickerNumber(Number.NaN, 10, 20)).toBe(10);

    const sanitized = sanitizeStickerConfig({
      borderWidthPx: 200,
      rotationDeg: -90,
      shadowBlur: -5,
      peelAmount: 140,
      stampTitle: "A".repeat(80),
      stampValue: "123456789012345",
    });

    expect(sanitized.borderWidthPx).toBe(64);
    expect(sanitized.rotationDeg).toBe(-25);
    expect(sanitized.shadowBlur).toBe(0);
    expect(sanitized.peelAmount).toBe(100);
    expect(sanitized.stampTitle.length).toBe(24);
    expect(sanitized.stampValue.length).toBe(10);
    expect(sanitized.mode).toBe(DEFAULT_STICKER_CONFIG.mode);
  });

  it("computes polygon, starburst, and aspect-locked shape bounds accurately", () => {
    expect(STICKER_SHAPES.length).toBe(7);

    const hex = computePolygonVertices(100, 100, 50, 6);
    expect(hex.length).toBe(6);
    for (const pt of hex) {
      const dist = Math.hypot(pt.x - 100, pt.y - 100);
      expect(dist).toBeCloseTo(50, 4);
    }

    const star = computeStarVertices(100, 100, 60, 30, 8);
    expect(star.length).toBe(16);
    expect(Math.hypot(star[0]!.x - 100, star[0]!.y - 100)).toBeCloseTo(60, 4);
    expect(Math.hypot(star[1]!.x - 100, star[1]!.y - 100)).toBeCloseTo(30, 4);

    const vertical = computeShapeBounds("vertical", 400, 400);
    expect(vertical.height).toBe(400);
    expect(vertical.width).toBeLessThan(vertical.height);

    const pill = computeShapeBounds("pill", 400, 400);
    expect(pill.width).toBe(400);
    expect(pill.height).toBeLessThan(pill.width);
  });
});
