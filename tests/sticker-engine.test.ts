import { describe, expect, it } from "vitest";
import {
  buildDieCutStickerRgba,
  computeAlphaDistanceField,
} from "@/lib/image/diecut-outline";
import {
  computeStampGeometry,
  computeStampPerforationCenters,
} from "@/lib/image/stamp-mask";
import {
  STICKER_VISUAL_PRESETS,
  applyStickerPreset,
  getStickerPresetById,
  resolveInitialStickerPreset,
  toStickerVisualRailItems,
} from "@/lib/image/sticker-presets";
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

  it("dilates an exact Euclidean vinyl border around an opaque alpha silhouette", () => {
    const w = 31;
    const h = 31;
    const src = new Uint8ClampedArray(w * h * 4);
    // Single opaque red pixel at center (15, 15)
    const centerIdx = (15 * w + 15) * 4;
    src[centerIdx] = 214;
    src[centerIdx + 1] = 85;
    src[centerIdx + 2] = 48;
    src[centerIdx + 3] = 255;

    const field = computeAlphaDistanceField(src, w, h, 32);
    expect(field[15 * w + 15]).toBe(0);
    expect(field[15 * w + 20]).toBeCloseTo(5, 4);
    expect(field[18 * w + 19]).toBeCloseTo(5, 4);

    const dilated = buildDieCutStickerRgba(src, w, h, {
      borderWidthPx: 6,
      borderHex: "#fbf8f3",
    });

    // Center preserves original subject pixel
    expect(dilated[centerIdx]).toBe(214);
    expect(dilated[centerIdx + 3]).toBe(255);

    // Pixel 4px away becomes solid warm-paper vinyl border
    const nearIdx = (15 * w + 19) * 4;
    expect(dilated[nearIdx]).toBe(251);
    expect(dilated[nearIdx + 1]).toBe(248);
    expect(dilated[nearIdx + 2]).toBe(243);
    expect(dilated[nearIdx + 3]).toBe(255);

    // Corner pixel far away stays fully transparent
    expect(dilated[3]).toBe(0);
  });

  it("computes evenly distributed postage stamp teeth and inner artwork window", () => {
    const geo = computeStampGeometry(40, 20, 420, 500, 14, 24);
    expect(geo.horizontalTeeth).toBeGreaterThanOrEqual(8);
    expect(geo.verticalTeeth).toBeGreaterThanOrEqual(10);
    expect(geo.innerX).toBeGreaterThan(geo.outerX + geo.toothRadius);
    expect(geo.innerW).toBeLessThan(geo.outerW);
    expect(geo.innerH).toBeLessThan(geo.outerH);

    const holes = computeStampPerforationCenters(geo);
    expect(holes.length).toBe((geo.horizontalTeeth + geo.verticalTeeth) * 2);
  });

  it("exposes 12 unique sticker visual presets and resolves query deep links safely", () => {
    expect(STICKER_VISUAL_PRESETS.length).toBe(12);
    expect(new Set(STICKER_VISUAL_PRESETS.map((p) => p.id)).size).toBe(12);
    expect(toStickerVisualRailItems().length).toBe(12);

    const stamp = getStickerPresetById("vintage-postage");
    expect(stamp).toBeDefined();
    const applied = applyStickerPreset(DEFAULT_STICKER_CONFIG, stamp!);
    expect(applied.mode).toBe("stamp");
    expect(applied.stampPostmark).toBe(true);

    expect(resolveInitialStickerPreset("holo-starburst").id).toBe(
      "holo-starburst"
    );
    expect(resolveInitialStickerPreset("non-existent-id").id).toBe(
      STICKER_VISUAL_PRESETS[0]!.id
    );
  });
});
