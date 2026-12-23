#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

const ROOT = process.cwd();
const WASM_PATH = path.join(ROOT, "public/wasm/pixel/dittoh_pixel.wasm");

function makeSyntheticPhoto(width, height) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const nx = x / width;
      const ny = y / height;
      const wave = Math.sin(nx * 18) * Math.cos(ny * 14);
      rgba[idx] = Math.max(0, Math.min(255, Math.round(40 + 185 * nx + 30 * wave)));
      rgba[idx + 1] = Math.max(0, Math.min(255, Math.round(35 + 170 * ny - 25 * wave)));
      rgba[idx + 2] = Math.max(0, Math.min(255, Math.round(210 - 150 * nx * ny + 20 * wave)));
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

function medianMs(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const val = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Number(val.toFixed(2));
}

function runBench(fn, warmup = 3, iters = 11) {
  for (let i = 0; i < warmup; i += 1) fn();
  const samples = [];
  for (let i = 0; i < iters; i += 1) {
    const t0 = performance.now();
    fn();
    samples.push(performance.now() - t0);
  }
  return medianMs(samples);
}

async function main() {
  const { createServer } = await import("vite");
  const server = await createServer({
    root: ROOT,
    logLevel: "error",
    resolve: { alias: { "@": path.join(ROOT, "src") } },
    server: { middlewareMode: true },
  });

  try {
    const halftone = await server.ssrLoadModule("/src/lib/media/halftone-engine.ts");
    const img1200 = makeSyntheticPhoto(1200, 900);
    const opts = {
      cellSize: 6,
      contrast: 15,
      inkPrimaryHex: "#18191b",
      inkSecondaryHex: "#ff5722",
      paperHex: "#f5f4f0",
      misalignPx: 4,
      grainAmount: 18,
    };

    console.log("=== Dittoh Pixel Kernel Benchmark (Node/V8) ===");
    const hasWasm = fs.existsSync(WASM_PATH);
    console.log(
      hasWasm
        ? `WASM binary: ${WASM_PATH} (${fs.statSync(WASM_PATH).size} bytes)`
        : "WASM binary: not built yet (JS baseline only)"
    );

    const jsHalftone45 = runBench(() =>
      halftone.renderPrintFxRgba(img1200, 1200, 900, { ...opts, mode: "halftone", dotAngleDeg: 45 })
    );
    const jsRiso = runBench(() =>
      halftone.renderPrintFxRgba(img1200, 1200, 900, { ...opts, mode: "risograph" })
    );
    const jsAtkinson = runBench(() =>
      halftone.renderPrintFxRgba(img1200, 1200, 900, { ...opts, mode: "atkinson" })
    );

    console.log(`halftone 45deg (1200x900 + grain)  JS=${jsHalftone45}ms`);
    console.log(`risograph 2-ink (1200x900 + grain) JS=${jsRiso}ms`);
    console.log(`atkinson 1-bit (1200x900 + grain)  JS=${jsAtkinson}ms`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
