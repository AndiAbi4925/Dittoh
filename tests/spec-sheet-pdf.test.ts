import { describe, expect, it } from "vitest";
import {
  computeSpecSheetLayout,
  fitAspectRect,
} from "@/lib/export/spec-sheet-layout";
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
