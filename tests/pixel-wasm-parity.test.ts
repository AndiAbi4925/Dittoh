import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  deterministicHash01,
  renderPrintFxRgba,
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import {
  getSharedPixelWasmEngine,
  PixelWasmEngine,
  PIXEL_WASM_URL,
  resetSharedPixelWasmEngineForTest,
} from "@/lib/wasm/pixel-engine";
import { PixelWorkerClient } from "@/lib/wasm/pixel-worker-client";

const WASM_DISK_PATH = path.join(
  process.cwd(),
  "public",
  PIXEL_WASM_URL.replace(/^\//, "")
);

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

describe("Print FX deterministic baseline and Rust/WASM byte-for-byte parity", () => {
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

  it("ships compiled dittoh_pixel.wasm on disk and matches TypeScript Print FX byte-for-byte across all 5 modes", async () => {
    expect(fs.existsSync(WASM_DISK_PATH)).toBe(true);
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    expect(bytes.byteLength).toBeGreaterThan(4096);
    expect(bytes.byteLength).toBeLessThan(100_000);

    const engine = await PixelWasmEngine.fromBytes(bytes);
    try {
      const w = 83;
      const h = 61;
      const src = makeDeterministicGradient(w, h);
      const configs: PrintFxOptions[] = [
        { ...BASE_PRINT_OPTIONS, mode: "halftone", dotAngleDeg: 0, grainAmount: 0 },
        { ...BASE_PRINT_OPTIONS, mode: "halftone", dotAngleDeg: 45, grainAmount: 18 },
        { ...BASE_PRINT_OPTIONS, mode: "halftone", dotAngleDeg: 22.5, cellSize: 9, grainAmount: 8 },
        { ...BASE_PRINT_OPTIONS, mode: "risograph", misalignPx: 4, grainAmount: 16 },
        { ...BASE_PRINT_OPTIONS, mode: "risograph", misalignPx: -6, grainAmount: 0 },
        { ...BASE_PRINT_OPTIONS, mode: "bayer-dither", cellSize: 8, grainAmount: 10 },
        { ...BASE_PRINT_OPTIONS, mode: "atkinson", contrast: -15, grainAmount: 12 },
        { ...BASE_PRINT_OPTIONS, mode: "atkinson", contrast: 30, grainAmount: 0 },
        { ...BASE_PRINT_OPTIONS, mode: "stipple", cellSize: 5, grainAmount: 14 },
      ];

      for (const cfg of configs) {
        const tsOut = renderPrintFxRgba(src, w, h, cfg);
        const wasmOut = engine.renderPrintFx(src, w, h, cfg);
        expect(wasmOut.length).toBe(tsOut.length);
        expect(wasmOut).toEqual(tsOut);
      }
    } finally {
      engine.dispose();
    }
  });

  it("handles 1x1, non-square edge dimensions, and scratch buffer growth cleanly in WASM", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);
    const modes: PrintFxMode[] = [
      "halftone",
      "risograph",
      "bayer-dither",
      "atkinson",
      "stipple",
    ];
    try {
      for (const [w, h] of [
        [1, 1],
        [3, 5],
        [5, 2],
        [64, 48],
      ] as const) {
        const src = makeDeterministicGradient(w, h);
        for (const mode of modes) {
          const opts: PrintFxOptions = {
            ...BASE_PRINT_OPTIONS,
            mode,
            dotAngleDeg: mode === "halftone" ? 35 : 0,
          };
          const tsOut = renderPrintFxRgba(src, w, h, opts);
          const wasmOut = engine.renderPrintFx(src, w, h, opts);
          expect(wasmOut).toEqual(tsOut);
        }
      }
    } finally {
      engine.dispose();
    }
  });

  it("falls back cleanly to pure TypeScript in PixelWorkerClient when Web Workers are unavailable", async () => {
    const client = new PixelWorkerClient();
    try {
      const src = makeDeterministicGradient(16, 12);
      const res = await client.renderPrintFx(src, 16, 12, BASE_PRINT_OPTIONS);
      expect(res.backend).toBe("js");
      expect(res.rgba).toEqual(renderPrintFxRgba(src, 16, 12, BASE_PRINT_OPTIONS));
    } finally {
      client.dispose();
    }
  });

  it("recovers safely on disposed engines, malformed hex colors, invalid dimensions, and failed WASM fetches", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);

    // Shorthand & malformed hex colors stay 100% consistent with TS hexToRgb
    const src = makeDeterministicGradient(16, 16);
    const funkyOpts: PrintFxOptions = {
      ...BASE_PRINT_OPTIONS,
      inkPrimaryHex: "#123",
      inkSecondaryHex: "not-a-hex",
      paperHex: "#fff",
      mode: "risograph",
    };
    expect(engine.renderPrintFx(src, 16, 16, funkyOpts)).toEqual(
      renderPrintFxRgba(src, 16, 16, funkyOpts)
    );

    // Zero or truncated buffer safely falls back instead of trapping WASM memory
    expect(engine.renderPrintFx(new Uint8ClampedArray(0), 0, 0, BASE_PRINT_OPTIONS).length).toBe(0);
    const truncated = new Uint8ClampedArray(4);
    expect(engine.renderPrintFx(truncated, 4, 4, BASE_PRINT_OPTIONS)).toEqual(
      renderPrintFxRgba(truncated, 4, 4, BASE_PRINT_OPTIONS)
    );

    // Disposed engine transparently falls back to pure-TS output
    engine.dispose();
    engine.dispose();
    expect(engine.renderPrintFx(src, 16, 16, BASE_PRINT_OPTIONS)).toEqual(
      renderPrintFxRgba(src, 16, 16, BASE_PRINT_OPTIONS)
    );

    // Failed URL fetch resolves cleanly to null without unhandled rejection
    resetSharedPixelWasmEngineForTest();
    const unavailable = await getSharedPixelWasmEngine("http://127.0.0.1:1/missing.wasm");
    expect(unavailable).toBeNull();
    resetSharedPixelWasmEngineForTest();
  });
});
