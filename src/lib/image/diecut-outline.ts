import { parseHexToRgb } from "@/lib/media/colors";

const INF = 1e12;

/**
 * 1D squared Euclidean distance transform (Felzenszwalb & Huttenlocher, O(n)).
 */
function edt1d(f: Float32Array, n: number, out: Float32Array): void {
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;

  for (let q = 1; q < n; q += 1) {
    const fq = f[q]!;
    let s =
      (fq + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    while (s <= z[k]!) {
      k -= 1;
      s =
        (fq + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }

  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1]! < q) {
      k += 1;
    }
    const dx = q - v[k]!;
    out[q] = dx * dx + f[v[k]!]!;
  }
}

/**
 * Computes exact Euclidean distance from every pixel to the nearest opaque
 * foreground pixel (alpha >= alphaThreshold). Runs in O(width * height)
 * regardless of border thickness.
 */
export function computeAlphaDistanceField(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  alphaThreshold = 32
): Float32Array {
  const total = width * height;
  const grid = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    grid[i] = (rgba[i * 4 + 3] ?? 0) >= alphaThreshold ? 0 : INF;
  }

  const colIn = new Float32Array(height);
  const colOut = new Float32Array(height);
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      colIn[y] = grid[y * width + x]!;
    }
    edt1d(colIn, height, colOut);
    for (let y = 0; y < height; y += 1) {
      grid[y * width + x] = colOut[y]!;
    }
  }

  const rowIn = new Float32Array(width);
  const rowOut = new Float32Array(width);
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width;
    for (let x = 0; x < width; x += 1) {
      rowIn[x] = grid[rowOff + x]!;
    }
    edt1d(rowIn, width, rowOut);
    for (let x = 0; x < width; x += 1) {
      grid[rowOff + x] = Math.sqrt(Math.max(0, rowOut[x]!));
    }
  }

  return grid;
}

/**
 * Builds an RGBA pixel buffer containing the smooth anti-aliased vinyl border
 * dilated around the input silhouette, composited underneath the original pixels.
 */
export function buildDieCutStickerRgba(
  sourceRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    borderWidthPx: number;
    borderHex: string;
    edgeStrokeHex?: string;
    alphaThreshold?: number;
  }
): Uint8ClampedArray {
  const radius = Math.max(0, options.borderWidthPx);
  const out = new Uint8ClampedArray(sourceRgba.length);
  if (radius <= 0) {
    out.set(sourceRgba);
    return out;
  }

  const borderRgb = parseHexToRgb(options.borderHex) ?? {
    r: 251,
    g: 248,
    b: 243,
    a: 255,
  };
  const edgeRgb = options.edgeStrokeHex
    ? parseHexToRgb(options.edgeStrokeHex)
    : null;
  const dist = computeAlphaDistanceField(
    sourceRgba,
    width,
    height,
    options.alphaThreshold ?? 32
  );

  const total = width * height;
  const feather = 1.35;

  for (let i = 0; i < total; i += 1) {
    const d = dist[i]!;
    const idx = i * 4;
    const srcA = (sourceRgba[idx + 3] ?? 0) / 255;

    let borderA = 0;
    if (d <= radius - feather) {
      borderA = 1;
    } else if (d < radius + feather) {
      borderA = Math.max(0, Math.min(1, (radius + feather - d) / (feather * 2)));
    }

    if (borderA <= 0 && srcA <= 0) {
      continue;
    }

    // Subtle 1px outer hairline when edgeStrokeHex is provided
    const isOuterHairline =
      edgeRgb !== null && d >= radius - 1.4 && d <= radius + 0.8;
    const br = isOuterHairline && edgeRgb
      ? Math.round(borderRgb.r * 0.72 + edgeRgb.r * 0.28)
      : borderRgb.r;
    const bg = isOuterHairline && edgeRgb
      ? Math.round(borderRgb.g * 0.72 + edgeRgb.g * 0.28)
      : borderRgb.g;
    const bb = isOuterHairline && edgeRgb
      ? Math.round(borderRgb.b * 0.72 + edgeRgb.b * 0.28)
      : borderRgb.b;

    const outA = srcA + borderA * (1 - srcA);
    if (outA <= 0) {
      continue;
    }

    const sr = sourceRgba[idx] ?? 0;
    const sg = sourceRgba[idx + 1] ?? 0;
    const sb = sourceRgba[idx + 2] ?? 0;

    out[idx] = Math.round((sr * srcA + br * borderA * (1 - srcA)) / outA);
    out[idx + 1] = Math.round((sg * srcA + bg * borderA * (1 - srcA)) / outA);
    out[idx + 2] = Math.round((sb * srcA + bb * borderA * (1 - srcA)) / outA);
    out[idx + 3] = Math.round(outA * 255);
  }

  return out;
}
