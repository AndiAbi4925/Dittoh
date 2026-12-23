import {
  resolveEffectiveDitherMode,
  resolvePaletteDefinition,
  resolvePresetRamp,
} from "@/lib/ascii/presets";
import type {
  AsciiConversionSettings,
  AsciiDitherMode,
  AsciiGridResult,
} from "@/lib/ascii/types";
import { normalizeHexColor, parseHexToRgb } from "@/lib/media/colors";
import type {
  AsciiSpatialDitherCode,
  AsciiSpatialMasksOptions,
} from "@/lib/wasm/pixel-engine";

export interface AsciiSpatialAccelerator {
  computeAsciiSpatialMasks(
    sourceRgba: Uint8ClampedArray,
    srcWidth: number,
    srcHeight: number,
    cellOpaque: Uint8Array,
    options: AsciiSpatialMasksOptions
  ): Uint8Array | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const BAYER_8X8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

const QUADRANT_CHARS = [
  " ", "▘", "▝", "▀",
  "▖", "▌", "▞", "▛",
  "▗", "▚", "▐", "▜",
  "▄", "▙", "▟", "█",
];

const BRAILLE_BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const;

function orderedDitherOffset(
  mode: AsciiDitherMode,
  row: number,
  col: number
): number {
  if (mode === "bayer-4x4") {
    const threshold = (BAYER_4X4[((row & 3) << 2) | (col & 3)] ?? 0) / 16 - 0.5;
    return threshold;
  }
  if (mode === "bayer-8x8") {
    const threshold = (BAYER_8X8[((row & 7) << 3) | (col & 7)] ?? 0) / 64 - 0.5;
    return threshold;
  }
  return 0;
}

export function computeAsciiRows(
  srcWidth: number,
  srcHeight: number,
  columns: number,
  aspectRatioCorrection: number
): number {
  if (srcWidth <= 0 || srcHeight <= 0) {
    return 1;
  }
  const safeColumns = clamp(Math.round(columns), 8, 300);
  const safeAspect = clamp(aspectRatioCorrection, 0.25, 1.5);
  const rows = Math.round((srcHeight / srcWidth) * safeColumns * safeAspect);
  return clamp(rows, 1, 480);
}

export function applyTonalAdjustments(
  luminance01: number,
  brightness: number,
  contrast: number,
  gamma: number
): number {
  let value = clamp(luminance01, 0, 1);

  const safeBrightness = clamp(brightness, -100, 100);
  if (safeBrightness !== 0) {
    value = clamp(value + safeBrightness / 100, 0, 1);
  }

  const safeContrast = clamp(contrast, -100, 100);
  if (safeContrast !== 0) {
    const c = safeContrast * 2.55;
    const factor = (259 * (c + 255)) / (255 * (259 - c));
    value = clamp(factor * (value - 0.5) + 0.5, 0, 1);
  }

  const safeGamma = clamp(gamma, 0.25, 3.0);
  if (Math.abs(safeGamma - 1) > 1e-4) {
    value = clamp(Math.pow(value, 1 / safeGamma), 0, 1);
  }

  return value;
}

function sampleSubRegionLuminance(
  rgba: Uint8ClampedArray,
  srcWidth: number,
  srcHeight: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  alphaThreshold: number,
  brightness: number,
  contrast: number,
  gamma: number
): { opaque: boolean; lum: number } {
  const sx0 = clamp(Math.floor(x0), 0, srcWidth - 1);
  const sx1 = clamp(Math.ceil(x1), sx0 + 1, srcWidth);
  const sy0 = clamp(Math.floor(y0), 0, srcHeight - 1);
  const sy1 = clamp(Math.ceil(y1), sy0 + 1, srcHeight);

  let sumA = 0;
  let wR = 0;
  let wG = 0;
  let wB = 0;
  let wTotal = 0;
  let count = 0;

  for (let py = sy0; py < sy1; py += 1) {
    const base = py * srcWidth;
    for (let px = sx0; px < sx1; px += 1) {
      const idx = (base + px) * 4;
      const a = rgba[idx + 3] ?? 255;
      sumA += a;
      count += 1;
      if (a > 0) {
        const w = a / 255;
        wR += (rgba[idx] ?? 0) * w;
        wG += (rgba[idx + 1] ?? 0) * w;
        wB += (rgba[idx + 2] ?? 0) * w;
        wTotal += w;
      }
    }
  }

  const avgA = count > 0 ? sumA / count : 0;
  if (avgA < alphaThreshold || wTotal <= 0) {
    return { opaque: false, lum: 0 };
  }

  const r = wR / wTotal;
  const g = wG / wTotal;
  const b = wB / wTotal;
  const rawLum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return {
    opaque: true,
    lum: applyTonalAdjustments(rawLum, brightness, contrast, gamma),
  };
}

/**
 * Converts an RGBA bitmap buffer into an aligned character grid and packed per-cell RGBA colors.
 */
export function convertRgbaToAsciiGrid(
  rgba: Uint8ClampedArray,
  srcWidth: number,
  srcHeight: number,
  settings: AsciiConversionSettings,
  accelerator?: AsciiSpatialAccelerator | null
): AsciiGridResult {
  const startedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new Error("Image dimensions must be positive for ASCII conversion.");
  }

  const columns = clamp(Math.round(settings.columns), 8, 300);
  const rows = computeAsciiRows(
    srcWidth,
    srcHeight,
    columns,
    settings.aspectRatioCorrection
  );
  const ramp = resolvePresetRamp(settings.presetId, settings.customCharacters);
  const rampMaxIndex = ramp.length - 1;
  const alphaThreshold = clamp(Math.round(settings.alphaThreshold), 0, 254);

  const palette = resolvePaletteDefinition(settings.paletteId);
  const paletteStops = palette
    ? palette.swatches.map(
        (hex) => parseHexToRgb(hex) ?? { r: 0, g: 0, b: 0, a: 255 }
      )
    : null;

  const monochromeFgHex = "#000000";
  const customFgHex = normalizeHexColor(settings.customForegroundHex) ?? "#000000";
  const customBgHex = normalizeHexColor(settings.customBackgroundHex) ?? "#ffffff";

  let backgroundColorHex: string | null = settings.transparentBackground
    ? null
    : palette
      ? palette.backgroundHex
      : settings.colorMode === "monochrome"
        ? "#ffffff"
        : customBgHex;

  const defaultForegroundHex = palette
    ? palette.swatches[palette.swatches.length - 1] ?? customFgHex
    : settings.colorMode === "custom"
      ? customFgHex
      : monochromeFgHex;

  const customFgRgb = parseHexToRgb(customFgHex) ?? { r: 0, g: 0, b: 0, a: 255 };

  const totalCells = columns * rows;
  const cellRgba = new Uint8ClampedArray(totalCells * 4);
  const lines: string[] = new Array<string>(rows);

  const cellOpaque = new Uint8Array(totalCells);
  const cellAlphaNorm = new Float32Array(totalCells);
  const cellAdjustedLum = new Float32Array(totalCells);
  const cellR = new Uint8Array(totalCells);
  const cellG = new Uint8Array(totalCells);
  const cellB = new Uint8Array(totalCells);

  const cellWidth = srcWidth / columns;
  const cellHeight = srcHeight / rows;

  let opaqueCellCount = 0;
  let transparentCellCount = 0;
  let opaqueLumSum = 0;

  for (let row = 0; row < rows; row += 1) {
    const yStart = clamp(Math.floor(row * cellHeight), 0, srcHeight - 1);
    const yEnd = clamp(Math.ceil((row + 1) * cellHeight), yStart + 1, srcHeight);

    for (let col = 0; col < columns; col += 1) {
      const xStart = clamp(Math.floor(col * cellWidth), 0, srcWidth - 1);
      const xEnd = clamp(Math.ceil((col + 1) * cellWidth), xStart + 1, srcWidth);

      let sumA = 0;
      let weightedR = 0;
      let weightedG = 0;
      let weightedB = 0;
      let weightTotal = 0;
      let pixelCount = 0;

      for (let py = yStart; py < yEnd; py += 1) {
        const rowBase = py * srcWidth;
        for (let px = xStart; px < xEnd; px += 1) {
          const idx = (rowBase + px) * 4;
          const a = rgba[idx + 3] ?? 255;
          sumA += a;
          pixelCount += 1;

          if (a > 0) {
            const w = a / 255;
            weightedR += (rgba[idx] ?? 0) * w;
            weightedG += (rgba[idx + 1] ?? 0) * w;
            weightedB += (rgba[idx + 2] ?? 0) * w;
            weightTotal += w;
          }
        }
      }

      const avgAlpha = pixelCount > 0 ? sumA / pixelCount : 0;
      const flatIdx = row * columns + col;

      if (avgAlpha < alphaThreshold || weightTotal <= 0) {
        transparentCellCount += 1;
        continue;
      }

      const r = Math.round(weightedR / weightTotal);
      const g = Math.round(weightedG / weightTotal);
      const b = Math.round(weightedB / weightTotal);

      const rawLum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const adjustedLum = applyTonalAdjustments(
        rawLum,
        settings.brightness,
        settings.contrast,
        settings.gamma
      );

      cellOpaque[flatIdx] = 1;
      cellAlphaNorm[flatIdx] = clamp(avgAlpha / 255, 0, 1);
      cellAdjustedLum[flatIdx] = adjustedLum;
      cellR[flatIdx] = r;
      cellG[flatIdx] = g;
      cellB[flatIdx] = b;
      opaqueCellCount += 1;
      opaqueLumSum += rawLum;
    }
  }

  // QA-002 Auto-Contrast Guard:
  // Pure-white transparent PNGs rendered in "Photo Colors" on the default white
  // solid background would draw white glyphs onto white canvas (zero contrast).
  let autoContrastBackgroundApplied = false;
  if (
    !settings.transparentBackground &&
    !palette &&
    settings.colorMode === "original" &&
    transparentCellCount > 0 &&
    opaqueCellCount > 0 &&
    backgroundColorHex !== null
  ) {
    const initialBgRgb = parseHexToRgb(backgroundColorHex);
    const initialBgLum = initialBgRgb
      ? (0.2126 * initialBgRgb.r + 0.7152 * initialBgRgb.g + 0.0722 * initialBgRgb.b) /
        255
      : 1;
    const avgFgLum = opaqueLumSum / opaqueCellCount;
    if (initialBgLum > 0.85 && avgFgLum > 0.88) {
      backgroundColorHex = "#0a0a0a";
      autoContrastBackgroundApplied = true;
    } else if (initialBgLum < 0.15 && avgFgLum < 0.12) {
      backgroundColorHex = "#ffffff";
      autoContrastBackgroundApplied = true;
    }
  }

  const bgRgb = backgroundColorHex ? parseHexToRgb(backgroundColorHex) : null;
  const bgLuminance = bgRgb
    ? (0.2126 * bgRgb.r + 0.7152 * bgRgb.g + 0.0722 * bgRgb.b) / 255
    : 1.0;
  const darkBackground = !settings.transparentBackground && bgLuminance < 0.45;

  let visibleOpaqueCount = 0;
  let flippedVisibleOpaqueCount = 0;
  const rampStartsWithSpace = ramp[0] === " ";

  for (let flatIdx = 0; flatIdx < totalCells; flatIdx += 1) {
    if (!cellOpaque[flatIdx]) {
      continue;
    }
    const adjustedLum = cellAdjustedLum[flatIdx] ?? 0;
    let baseDensity = darkBackground ? adjustedLum : 1 - adjustedLum;
    if (settings.invert) {
      baseDensity = 1 - baseDensity;
    }
    if (clamp(Math.round(baseDensity * rampMaxIndex), 0, rampMaxIndex) > 0) {
      visibleOpaqueCount += 1;
    }
    const flippedDensity = (1 - baseDensity) * (cellAlphaNorm[flatIdx] ?? 1);
    if (clamp(Math.round(flippedDensity * rampMaxIndex), 0, rampMaxIndex) > 0) {
      flippedVisibleOpaqueCount += 1;
    }
  }

  // Transparent PNGs containing solid white (on light/transparent bg) or solid black
  // (on dark bg) shapes would otherwise collapse entirely into space characters.
  const useAlphaSilhouetteFallback =
    rampStartsWithSpace &&
    transparentCellCount > 0 &&
    opaqueCellCount > 0 &&
    visibleOpaqueCount / opaqueCellCount < 0.05 &&
    flippedVisibleOpaqueCount > visibleOpaqueCount;

  const ditherMode = resolveEffectiveDitherMode(settings);
  const useErrorDiffusion =
    ditherMode === "floyd-steinberg" || ditherMode === "atkinson";
  const useOrderedDither =
    ditherMode === "bayer-4x4" || ditherMode === "bayer-8x8";

  const errorBuffer = useErrorDiffusion ? new Float32Array(totalCells) : null;

  const assignCellColor = (
    cellIdx: number,
    flatIdx: number,
    adjustedLum: number
  ) => {
    if (paletteStops && paletteStops.length > 0) {
      const stopIdx = clamp(
        Math.round(adjustedLum * (paletteStops.length - 1)),
        0,
        paletteStops.length - 1
      );
      const stop = paletteStops[stopIdx] ?? paletteStops[0]!;
      cellRgba[cellIdx] = stop.r;
      cellRgba[cellIdx + 1] = stop.g;
      cellRgba[cellIdx + 2] = stop.b;
    } else if (settings.colorMode === "original") {
      cellRgba[cellIdx] = cellR[flatIdx] ?? 0;
      cellRgba[cellIdx + 1] = cellG[flatIdx] ?? 0;
      cellRgba[cellIdx + 2] = cellB[flatIdx] ?? 0;
    } else if (settings.colorMode === "custom") {
      cellRgba[cellIdx] = customFgRgb.r;
      cellRgba[cellIdx + 1] = customFgRgb.g;
      cellRgba[cellIdx + 2] = customFgRgb.b;
    } else {
      cellRgba[cellIdx] = 0;
      cellRgba[cellIdx + 1] = 0;
      cellRgba[cellIdx + 2] = 0;
    }
    cellRgba[cellIdx + 3] = 255;
  };

  // Spatial Renderers: Braille 2x4, Quadrants 2x2, and Directional Sobel Edge Line
  if (settings.presetId === "braille" || settings.presetId === "quadrants") {
    const isBraille = settings.presetId === "braille";
    const subRows = isBraille ? 4 : 2;
    const subCols = 2;

    const ditherCode: AsciiSpatialDitherCode =
      ditherMode === "bayer-4x4"
        ? 1
        : ditherMode === "bayer-8x8"
          ? 2
          : useErrorDiffusion
            ? 3
            : 0;

    const wasmMasks = accelerator
      ? accelerator.computeAsciiSpatialMasks(
          rgba,
          srcWidth,
          srcHeight,
          cellOpaque,
          {
            columns,
            rows,
            isBraille,
            alphaThreshold,
            brightness: settings.brightness,
            contrast: settings.contrast,
            gamma: settings.gamma,
            darkBackground,
            invert: settings.invert,
            alphaSilhouetteFallback: useAlphaSilhouetteFallback,
            ditherCode,
          }
        )
      : null;

    if (wasmMasks) {
      for (let row = 0; row < rows; row += 1) {
        const rowChars = new Array<string>(columns);
        for (let col = 0; col < columns; col += 1) {
          const flatIdx = row * columns + col;
          const cellIdx = flatIdx * 4;
          if (!cellOpaque[flatIdx]) {
            rowChars[col] = " ";
            cellRgba[cellIdx + 3] = 0;
            continue;
          }
          const mask = wasmMasks[flatIdx] ?? 0;
          rowChars[col] = isBraille
            ? mask === 0
              ? " "
              : String.fromCharCode(0x2800 + mask)
            : QUADRANT_CHARS[mask] ?? " ";
          assignCellColor(cellIdx, flatIdx, cellAdjustedLum[flatIdx] ?? 0);
        }
        lines[row] = rowChars.join("");
      }
    } else {
      for (let row = 0; row < rows; row += 1) {
        const rowChars = new Array<string>(columns);
        for (let col = 0; col < columns; col += 1) {
          const flatIdx = row * columns + col;
          const cellIdx = flatIdx * 4;
          if (!cellOpaque[flatIdx]) {
            rowChars[col] = " ";
            cellRgba[cellIdx + 3] = 0;
            continue;
          }

          let mask = 0;
          const baseX = col * cellWidth;
          const baseY = row * cellHeight;
          const subW = cellWidth / subCols;
          const subH = cellHeight / subRows;

          for (let sy = 0; sy < subRows; sy += 1) {
            for (let sx = 0; sx < subCols; sx += 1) {
              const sub = sampleSubRegionLuminance(
                rgba,
                srcWidth,
                srcHeight,
                baseX + sx * subW,
                baseY + sy * subH,
                baseX + (sx + 1) * subW,
                baseY + (sy + 1) * subH,
                alphaThreshold,
                settings.brightness,
                settings.contrast,
                settings.gamma
              );
              if (!sub.opaque) {
                continue;
              }
              let density = darkBackground ? sub.lum : 1 - sub.lum;
              if (settings.invert) {
                density = 1 - density;
              }
              if (useAlphaSilhouetteFallback) {
                density = 1 - density;
              }
              const thresholdBias = useOrderedDither
                ? orderedDitherOffset(ditherMode, row * subRows + sy, col * subCols + sx) *
                  0.75
                : useErrorDiffusion
                  ? orderedDitherOffset("bayer-4x4", row * subRows + sy, col * subCols + sx) *
                    0.65
                  : 0;

              if (density + thresholdBias >= 0.5) {
                if (isBraille) {
                  mask |= BRAILLE_BITS[sy]?.[sx] ?? 0;
                } else {
                  mask |= 1 << (sy * 2 + sx);
                }
              }
            }
          }

          rowChars[col] = isBraille
            ? mask === 0
              ? " "
              : String.fromCharCode(0x2800 + mask)
            : QUADRANT_CHARS[mask] ?? " ";

          assignCellColor(cellIdx, flatIdx, cellAdjustedLum[flatIdx] ?? 0);
        }
        lines[row] = rowChars.join("");
      }
    }
  } else if (settings.presetId === "edge") {
    const lumAt = (r: number, c: number): number => {
      const rr = clamp(r, 0, rows - 1);
      const cc = clamp(c, 0, columns - 1);
      const idx = rr * columns + cc;
      if (!cellOpaque[idx]) {
        return darkBackground ? 0 : 1;
      }
      return cellAdjustedLum[idx] ?? 0;
    };

    for (let row = 0; row < rows; row += 1) {
      const rowChars = new Array<string>(columns);
      for (let col = 0; col < columns; col += 1) {
        const flatIdx = row * columns + col;
        const cellIdx = flatIdx * 4;
        if (!cellOpaque[flatIdx]) {
          rowChars[col] = " ";
          cellRgba[cellIdx + 3] = 0;
          continue;
        }

        const tl = lumAt(row - 1, col - 1);
        const tc = lumAt(row - 1, col);
        const tr = lumAt(row - 1, col + 1);
        const ml = lumAt(row, col - 1);
        const mr = lumAt(row, col + 1);
        const bl = lumAt(row + 1, col - 1);
        const bc = lumAt(row + 1, col);
        const br = lumAt(row + 1, col + 1);

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.hypot(gx, gy);

        let ch = " ";
        if (mag > 0.22) {
          // Edge tangent is perpendicular to luminance gradient
          const angle = ((Math.atan2(gy, gx) * 180) / Math.PI + 180) % 180;
          if (angle < 22.5 || angle >= 157.5) {
            ch = "|";
          } else if (angle < 67.5) {
            ch = "/";
          } else if (angle < 112.5) {
            ch = "-";
          } else {
            ch = "\\";
          }
        } else {
          let density = darkBackground
            ? (cellAdjustedLum[flatIdx] ?? 0)
            : 1 - (cellAdjustedLum[flatIdx] ?? 0);
          if (settings.invert) {
            density = 1 - density;
          }
          if (useAlphaSilhouetteFallback) {
            density = (1 - density) * (cellAlphaNorm[flatIdx] ?? 1);
          }
          if (density > 0.78) {
            ch = "#";
          } else if (density > 0.56) {
            ch = ":";
          } else if (density > 0.36) {
            ch = ".";
          }
        }

        rowChars[col] = ch;
        assignCellColor(cellIdx, flatIdx, cellAdjustedLum[flatIdx] ?? 0);
      }
      lines[row] = rowChars.join("");
    }
  } else {
    // Classical & Custom Ramp Renderer with Floyd-Steinberg, Atkinson, and Bayer 4x4/8x8
    for (let row = 0; row < rows; row += 1) {
      const rowChars = new Array<string>(columns);

      for (let col = 0; col < columns; col += 1) {
        const flatIdx = row * columns + col;
        const cellIdx = flatIdx * 4;

        if (!cellOpaque[flatIdx]) {
          rowChars[col] = " ";
          cellRgba[cellIdx] = 0;
          cellRgba[cellIdx + 1] = 0;
          cellRgba[cellIdx + 2] = 0;
          cellRgba[cellIdx + 3] = 0;
          continue;
        }

        const adjustedLum = cellAdjustedLum[flatIdx] ?? 0;
        let densityTone = darkBackground ? adjustedLum : 1 - adjustedLum;
        if (settings.invert) {
          densityTone = 1 - densityTone;
        }
        if (useAlphaSilhouetteFallback) {
          densityTone = (1 - densityTone) * (cellAlphaNorm[flatIdx] ?? 1);
        }

        let targetTone = densityTone;
        if (errorBuffer) {
          targetTone = clamp(densityTone + (errorBuffer[flatIdx] ?? 0), 0, 1);
        } else if (useOrderedDither && rampMaxIndex > 0) {
          const bayer = orderedDitherOffset(ditherMode, row, col);
          targetTone = clamp(densityTone + bayer / rampMaxIndex, 0, 1);
        }

        const rampIndex = clamp(Math.round(targetTone * rampMaxIndex), 0, rampMaxIndex);
        rowChars[col] = ramp[rampIndex] ?? " ";

        if (errorBuffer && rampMaxIndex > 0) {
          const quantizedTone = rampIndex / rampMaxIndex;
          const quantError = targetTone - quantizedTone;

          if (ditherMode === "atkinson") {
            const share = quantError / 8;
            if (col + 1 < columns) {
              errorBuffer[flatIdx + 1] = (errorBuffer[flatIdx + 1] ?? 0) + share;
            }
            if (col + 2 < columns) {
              errorBuffer[flatIdx + 2] = (errorBuffer[flatIdx + 2] ?? 0) + share;
            }
            if (row + 1 < rows) {
              const nextRow = (row + 1) * columns;
              if (col > 0) {
                errorBuffer[nextRow + col - 1] =
                  (errorBuffer[nextRow + col - 1] ?? 0) + share;
              }
              errorBuffer[nextRow + col] =
                (errorBuffer[nextRow + col] ?? 0) + share;
              if (col + 1 < columns) {
                errorBuffer[nextRow + col + 1] =
                  (errorBuffer[nextRow + col + 1] ?? 0) + share;
              }
            }
            if (row + 2 < rows) {
              const nextRow2 = (row + 2) * columns;
              errorBuffer[nextRow2 + col] =
                (errorBuffer[nextRow2 + col] ?? 0) + share;
            }
          } else {
            // Floyd-Steinberg
            if (col + 1 < columns) {
              errorBuffer[flatIdx + 1] =
                (errorBuffer[flatIdx + 1] ?? 0) + quantError * (7 / 16);
            }
            if (row + 1 < rows) {
              const nextRow = (row + 1) * columns;
              if (col > 0) {
                errorBuffer[nextRow + col - 1] =
                  (errorBuffer[nextRow + col - 1] ?? 0) + quantError * (3 / 16);
              }
              errorBuffer[nextRow + col] =
                (errorBuffer[nextRow + col] ?? 0) + quantError * (5 / 16);
              if (col + 1 < columns) {
                errorBuffer[nextRow + col + 1] =
                  (errorBuffer[nextRow + col + 1] ?? 0) + quantError * (1 / 16);
              }
            }
          }
        }

        assignCellColor(cellIdx, flatIdx, adjustedLum);
      }

      lines[row] = rowChars.join("");
    }
  }

  const endedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    columns,
    rows,
    lines,
    cellRgba,
    backgroundColorHex,
    defaultForegroundHex,
    renderMs: Math.max(1, Math.round(endedAt - startedAt)),
    autoContrastBackgroundApplied,
  };
}
