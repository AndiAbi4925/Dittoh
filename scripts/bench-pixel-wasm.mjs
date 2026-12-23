#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

const ROOT = process.cwd();
const WASM_PATH = path.join(ROOT, "public/wasm/pixel/dittoh_pixel.wasm");

function makeSyntheticPhoto(width, height, withAlphaCutout = false) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = width * 0.34;
  const ry = height * 0.36;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const nx = x / width;
      const ny = y / height;
      const wave = Math.sin(nx * 18) * Math.cos(ny * 14);
      rgba[idx] = Math.max(0, Math.min(255, Math.round(40 + 185 * nx + 30 * wave)));
      rgba[idx + 1] = Math.max(0, Math.min(255, Math.round(35 + 170 * ny - 25 * wave)));
      rgba[idx + 2] = Math.max(0, Math.min(255, Math.round(210 - 150 * nx * ny + 20 * wave)));
      if (withAlphaCutout) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = Math.hypot(dx, dy);
        rgba[idx + 3] = d < 0.92 ? 255 : d < 1.0 ? Math.round(((1.0 - d) / 0.08) * 255) : 0;
      } else {
        rgba[idx + 3] = 255;
      }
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
  let out;
  for (let i = 0; i < warmup; i += 1) out = fn();
  const samples = [];
  for (let i = 0; i < iters; i += 1) {
    const t0 = performance.now();
    out = fn();
    samples.push(performance.now() - t0);
  }
  return { median: medianMs(samples), out };
}

function checkParity(a, b) {
  if (a.length !== b.length) return { exact: false, maxDiff: 255 };
  let maxDiff = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = Math.abs(a[i] - b[i]);
    if (d > maxDiff) maxDiff = d;
  }
  return { exact: maxDiff === 0, maxDiff };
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
    const diecut = await server.ssrLoadModule("/src/lib/image/diecut-outline.ts");
    const ascii = await server.ssrLoadModule("/src/lib/ascii/engine.ts");
    const asciiPresets = await server.ssrLoadModule("/src/lib/ascii/presets.ts");
    const wasmMod = await server.ssrLoadModule("/src/lib/wasm/pixel-engine.ts");

    const wasmBytes = fs.existsSync(WASM_PATH) ? fs.readFileSync(WASM_PATH) : null;
    const engine = wasmBytes ? await wasmMod.PixelWasmEngine.fromBytes(wasmBytes) : null;

    const img1200 = makeSyntheticPhoto(1200, 900, false);
    const img2400 = makeSyntheticPhoto(2400, 1800, false);
    const cutout1200 = makeSyntheticPhoto(1200, 1200, true);
    const cutout2400 = makeSyntheticPhoto(2400, 2400, true);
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
    console.log(
      wasmBytes
        ? `WASM binary: public/wasm/pixel/dittoh_pixel.wasm (${wasmBytes.byteLength} bytes)`
        : "WASM binary: missing (JS baseline only)"
    );

    const cases = [
      { label: "halftone 45deg (1200x900 + grain)", cfg: { ...opts, mode: "halftone", dotAngleDeg: 45 } },
      { label: "risograph 2-ink (1200x900 + grain)", cfg: { ...opts, mode: "risograph" } },
      { label: "atkinson 1-bit (1200x900 + grain)", cfg: { ...opts, mode: "atkinson" } },
    ];

    for (const c of cases) {
      const js = runBench(() => halftone.renderPrintFxRgba(img1200, 1200, 900, c.cfg));
      if (engine) {
        const wasm = runBench(() => engine.renderPrintFx(img1200, 1200, 900, c.cfg));
        const parity = checkParity(js.out, wasm.out);
        const speedup = (js.median / Math.max(0.01, wasm.median)).toFixed(2);
        console.log(
          `${c.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms  WASM=${String(wasm.median).padStart(6)}ms  speedup=${speedup}x  maxDiff=${parity.maxDiff}`
        );
      } else {
        console.log(`${c.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms`);
      }
    }

    const diecutCases = [
      {
        label: "sticker die-cut 2D EDT (1200x1200)",
        buf: cutout1200,
        w: 1200,
        h: 1200,
        opts: { borderWidthPx: 26, borderHex: "#fbf8f3", edgeStrokeHex: "#18191b" },
        iters: 11,
      },
      {
        label: "sticker die-cut 2D EDT (2400x2400 2K)",
        buf: cutout2400,
        w: 2400,
        h: 2400,
        opts: { borderWidthPx: 48, borderHex: "#fbf8f3", edgeStrokeHex: "#18191b" },
        iters: 5,
      },
    ];

    for (const dc of diecutCases) {
      const js = runBench(() => diecut.buildDieCutStickerRgba(dc.buf, dc.w, dc.h, dc.opts), 2, dc.iters);
      if (engine) {
        const wasm = runBench(() => engine.buildDieCutSticker(dc.buf, dc.w, dc.h, dc.opts), 2, dc.iters);
        const parity = checkParity(js.out, wasm.out);
        const speedup = (js.median / Math.max(0.01, wasm.median)).toFixed(2);
        console.log(
          `${dc.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms  WASM=${String(wasm.median).padStart(6)}ms  speedup=${speedup}x  maxDiff=${parity.maxDiff}`
        );
      } else {
        console.log(`${dc.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms`);
      }
    }

    const baseAscii = {
      ...asciiPresets.DEFAULT_ASCII_SETTINGS,
      effects: { ...asciiPresets.DEFAULT_ASCII_EFFECTS },
      presetId: "braille",
      ditherMode: "bayer-4x4",
    };
    const asciiCases = [
      { label: "ascii braille 2x4 (1200x900, 140c)", buf: img1200, w: 1200, h: 900, cols: 140, iters: 11 },
      { label: "ascii braille 2x4 (2400x1800, 240c)", buf: img2400, w: 2400, h: 1800, cols: 240, iters: 7 },
    ];
    for (const ac of asciiCases) {
      const cfg = { ...baseAscii, columns: ac.cols };
      const js = runBench(() => ascii.convertRgbaToAsciiGrid(ac.buf, ac.w, ac.h, cfg), 2, ac.iters);
      if (engine) {
        const wasm = runBench(
          () => ascii.convertRgbaToAsciiGrid(ac.buf, ac.w, ac.h, cfg, engine),
          2,
          ac.iters
        );
        const exact = js.out.lines.join("\n") === wasm.out.lines.join("\n");
        const speedup = (js.median / Math.max(0.01, wasm.median)).toFixed(2);
        console.log(
          `${ac.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms  WASM=${String(wasm.median).padStart(6)}ms  speedup=${speedup}x  exact=${exact}`
        );
      } else {
        console.log(`${ac.label.padEnd(38)} JS=${String(js.median).padStart(6)}ms`);
      }
    }

    engine?.dispose();
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
