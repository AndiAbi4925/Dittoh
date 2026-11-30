import {
  type CanvasSourceImage,
  renderAsciiToCanvas,
} from "@/lib/ascii/exporters";
import type { AsciiEffectsConfig, AsciiGridResult } from "@/lib/ascii/types";
import {
  buildGifEncodeArgs,
  buildMp4EncodeArgs,
  FfmpegWorkerClient,
  resolveOutputMimeType,
} from "@/lib/video/ffmpeg-client";
import type { VideoExportFormat } from "@/lib/video/types";

export type AsciiMotionStyle =
  | "wave"
  | "cascade"
  | "shimmer"
  | "pulse"
  | "reveal";

export const ASCII_MOTION_STYLES: ReadonlyArray<{
  id: AsciiMotionStyle;
  label: string;
  tagline: string;
}> = [
  { id: "wave", label: "Wave", tagline: "Horizontal luminance ripple" },
  { id: "cascade", label: "Cascade", tagline: "Top-to-bottom scan sweep" },
  { id: "shimmer", label: "Shimmer", tagline: "Subtle twinkling glyph density" },
  { id: "pulse", label: "Pulse", tagline: "Radial breathing glow wave" },
  { id: "reveal", label: "Reveal", tagline: "Dot-matrix line-by-line draw" },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashCell(row: number, col: number): number {
  let h = (row * 374761393 + col * 668265263) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  return (h ^ (h >>> 16)) / 0xffffffff;
}

/**
 * Generates a deterministic seamless-loop animated frame from any static AsciiGridResult.
 * `phase01` loops continuously in [0, 1).
 */
export function buildMotionFrameGrid(
  baseGrid: AsciiGridResult,
  style: AsciiMotionStyle,
  phase01: number,
  ramp: readonly string[] = [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@"]
): AsciiGridResult {
  const { columns, rows } = baseGrid;
  const phase = ((phase01 % 1) + 1) % 1;
  const twoPi = Math.PI * 2;
  const cellRgba = new Uint8ClampedArray(baseGrid.cellRgba);
  const lines = new Array<string>(rows);

  const safeRamp = ramp.length >= 2 ? ramp : [" ", ".", "+", "#"];
  const rampMax = safeRamp.length - 1;
  const rampIndexMap = new Map<string, number>();
  safeRamp.forEach((ch, idx) => {
    if (!rampIndexMap.has(ch)) {
      rampIndexMap.set(ch, idx);
    }
  });

  const cx = (columns - 1) / 2;
  const cy = (rows - 1) / 2;
  const maxDist = Math.max(1, Math.hypot(cx, cy));

  for (let row = 0; row < rows; row += 1) {
    const baseChars = Array.from(baseGrid.lines[row] ?? "");
    const nextChars = new Array<string>(columns);

    for (let col = 0; col < columns; col += 1) {
      const ch = baseChars[col] ?? " ";
      const idx = (row * columns + col) * 4;
      const alpha = baseGrid.cellRgba[idx + 3] ?? 0;

      if (ch === " " || alpha === 0) {
        nextChars[col] = " ";
        cellRgba[idx + 3] = 0;
        continue;
      }

      let boost = 0;
      let hideCell = false;

      if (style === "wave") {
        const wave = Math.sin(twoPi * (col / Math.max(8, columns) * 2 - phase));
        boost = wave * 0.28;
      } else if (style === "cascade") {
        const scanPos = (row / Math.max(1, rows) - phase + 1) % 1;
        const band = Math.exp(-Math.pow((scanPos - 0.5) * 6.5, 2));
        boost = (band - 0.35) * 0.55;
      } else if (style === "shimmer") {
        const seed = hashCell(row, col);
        const twinkle = Math.sin(twoPi * (phase * 2 + seed));
        boost = twinkle * 0.32;
      } else if (style === "pulse") {
        const dist = Math.hypot(col - cx, row - cy) / maxDist;
        const ripple = Math.sin(twoPi * (dist * 1.5 - phase));
        boost = ripple * 0.3;
      } else if (style === "reveal") {
        const progress = phase < 0.72 ? phase / 0.72 : 1;
        const rowNorm = (row + (col / Math.max(1, columns)) * 0.35) / Math.max(1, rows);
        if (rowNorm > progress) {
          hideCell = true;
        } else if (progress - rowNorm < 0.08 && phase < 0.72) {
          boost = 0.45;
        }
      }

      if (hideCell) {
        nextChars[col] = " ";
        cellRgba[idx + 3] = 0;
        continue;
      }

      // Gently shift glyph along the active ramp when present
      const existingIdx = rampIndexMap.get(ch);
      if (existingIdx !== undefined && rampMax >= 2) {
        const delta = Math.round(boost * Math.max(1, rampMax * 0.35));
        const shifted = clamp(existingIdx + delta, 1, rampMax);
        nextChars[col] = safeRamp[shifted] ?? ch;
      } else {
        nextChars[col] = ch;
      }

      // Subtle color luminance modulation so dark/light themes stay crisp
      const scale = clamp(1 + boost * 0.55, 0.52, 1.45);
      cellRgba[idx] = clamp(Math.round((baseGrid.cellRgba[idx] ?? 0) * scale), 0, 255);
      cellRgba[idx + 1] = clamp(Math.round((baseGrid.cellRgba[idx + 1] ?? 0) * scale), 0, 255);
      cellRgba[idx + 2] = clamp(Math.round((baseGrid.cellRgba[idx + 2] ?? 0) * scale), 0, 255);
      cellRgba[idx + 3] = 255;
    }

    lines[row] = nextChars.join("");
  }

  return {
    ...baseGrid,
    lines,
    cellRgba,
  };
}

export interface MotionExportOptions {
  baseGrid: AsciiGridResult;
  style: AsciiMotionStyle;
  format: VideoExportFormat;
  durationSec: number;
  fps: number;
  targetWidthPx: number;
  fontSizePx: number;
  characterSpacingPx: number;
  ramp: readonly string[];
  effects?: Partial<AsciiEffectsConfig>;
  sourceImage?: CanvasSourceImage | null;
  onProgress?: (pct: number, message: string) => void;
  signal?: AbortSignal;
}

export interface MotionExportResult {
  bytes: Uint8Array;
  mimeType: string;
  format: VideoExportFormat;
  width: number;
  height: number;
  frameCount: number;
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error("Could not encode motion frame PNG."));
        return;
      }
      resolve(b);
    }, "image/png");
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Encodes a looping animated GIF or MP4 from any static ASCII grid locally via FFmpeg WASM.
 */
export async function encodeAsciiMotionLoop(
  options: MotionExportOptions
): Promise<MotionExportResult> {
  const fps = clamp(Math.round(options.fps), 6, 12);
  const durationSec = clamp(options.durationSec, 1.5, 4);
  const frameCount = Math.max(12, Math.round(fps * durationSec));
  const safeWidth = clamp(Math.round(options.targetWidthPx), 360, 960);

  const client = new FfmpegWorkerClient();
  const writtenFiles: string[] = [];
  const outName = options.format === "mp4" ? "motion_out.mp4" : "motion_out.gif";

  try {
    options.onProgress?.(8, "Loading local FFmpeg encoder...");
    await client.load(options.signal);

    const renderCanvas = document.createElement("canvas");
    const evenCanvas = document.createElement("canvas");
    let finalWidth = 0;
    let finalHeight = 0;

    for (let i = 0; i < frameCount; i += 1) {
      if (options.signal?.aborted) {
        throw new Error("Motion export cancelled.");
      }

      const phase = i / frameCount;
      const frameGrid = buildMotionFrameGrid(
        options.baseGrid,
        options.style,
        phase,
        options.ramp
      );

      renderAsciiToCanvas(renderCanvas, frameGrid, {
        targetWidthPx: safeWidth,
        fontSizePx: options.fontSizePx,
        characterSpacingPx: options.characterSpacingPx,
        showCheckerboardOnTransparent: false,
        pixelRatio: 1,
        effects: options.effects,
        sourceImage: options.sourceImage,
        forceOpaqueBackgroundHex: "#0a0a0a",
      });

      // H.264 (yuv420p) requires even dimensions
      const ew = Math.max(2, renderCanvas.width & ~1);
      const eh = Math.max(2, renderCanvas.height & ~1);
      finalWidth = ew;
      finalHeight = eh;
      evenCanvas.width = ew;
      evenCanvas.height = eh;
      const eCtx = evenCanvas.getContext("2d");
      if (!eCtx) {
        throw new Error("2D canvas unavailable for motion frame.");
      }
      eCtx.drawImage(renderCanvas, 0, 0, ew, eh);

      const pngBytes = await canvasToPngBytes(evenCanvas);
      const filePath = `m_${String(i + 1).padStart(4, "0")}.png`;
      await client.writeFile(filePath, pngBytes, options.signal);
      writtenFiles.push(filePath);

      const pct = 14 + Math.round(((i + 1) / frameCount) * 56);
      options.onProgress?.(pct, `Rendering frame ${i + 1} / ${frameCount}...`);
    }

    renderCanvas.width = 0;
    renderCanvas.height = 0;
    evenCanvas.width = 0;
    evenCanvas.height = 0;

    options.onProgress?.(
      76,
      `Encoding looping ${options.format.toUpperCase()}...`
    );

    const args =
      options.format === "mp4"
        ? buildMp4EncodeArgs({
            fps,
            pattern: "m_%04d.png",
            outputFile: outName,
          })
        : buildGifEncodeArgs({
            fps,
            paletteMode: "locked-palette",
            pattern: "m_%04d.png",
            outputFile: outName,
          });

    const exitCode = await client.exec(args, 120_000, options.signal);
    if (exitCode !== 0) {
      throw new Error(
        `FFmpeg failed to encode ${options.format.toUpperCase()} (exit ${exitCode}).`
      );
    }

    const bytes = await client.readFile(outName, options.signal);
    options.onProgress?.(100, `Looping ${options.format.toUpperCase()} ready.`);

    return {
      bytes,
      mimeType: resolveOutputMimeType(options.format),
      format: options.format,
      width: finalWidth,
      height: finalHeight,
      frameCount,
    };
  } finally {
    for (const f of writtenFiles) {
      await client.deleteFile(f);
    }
    await client.deleteFile(outName);
    client.terminate();
  }
}
