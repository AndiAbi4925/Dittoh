import { hexToRgb } from "@/lib/design/colour-engine";

export type PrintFxMode = "halftone" | "risograph" | "bayer-dither" | "atkinson";

export interface PrintFxOptions {
  mode: PrintFxMode;
  cellSize: number;
  contrast: number;
  inkPrimaryHex: string;
  inkSecondaryHex: string;
  paperHex: string;
  misalignPx: number;
  grainAmount: number;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function applyContrast01(lum01: number, contrast: number): number {
  const factor = 1 + contrast / 50;
  return Math.max(0, Math.min(1, (lum01 - 0.5) * factor + 0.5));
}

function lumaAt(rgba: Uint8ClampedArray, width: number, x: number, y: number): number {
  const idx = (y * width + x) * 4;
  const r = rgba[idx] ?? 255;
  const g = rgba[idx + 1] ?? 255;
  const b = rgba[idx + 2] ?? 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Pure RGBA pixel renderer for Halftone dots, 2-Ink Risograph with offset
 * misregistration, Bayer 4x4 ordered dither, and 1-bit Atkinson dither.
 */
export function renderPrintFxRgba(
  sourceRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: PrintFxOptions
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  const paper = hexToRgb(options.paperHex);
  const ink1 = hexToRgb(options.inkPrimaryHex);
  const ink2 = hexToRgb(options.inkSecondaryHex);

  // Fill paper base
  for (let i = 0; i < out.length; i += 4) {
    out[i] = paper.r;
    out[i + 1] = paper.g;
    out[i + 2] = paper.b;
    out[i + 3] = 255;
  }

  const cell = Math.max(2, Math.min(24, Math.round(options.cellSize)));

  if (options.mode === "halftone") {
    for (let cy = 0; cy < height; cy += cell) {
      for (let cx = 0; cx < width; cx += cell) {
        let sum = 0;
        let count = 0;
        const maxY = Math.min(height, cy + cell);
        const maxX = Math.min(width, cx + cell);
        for (let y = cy; y < maxY; y++) {
          for (let x = cx; x < maxX; x++) {
            sum += lumaAt(sourceRgba, width, x, y);
            count += 1;
          }
        }
        const lum = applyContrast01(sum / Math.max(1, count), options.contrast);
        const darkness = 1 - lum;
        const radius = (cell * 0.56) * Math.sqrt(darkness);
        const midX = cx + cell / 2;
        const midY = cy + cell / 2;
        const r2 = radius * radius;

        for (let y = cy; y < maxY; y++) {
          for (let x = cx; x < maxX; x++) {
            const dx = x + 0.5 - midX;
            const dy = y + 0.5 - midY;
            if (dx * dx + dy * dy <= r2) {
              const idx = (y * width + x) * 4;
              out[idx] = ink1.r;
              out[idx + 1] = ink1.g;
              out[idx + 2] = ink1.b;
            }
          }
        }
      }
    }
  } else if (options.mode === "risograph") {
    const shift = Math.max(-16, Math.min(16, Math.round(options.misalignPx)));
    for (let y = 0; y < height; y++) {
      const bayerRow = BAYER_4X4[y & 3]!;
      for (let x = 0; x < width; x++) {
        const thresh = ((bayerRow[x & 3] ?? 0) + 0.5) / 16;

        // Primary ink channel (red/warm shadow weight)
        const srcIdx1 = (y * width + x) * 4;
        const r1 = (sourceRgba[srcIdx1] ?? 255) / 255;
        const g1 = (sourceRgba[srcIdx1 + 1] ?? 255) / 255;
        const b1 = (sourceRgba[srcIdx1 + 2] ?? 255) / 255;
        const lum1 = applyContrast01(0.55 * r1 + 0.35 * g1 + 0.1 * b1, options.contrast);
        const hit1 = 1 - lum1 > thresh;

        // Secondary ink channel shifted by (shift, -shift/2) for tactile riso misregistration
        const sx = Math.max(0, Math.min(width - 1, x - shift));
        const sy = Math.max(0, Math.min(height - 1, y + Math.round(shift / 2)));
        const srcIdx2 = (sy * width + sx) * 4;
        const r2 = (sourceRgba[srcIdx2] ?? 255) / 255;
        const g2 = (sourceRgba[srcIdx2 + 1] ?? 255) / 255;
        const b2 = (sourceRgba[srcIdx2 + 2] ?? 255) / 255;
        const lum2 = applyContrast01(0.15 * r2 + 0.45 * g2 + 0.4 * b2, options.contrast);
        const hit2 = 1 - lum2 > thresh * 0.92;

        let rr = paper.r;
        let gg = paper.g;
        let bb = paper.b;

        // Multiply overprint simulation
        if (hit1) {
          rr = Math.round((rr * ink1.r) / 255);
          gg = Math.round((gg * ink1.g) / 255);
          bb = Math.round((bb * ink1.b) / 255);
        }
        if (hit2) {
          rr = Math.round((rr * ink2.r) / 255);
          gg = Math.round((gg * ink2.g) / 255);
          bb = Math.round((bb * ink2.b) / 255);
        }

        const outIdx = (y * width + x) * 4;
        out[outIdx] = rr;
        out[outIdx + 1] = gg;
        out[outIdx + 2] = bb;
      }
    }
  } else if (options.mode === "bayer-dither") {
    const scale = Math.max(1, Math.min(8, Math.round(cell / 2)));
    for (let y = 0; y < height; y++) {
      const bayerRow = BAYER_4X4[Math.floor(y / scale) & 3]!;
      for (let x = 0; x < width; x++) {
        const lum = applyContrast01(lumaAt(sourceRgba, width, x, y), options.contrast);
        const threshold = ((bayerRow[Math.floor(x / scale) & 3] ?? 0) + 0.5) / 16;
        if (lum < threshold) {
          const idx = (y * width + x) * 4;
          out[idx] = ink1.r;
          out[idx + 1] = ink1.g;
          out[idx + 2] = ink1.b;
        }
      }
    }
  } else {
    // Classic 1-bit Atkinson error diffusion
    const buf = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        buf[y * width + x] = applyContrast01(
          lumaAt(sourceRgba, width, x, y),
          options.contrast
        );
      }
    }

    const pushErr = (x: number, y: number, err: number) => {
      if (x >= 0 && x < width && y >= 0 && y < height) {
        buf[y * width + x] = (buf[y * width + x] ?? 0) + err;
      }
    };

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const oldVal = buf[y * width + x] ?? 0;
        const newVal = oldVal < 0.5 ? 0 : 1;
        const err = (oldVal - newVal) / 8;

        if (newVal === 0) {
          const idx = (y * width + x) * 4;
          out[idx] = ink1.r;
          out[idx + 1] = ink1.g;
          out[idx + 2] = ink1.b;
        }

        pushErr(x + 1, y, err);
        pushErr(x + 2, y, err);
        pushErr(x - 1, y + 1, err);
        pushErr(x, y + 1, err);
        pushErr(x + 1, y + 1, err);
        pushErr(x, y + 2, err);
      }
    }
  }

  // Deterministic subtle tactile paper grain
  if (options.grainAmount > 0) {
    const amp = Math.min(40, options.grainAmount * 0.4);
    for (let i = 0; i < out.length; i += 4) {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const noise = ((seed - Math.floor(seed)) - 0.5) * 2 * amp;
      out[i] = clampByte((out[i] ?? 0) + noise);
      out[i + 1] = clampByte((out[i + 1] ?? 0) + noise);
      out[i + 2] = clampByte((out[i + 2] ?? 0) + noise);
    }
  }

  return out;
}
