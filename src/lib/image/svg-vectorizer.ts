import {
  sanitizeVectorizerConfig,
  type VectorizerConfig,
} from "@/lib/image/svg-vectorizer-types";

export interface VectorizedSvgLayer {
  hex: string;
  d: string;
}

export interface VectorizedSvgResult {
  svg: string;
  width: number;
  height: number;
  bgHex: string | null;
  strokeOutline: boolean;
  layers: VectorizedSvgLayer[];
  paletteHex: string[];
  pathCount: number;
  byteSize: number;
}

interface RgbBucket {
  pixels: Array<[number, number, number]>;
}

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function channelRange(
  pixels: readonly [number, number, number][],
  channel: 0 | 1 | 2
): number {
  let lo = 255;
  let hi = 0;
  for (const px of pixels) {
    const v = px[channel];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return hi - lo;
}

function quantizeMedianCut(
  samples: Array<[number, number, number]>,
  colorCount: number
): Array<[number, number, number]> {
  if (samples.length === 0) {
    return [
      [31, 26, 20],
      [247, 242, 234],
    ];
  }
  const buckets: RgbBucket[] = [{ pixels: samples }];
  while (buckets.length < colorCount) {
    // Pick the bucket with largest spread * count
    let splitIdx = -1;
    let bestScore = -1;
    let bestChannel: 0 | 1 | 2 = 0;

    for (let i = 0; i < buckets.length; i += 1) {
      const b = buckets[i]!;
      if (b.pixels.length < 4) continue;
      const rSpan = channelRange(b.pixels, 0);
      const gSpan = channelRange(b.pixels, 1);
      const bSpan = channelRange(b.pixels, 2);
      const maxSpan = Math.max(rSpan, gSpan, bSpan);
      const score = maxSpan * Math.log2(b.pixels.length + 1);
      if (score > bestScore && maxSpan > 4) {
        bestScore = score;
        splitIdx = i;
        bestChannel =
          rSpan >= gSpan && rSpan >= bSpan ? 0 : gSpan >= bSpan ? 1 : 2;
      }
    }
    if (splitIdx < 0) break;

    const target = buckets.splice(splitIdx, 1)[0]!;
    target.pixels.sort((a, b) => a[bestChannel] - b[bestChannel]);
    const mid = Math.floor(target.pixels.length / 2);
    buckets.push(
      { pixels: target.pixels.slice(0, mid) },
      { pixels: target.pixels.slice(mid) }
    );
  }

  return buckets.map((bucket) => {
    let r = 0;
    let g = 0;
    let b = 0;
    for (const px of bucket.pixels) {
      r += px[0];
      g += px[1];
      b += px[2];
    }
    const n = Math.max(1, bucket.pixels.length);
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  });
}

function nearestPaletteIndex(
  r: number,
  g: number,
  b: number,
  palette: readonly [number, number, number][]
): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i += 1) {
    const p = palette[i]!;
    const dr = r - p[0];
    const dg = g - p[1];
    const db = b - p[2];
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Traces RGBA image pixels into a crisp, quantized multi-layer Vector SVG
 * using deterministic median-cut palette clustering and run-length merged paths.
 */
export function traceRgbaToSvg(
  rgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  rawConfig: Partial<VectorizerConfig> = {}
): VectorizedSvgResult {
  const config = sanitizeVectorizerConfig(rawConfig);
  const cols = Math.min(config.gridCols, Math.max(16, srcW));
  const rows = Math.max(12, Math.round((cols * srcH) / Math.max(1, srcW)));
  const cellW = srcW / cols;
  const cellH = srcH / rows;

  // Sample grid cells
  const gridRgb: Array<[number, number, number] | null> = new Array(cols * rows);
  const opaqueSamples: Array<[number, number, number]> = [];

  for (let y = 0; y < rows; y += 1) {
    const py = Math.min(srcH - 1, Math.floor((y + 0.5) * cellH));
    for (let x = 0; x < cols; x += 1) {
      const px = Math.min(srcW - 1, Math.floor((x + 0.5) * cellW));
      const off = (py * srcW + px) * 4;
      const a = rgba[off + 3] ?? 255;
      if (a < 48) {
        gridRgb[y * cols + x] = null;
      } else {
        const tuple: [number, number, number] = [
          rgba[off] ?? 0,
          rgba[off + 1] ?? 0,
          rgba[off + 2] ?? 0,
        ];
        gridRgb[y * cols + x] = tuple;
        opaqueSamples.push(tuple);
      }
    }
  }

  const palette = quantizeMedianCut(opaqueSamples, config.colorCount);
  const indexGrid = new Int16Array(cols * rows).fill(-1);
  const colorCounts = new Uint32Array(palette.length);

  for (let i = 0; i < gridRgb.length; i += 1) {
    const px = gridRgb[i];
    if (!px) continue;
    const idx = nearestPaletteIndex(px[0], px[1], px[2], palette);
    indexGrid[i] = idx;
    colorCounts[idx] = (colorCounts[idx] ?? 0) + 1;
  }

  // Sort palette from largest area (background) to smallest detail (foreground)
  const order = palette
    .map((_, idx) => idx)
    .sort((a, b) => (colorCounts[b] ?? 0) - (colorCounts[a] ?? 0));

  const outW = 1000;
  const outH = Math.max(200, Math.round((outW * srcH) / Math.max(1, srcW)));
  const sx = outW / cols;
  const sy = outH / rows;
  const rCorner =
    config.roundnessPct > 0
      ? Number(((Math.min(sx, sy) * 0.45 * config.roundnessPct) / 100).toFixed(2))
      : 0;

  const layers: string[] = [];
  const structuredLayers: VectorizedSvgLayer[] = [];
  const usedHex: string[] = [];
  let pathCount = 0;

  const fmt = (n: number) => Number(n.toFixed(1));

  for (let o = 0; o < order.length; o += 1) {
    const colorIdx = order[o]!;
    if ((colorCounts[colorIdx] ?? 0) === 0) continue;
    // Skip dominant background color when transparentBg is requested
    if (config.transparentBg && o === 0 && order.length > 1) continue;

    const [r, g, b] = palette[colorIdx]!;
    const hex = rgbToHex(r, g, b);
    usedHex.push(hex);

    const segments: string[] = [];
    for (let y = 0; y < rows; y += 1) {
      let x = 0;
      while (x < cols) {
        if (indexGrid[y * cols + x] !== colorIdx) {
          x += 1;
          continue;
        }
        let end = x + 1;
        while (end < cols && indexGrid[y * cols + end] === colorIdx) {
          end += 1;
        }
        const runLen = end - x;
        if (runLen >= config.minRunPx) {
          const rx = fmt(x * sx);
          const ry = fmt(y * sy);
          const rw = fmt(runLen * sx + 0.35);
          const rh = fmt(sy + 0.35);
          if (rCorner > 0.4 && rw > rCorner * 2 && rh > rCorner * 2) {
            const rc = fmt(Math.min(rCorner, rw / 2, rh / 2));
            segments.push(
              `M${fmt(rx + rc)} ${ry}h${fmt(rw - rc * 2)}q${rc} 0 ${rc} ${rc}v${fmt(rh - rc * 2)}q0 ${rc} -${rc} ${rc}h-${fmt(rw - rc * 2)}q-${rc} 0 -${rc} -${rc}v-${fmt(rh - rc * 2)}q0 -${rc} ${rc} -${rc}Z`
            );
          } else {
            segments.push(`M${rx} ${ry}h${rw}v${rh}h-${rw}Z`);
          }
        }
        x = end;
      }
    }

    if (segments.length > 0) {
      pathCount += 1;
      const d = segments.join("");
      structuredLayers.push({ hex, d });
      const strokeAttr = config.strokeOutline
        ? ` stroke="${hex}" stroke-width="1.2" fill-opacity="0.16"`
        : "";
      layers.push(`  <path fill="${hex}"${strokeAttr} d="${d}" />`);
    }
  }

  const bgRect = config.transparentBg
    ? ""
    : `  <rect width="${outW}" height="${outH}" fill="${config.bgHex}" />\n`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${outW} ${outH}" width="${outW}" height="${outH}" shape-rendering="geometricPrecision">`,
    `${bgRect}${layers.join("\n")}`,
    `</svg>`,
  ].join("\n");

  return {
    svg,
    width: outW,
    height: outH,
    bgHex: config.transparentBg ? null : config.bgHex,
    strokeOutline: config.strokeOutline,
    layers: structuredLayers,
    paletteHex: usedHex,
    pathCount,
    byteSize: new TextEncoder().encode(svg).byteLength,
  };
}
