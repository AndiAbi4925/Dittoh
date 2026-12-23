import { describe, expect, it } from "vitest";
import {
  deterministicHash01,
  renderPrintFxRgba,
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";

function makeDeterministicGradient(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const nx = width > 1 ? x / (width - 1) : 0.5;
      const ny = height > 1 ? y / (height - 1) : 0.5;
      rgba[idx] = Math.round(25 + 215 * nx);
      rgba[idx + 1] = Math.round(30 + 195 * ny);
      rgba[idx + 2] = Math.round(220 - 170 * nx * ny);
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

const BASE_PRINT_OPTIONS: PrintFxOptions = {
  mode: "halftone",
  cellSize: 6,
  contrast: 15,
  inkPrimaryHex: "#18191b",
  inkSecondaryHex: "#ff5722",
  paperHex: "#f5f4f0",
  misalignPx: 4,
  grainAmount: 16,
  dotAngleDeg: 45,
};

describe("Print FX deterministic baseline and edge cases", () => {
  it("produces uniform, deterministic SplitMix32 hash values in [0, 1)", () => {
    const first = deterministicHash01(0);
    expect(first).toBe(deterministicHash01(0));
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(1);

    let sum = 0;
    const n = 2000;
    for (let i = 0; i < n; i += 1) {
      const v = deterministicHash01(i);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      sum += v;
    }
    const mean = sum / n;
    expect(mean).toBeGreaterThan(0.45);
    expect(mean).toBeLessThan(0.55);
  });

  it("renders deterministic, opaque RGBA frames across all 5 Print FX modes and angles", () => {
    const w = 47;
    const h = 35;
    const src = makeDeterministicGradient(w, h);
    const configs: PrintFxOptions[] = [
      { ...BASE_PRINT_OPTIONS, mode: "halftone", dotAngleDeg: 0, grainAmount: 0 },
      { ...BASE_PRINT_OPTIONS, mode: "halftone", dotAngleDeg: 45, grainAmount: 16 },
      { ...BASE_PRINT_OPTIONS, mode: "risograph", misalignPx: -5, grainAmount: 12 },
      { ...BASE_PRINT_OPTIONS, mode: "bayer-dither", cellSize: 8, grainAmount: 0 },
      { ...BASE_PRINT_OPTIONS, mode: "atkinson", contrast: -15, grainAmount: 10 },
      { ...BASE_PRINT_OPTIONS, mode: "stipple", cellSize: 5, grainAmount: 14 },
    ];

    for (const cfg of configs) {
      const passA = renderPrintFxRgba(src, w, h, cfg);
      const passB = renderPrintFxRgba(src, w, h, cfg);
      expect(passA.length).toBe(w * h * 4);
      expect(passA).toEqual(passB);
      for (let i = 3; i < passA.length; i += 4) {
        expect(passA[i]).toBe(255);
      }
    }
  });

  it("handles 1x1 and tiny non-square dimensions without out-of-bounds failures", () => {
    const modes: PrintFxMode[] = [
      "halftone",
      "risograph",
      "bayer-dither",
      "atkinson",
      "stipple",
    ];
    for (const [w, h] of [
      [1, 1],
      [3, 5],
      [5, 2],
    ] as const) {
      const src = makeDeterministicGradient(w, h);
      for (const mode of modes) {
        const out = renderPrintFxRgba(src, w, h, {
          ...BASE_PRINT_OPTIONS,
          mode,
          dotAngleDeg: mode === "halftone" ? 30 : 0,
        });
        expect(out.length).toBe(w * h * 4);
        expect(out[3]).toBe(255);
      }
    }
  });
});
