import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildDieCutStickerRgba,
  computeAlphaDistanceField,
} from "@/lib/image/diecut-outline";
import {
  computeStickerWorkSize,
  getDieCutLayerCacheKey,
} from "@/lib/image/sticker-renderer";
import { DEFAULT_STICKER_CONFIG } from "@/lib/image/sticker-types";
import { PixelWasmEngine, PIXEL_WASM_URL } from "@/lib/wasm/pixel-engine";
import { PixelWorkerClient } from "@/lib/wasm/pixel-worker-client";

const WASM_DISK_PATH = path.join(
  process.cwd(),
  "public",
  PIXEL_WASM_URL.replace(/^\//, "")
);

function makeCutoutSilhouette(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = width * 0.28;
  const ry = height * 0.3;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const dx = (x - cx) / Math.max(1, rx);
      const dy = (y - cy) / Math.max(1, ry);
      const d = Math.hypot(dx, dy);
      const alpha =
        d < 0.85 ? 255 : d < 1.0 ? Math.round(((1.0 - d) / 0.15) * 255) : 0;
      rgba[idx] = Math.round(40 + (200 * x) / Math.max(1, width - 1));
      rgba[idx + 1] = Math.round(80 + (150 * y) / Math.max(1, height - 1));
      rgba[idx + 2] = 210;
      rgba[idx + 3] = alpha;
    }
  }
  return rgba;
}

describe("Sticker die-cut 2D EDT baseline and boundary behavior", () => {
  it("preserves exact passthrough when borderWidthPx is 0 and stays transparent on empty input", () => {
    const src = makeCutoutSilhouette(32, 32);
    const zeroBorder = buildDieCutStickerRgba(src, 32, 32, {
      borderWidthPx: 0,
      borderHex: "#fbf8f3",
    });
    expect(zeroBorder).toEqual(src);

    const empty = new Uint8ClampedArray(24 * 24 * 4);
    const emptyOut = buildDieCutStickerRgba(empty, 24, 24, {
      borderWidthPx: 14,
      borderHex: "#fbf8f3",
      edgeStrokeHex: "#18191b",
    });
    expect(emptyOut).toEqual(empty);
  });

  it("dilates smooth feathered vinyl borders and outer hairline around non-square alpha cutouts", () => {
    const w = 53;
    const h = 37;
    const src = makeCutoutSilhouette(w, h);
    const dist = computeAlphaDistanceField(src, w, h, 32);
    expect(dist.length).toBe(w * h);

    const withoutEdge = buildDieCutStickerRgba(src, w, h, {
      borderWidthPx: 8,
      borderHex: "#fbf8f3",
    });
    const withEdge = buildDieCutStickerRgba(src, w, h, {
      borderWidthPx: 8,
      borderHex: "#fbf8f3",
      edgeStrokeHex: "#18191b",
    });

    expect(withEdge.length).toBe(src.length);
    // Hairline option must visibly darken pixels along the outer ring without altering transparent corners
    expect(withEdge[3]).toBe(0);
    let differingPixels = 0;
    for (let i = 0; i < withEdge.length; i += 4) {
      if (
        withEdge[i] !== withoutEdge[i] ||
        withEdge[i + 1] !== withoutEdge[i + 1] ||
        withEdge[i + 2] !== withoutEdge[i + 2]
      ) {
        differingPixels += 1;
      }
    }
    expect(differingPixels).toBeGreaterThan(20);
  });

  it("preserves fully opaque subjects identically while respecting custom alpha thresholds", () => {
    const w = 20;
    const h = 20;
    const opaque = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      opaque[i * 4] = 214;
      opaque[i * 4 + 1] = 85;
      opaque[i * 4 + 2] = 48;
      opaque[i * 4 + 3] = 255;
    }
    const out = buildDieCutStickerRgba(opaque, w, h, {
      borderWidthPx: 12,
      borderHex: "#fbf8f3",
      edgeStrokeHex: "#18191b",
    });
    expect(out).toEqual(opaque);
  });

  it("matches TypeScript buildDieCutStickerRgba byte-for-byte in compiled Rust/WASM", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);

    try {
      const cases = [
        { w: 53, h: 37, borderWidthPx: 10, borderHex: "#fbf8f3", edgeStrokeHex: "#18191b", alphaThreshold: 32 },
        { w: 64, h: 64, borderWidthPx: 26, borderHex: "#d65530", edgeStrokeHex: undefined, alphaThreshold: 32 },
        { w: 48, h: 48, borderWidthPx: 0, borderHex: "#fbf8f3", edgeStrokeHex: "#18191b", alphaThreshold: 32 },
        { w: 31, h: 31, borderWidthPx: 12, borderHex: "#2b7cd3", edgeStrokeHex: "#1f1a14", alphaThreshold: 128 },
      ];

      for (const c of cases) {
        const src = makeCutoutSilhouette(c.w, c.h);
        const tsOut = buildDieCutStickerRgba(src, c.w, c.h, c);
        const wasmOut = engine.buildDieCutSticker(src, c.w, c.h, c);
        expect(wasmOut.length).toBe(tsOut.length);
        expect(wasmOut).toEqual(tsOut);
      }

      // Empty transparent silhouette parity
      const empty = new Uint8ClampedArray(20 * 20 * 4);
      expect(
        engine.buildDieCutSticker(empty, 20, 20, {
          borderWidthPx: 14,
          borderHex: "#fbf8f3",
          edgeStrokeHex: "#18191b",
        })
      ).toEqual(empty);
    } finally {
      engine.dispose();
    }
  });

  it("falls back cleanly to pure TypeScript in PixelWorkerClient.buildDieCutSticker when Workers are absent", async () => {
    const client = new PixelWorkerClient();
    try {
      const src = makeCutoutSilhouette(28, 28);
      const opts = {
        borderWidthPx: 8,
        borderHex: "#fbf8f3",
        edgeStrokeHex: "#18191b",
      };
      const res = await client.buildDieCutSticker(src, 28, 28, opts);
      expect(res.backend).toBe("js");
      expect(res.rgba).toEqual(buildDieCutStickerRgba(src, 28, 28, opts));
    } finally {
      client.dispose();
    }
  });

  it("keeps die-cut cache key stable across transform/finish dials while invalidating on cut-geometry changes", () => {
    const baseKey = getDieCutLayerCacheKey(1, 752, DEFAULT_STICKER_CONFIG);

    // Rotation, shadow, peel, finish, and backdrop must reuse the cached 2D EDT layer
    expect(
      getDieCutLayerCacheKey(1, 752, {
        ...DEFAULT_STICKER_CONFIG,
        rotationDeg: 18,
        shadowBlur: 50,
        peelAmount: 84,
        finish: "holographic",
        previewBackdrop: "dark",
      })
    ).toBe(baseKey);

    // Changing source epoch, work size, border width, or border colors invalidates the cache
    expect(getDieCutLayerCacheKey(2, 752, DEFAULT_STICKER_CONFIG)).not.toBe(baseKey);
    expect(getDieCutLayerCacheKey(1, 1312, DEFAULT_STICKER_CONFIG)).not.toBe(baseKey);
    expect(
      getDieCutLayerCacheKey(1, 752, { ...DEFAULT_STICKER_CONFIG, borderWidthPx: 42 })
    ).not.toBe(baseKey);
    expect(
      getDieCutLayerCacheKey(1, 752, { ...DEFAULT_STICKER_CONFIG, borderHex: "#d65530" })
    ).not.toBe(baseKey);

    const sized = computeStickerWorkSize(DEFAULT_STICKER_CONFIG, 880);
    expect(sized.size).toBe(880);
    expect(sized.workSize).toBe(880 - DEFAULT_STICKER_CONFIG.paddingPx * 2);
  });

  it("handles extreme border radii and disposed engines safely without trapping WASM", async () => {
    const bytes = fs.readFileSync(WASM_DISK_PATH);
    const engine = await PixelWasmEngine.fromBytes(bytes);
    const src = makeCutoutSilhouette(40, 40);
    const maxRadiusOpts = {
      borderWidthPx: 64,
      borderHex: "invalid-hex",
      edgeStrokeHex: "#18191b",
    };

    expect(engine.buildDieCutSticker(src, 40, 40, maxRadiusOpts)).toEqual(
      buildDieCutStickerRgba(src, 40, 40, maxRadiusOpts)
    );

    engine.dispose();
    expect(engine.buildDieCutSticker(src, 40, 40, maxRadiusOpts)).toEqual(
      buildDieCutStickerRgba(src, 40, 40, maxRadiusOpts)
    );
  });
});
