import { resolveEffectsConfig } from "@/lib/ascii/presets";
import type {
  AsciiEffectsConfig,
  AsciiExportConfig,
  AsciiGridResult,
} from "@/lib/ascii/types";
import { normalizeHexColor } from "@/lib/media/colors";

const MAX_EXPORT_DIM_PX = 4096;
const MIN_EXPORT_DIM_PX = 240;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function stripXmlControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
}

function escapeXmlText(input: string): string {
  return stripXmlControlChars(input)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeHtmlText(input: string): string {
  return escapeXmlText(input);
}

export function sanitizeDownloadFilename(
  rawName: string,
  fallback = "dittoh-ascii"
): string {
  const withoutExt = rawName.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function resolveSafeExportConfig(
  grid: AsciiGridResult,
  partial?: Partial<AsciiExportConfig>
): AsciiExportConfig {
  const fontSizePx = clamp(Math.round(partial?.fontSizePx ?? 12), 6, 36);
  const characterSpacingPx = clamp(
    Math.round((partial?.characterSpacingPx ?? 0) * 10) / 10,
    0,
    16
  );
  const naturalAdvance = fontSizePx * 0.62 + characterSpacingPx;
  const naturalWidth = Math.round(grid.columns * naturalAdvance + fontSizePx * 2);
  const targetWidthPx = clamp(
    Math.round(partial?.targetWidthPx ?? naturalWidth),
    MIN_EXPORT_DIM_PX,
    MAX_EXPORT_DIM_PX
  );

  return {
    targetWidthPx,
    fontSizePx,
    characterSpacingPx,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface ColorRun {
  text: string;
  colorHex: string | null;
  rgb: [number, number, number] | null;
}

function extractRowColorRuns(grid: AsciiGridResult, row: number): ColorRun[] {
  const lineChars = Array.from(grid.lines[row] ?? "");
  const runs: ColorRun[] = [];
  let currentColor: string | null = null;
  let currentRgb: [number, number, number] | null = null;
  let currentChars: string[] = [];

  for (let col = 0; col < grid.columns; col += 1) {
    const idx = (row * grid.columns + col) * 4;
    const alpha = grid.cellRgba[idx + 3] ?? 0;
    const ch = lineChars[col] ?? " ";

    const r = grid.cellRgba[idx] ?? 0;
    const g = grid.cellRgba[idx + 1] ?? 0;
    const b = grid.cellRgba[idx + 2] ?? 0;
    const cellHex = alpha > 0 ? rgbToHex(r, g, b) : null;
    const effectiveColor = ch === " " || cellHex === null ? null : cellHex;
    const effectiveRgb: [number, number, number] | null =
      effectiveColor === null ? null : [r, g, b];

    if (currentChars.length === 0) {
      currentColor = effectiveColor;
      currentRgb = effectiveRgb;
      currentChars.push(ch);
      continue;
    }

    if (effectiveColor === currentColor) {
      currentChars.push(ch);
    } else {
      runs.push({
        text: currentChars.join(""),
        colorHex: currentColor,
        rgb: currentRgb,
      });
      currentColor = effectiveColor;
      currentRgb = effectiveRgb;
      currentChars = [ch];
    }
  }

  if (currentChars.length > 0) {
    runs.push({
      text: currentChars.join(""),
      colorHex: currentColor,
      rgb: currentRgb,
    });
  }

  return runs;
}

export function exportAsciiAsTxt(grid: AsciiGridResult): string {
  return grid.lines.join("\n");
}

export function exportAsciiAsMarkdown(
  grid: AsciiGridResult,
  rawTitle?: string
): string {
  const body = grid.lines.join("\n");
  let maxBackticks = 2;
  const matches = body.match(/`+/g);
  if (matches) {
    for (const m of matches) {
      if (m.length > maxBackticks) {
        maxBackticks = m.length;
      }
    }
  }
  const fence = "`".repeat(maxBackticks + 1);
  const safeTitle = rawTitle
    ? stripXmlControlChars(rawTitle).replaceAll("`", "").trim().slice(0, 80)
    : "";
  const header = safeTitle ? `# ${safeTitle}\n\n` : "";
  return `${header}${fence}text\n${body}\n${fence}\n`;
}

/**
 * Exports 24-bit TrueColor ANSI escape sequences for terminal playback (`cat file.ans`).
 */
export function exportAsciiAsAnsi(grid: AsciiGridResult): string {
  const ESC = "\x1b";
  const RESET = `${ESC}[0m`;
  const renderedRows: string[] = [];

  for (let row = 0; row < grid.rows; row += 1) {
    const runs = extractRowColorRuns(grid, row);
    const parts: string[] = [];
    let activeEscape = false;

    for (const run of runs) {
      if (run.rgb) {
        const [r, g, b] = run.rgb;
        parts.push(`${ESC}[38;2;${r};${g};${b}m${run.text}`);
        activeEscape = true;
      } else {
        if (activeEscape) {
          parts.push(RESET);
          activeEscape = false;
        }
        parts.push(run.text);
      }
    }
    if (activeEscape) {
      parts.push(RESET);
    }
    renderedRows.push(parts.join(""));
  }

  return `${renderedRows.join("\n")}\n`;
}

/**
 * Exports a self-contained, zero-dependency React TSX component.
 */
export function exportAsciiAsReactComponent(
  grid: AsciiGridResult,
  rawTitle = "DittohAsciiArt",
  partialConfig?: Partial<AsciiExportConfig>
): string {
  const config = resolveSafeExportConfig(grid, partialConfig);
  const bgHex = grid.backgroundColorHex
    ? normalizeHexColor(grid.backgroundColorHex)
    : null;
  const defaultFgHex = normalizeHexColor(grid.defaultForegroundHex) ?? "#000000";

  const rowsData: Array<Array<[string, string | null]>> = [];
  for (let row = 0; row < grid.rows; row += 1) {
    const runs = extractRowColorRuns(grid, row);
    rowsData.push(
      runs.map((run) => [
        stripXmlControlChars(run.text),
        run.colorHex ? (normalizeHexColor(run.colorHex) ?? defaultFgHex) : null,
      ])
    );
  }

  const safeLabel = stripXmlControlChars(rawTitle).replaceAll('"', "'").slice(0, 80);

  return [
    `import type { CSSProperties } from "react";`,
    ``,
    `const ROWS: ReadonlyArray<ReadonlyArray<readonly [string, string | null]>> = ${JSON.stringify(rowsData)};`,
    ``,
    `export function DittohAsciiArt({ style }: { style?: CSSProperties }) {`,
    `  return (`,
    `    <pre`,
    `      aria-label=${JSON.stringify(safeLabel || "Dittoh ASCII art")}`,
    `      style={{`,
    `        margin: 0,`,
    `        padding: "16px",`,
    `        overflowX: "auto",`,
    `        backgroundColor: ${JSON.stringify(bgHex ?? "transparent")},`,
    `        color: ${JSON.stringify(defaultFgHex)},`,
    `        fontFamily: 'ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, Consolas, monospace',`,
    `        fontSize: "${config.fontSizePx}px",`,
    `        lineHeight: 1.18,`,
    `        letterSpacing: "${config.characterSpacingPx}px",`,
    `        whiteSpace: "pre",`,
    `        ...style,`,
    `      }}`,
    `    >`,
    `      {ROWS.map((runs, rowIndex) => (`,
    `        <span key={rowIndex} style={{ display: "block" }}>`,
    `          {runs.map(([text, color], runIndex) =>`,
    `            color ? (`,
    `              <span key={runIndex} style={{ color }}>`,
    `                {text}`,
    `              </span>`,
    `            ) : (`,
    `              text`,
    `            )`,
    `          )}`,
    `        </span>`,
    `      ))}`,
    `    </pre>`,
    `  );`,
    `}`,
    ``,
  ].join("\n");
}

export function computeGridMetrics(
  grid: AsciiGridResult,
  config: AsciiExportConfig
): {
  width: number;
  height: number;
  paddingX: number;
  paddingY: number;
  fontSizePx: number;
  cellAdvanceX: number;
  lineHeightPx: number;
} {
  const baseAdvance = config.fontSizePx * 0.62 + config.characterSpacingPx;
  const basePad = config.fontSizePx * 1.25;
  const baseWidth = Math.max(1, grid.columns * baseAdvance + basePad * 2);
  const scale = clamp(config.targetWidthPx / baseWidth, 0.25, 8);

  const fontSizePx = config.fontSizePx * scale;
  const cellAdvanceX = baseAdvance * scale;
  const lineHeightPx = fontSizePx * 1.18;
  const paddingX = basePad * scale;
  const paddingY = basePad * scale;
  const width = clamp(
    Math.round(grid.columns * cellAdvanceX + paddingX * 2),
    16,
    MAX_EXPORT_DIM_PX
  );
  const height = clamp(
    Math.round(grid.rows * lineHeightPx + paddingY * 2),
    16,
    MAX_EXPORT_DIM_PX
  );

  return {
    width,
    height,
    paddingX,
    paddingY,
    fontSizePx,
    cellAdvanceX,
    lineHeightPx,
  };
}

export function exportAsciiAsSvg(
  grid: AsciiGridResult,
  partialConfig?: Partial<AsciiExportConfig>
): string {
  const config = resolveSafeExportConfig(grid, partialConfig);
  const metrics = computeGridMetrics(grid, config);
  const bgHex = grid.backgroundColorHex
    ? normalizeHexColor(grid.backgroundColorHex)
    : null;
  const defaultFgHex = normalizeHexColor(grid.defaultForegroundHex) ?? "#000000";

  const rowsMarkup: string[] = [];
  for (let row = 0; row < grid.rows; row += 1) {
    const y = (metrics.paddingY + metrics.fontSizePx + row * metrics.lineHeightPx).toFixed(2);
    const runs = extractRowColorRuns(grid, row);
    let colOffset = 0;
    const tspans: string[] = [];

    for (const run of runs) {
      const charCount = Array.from(run.text).length;
      if (run.colorHex !== null) {
        const x = (metrics.paddingX + colOffset * metrics.cellAdvanceX).toFixed(2);
        const safeFill = normalizeHexColor(run.colorHex) ?? defaultFgHex;
        tspans.push(
          `<tspan x="${x}" y="${y}" fill="${safeFill}" xml:space="preserve">${escapeXmlText(
            run.text
          )}</tspan>`
        );
      }
      colOffset += charCount;
    }

    if (tspans.length > 0) {
      rowsMarkup.push(
        `<text x="${metrics.paddingX.toFixed(2)}" y="${y}" xml:space="preserve">${tspans.join(
          ""
        )}</text>`
      );
    }
  }

  const bgRect = bgHex
    ? `  <rect width="100%" height="100%" fill="${bgHex}" />\n`
    : "";
  const letterSpacingAttr =
    config.characterSpacingPx > 0
      ? ` letter-spacing="${(config.characterSpacingPx * (metrics.fontSizePx / config.fontSizePx)).toFixed(2)}px"`
      : "";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${metrics.width} ${metrics.height}" width="${metrics.width}" height="${metrics.height}" role="img" aria-label="Dittoh ASCII art export">`,
    bgRect +
      `  <g font-family="ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, Consolas, monospace" font-size="${metrics.fontSizePx.toFixed(
        2
      )}px"${letterSpacingAttr}>`,
    ...rowsMarkup.map((line) => `    ${line}`),
    "  </g>",
    "</svg>",
    "",
  ].join("\n");
}

export function exportAsciiAsHtml(
  grid: AsciiGridResult,
  rawTitle = "Dittoh ASCII Export",
  partialConfig?: Partial<AsciiExportConfig>
): string {
  const config = resolveSafeExportConfig(grid, partialConfig);
  const safeTitle = escapeHtmlText(
    stripXmlControlChars(rawTitle).slice(0, 80) || "Dittoh ASCII Export"
  );
  const bgHex = grid.backgroundColorHex
    ? normalizeHexColor(grid.backgroundColorHex)
    : null;
  const pageBg = bgHex ?? "#ffffff";
  const preBg = bgHex ?? "transparent";
  const defaultFgHex = normalizeHexColor(grid.defaultForegroundHex) ?? "#000000";

  const renderedRows: string[] = [];
  for (let row = 0; row < grid.rows; row += 1) {
    const runs = extractRowColorRuns(grid, row);
    const spans = runs.map((run) => {
      const escaped = escapeHtmlText(run.text);
      if (run.colorHex === null) {
        return escaped;
      }
      const safeColor = normalizeHexColor(run.colorHex) ?? defaultFgHex;
      return `<span style="color:${safeColor}">${escaped}</span>`;
    });
    renderedRows.push(spans.join(""));
  }

  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\';" />',
    `  <title>${safeTitle}</title>`,
    "  <style>",
    "    * { box-sizing: border-box; }",
    `    body { margin: 0; padding: 24px; background: ${pageBg}; color: ${defaultFgHex}; font-family: ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, Consolas, monospace; }`,
    `    main { max-width: ${config.targetWidthPx}px; margin: 0 auto; overflow-x: auto; }`,
    `    pre { margin: 0; padding: 16px; background: ${preBg}; font-size: ${config.fontSizePx}px; line-height: 1.18; letter-spacing: ${config.characterSpacingPx}px; white-space: pre; font-family: inherit; }`,
    "  </style>",
    "</head>",
    "<body>",
    "  <main>",
    `    <pre aria-label="${safeTitle}">${renderedRows.join("\n")}</pre>`,
    "  </main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

function drawCheckerboard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tileSize = 12,
  darkContrast = false
): void {
  ctx.fillStyle = darkContrast ? "#1b1b1b" : "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = darkContrast ? "#2a2a2a" : "#e6e6e6";
  for (let y = 0; y < height; y += tileSize) {
    for (let x = 0; x < width; x += tileSize) {
      if (((x / tileSize + y / tileSize) | 0) % 2 === 1) {
        ctx.fillRect(x, y, tileSize, tileSize);
      }
    }
  }
}

function shouldUseDarkCheckerboard(grid: AsciiGridResult): boolean {
  let lumSum = 0;
  let visibleCount = 0;

  for (let row = 0; row < grid.rows; row += 1) {
    const lineChars = Array.from(grid.lines[row] ?? "");
    for (let col = 0; col < grid.columns; col += 1) {
      if ((lineChars[col] ?? " ") === " ") {
        continue;
      }
      const idx = (row * grid.columns + col) * 4;
      if ((grid.cellRgba[idx + 3] ?? 0) === 0) {
        continue;
      }
      const r = grid.cellRgba[idx] ?? 0;
      const g = grid.cellRgba[idx + 1] ?? 0;
      const b = grid.cellRgba[idx + 2] ?? 0;
      lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      visibleCount += 1;
    }
  }

  return visibleCount > 0 && lumSum / visibleCount > 0.72;
}

export interface CanvasSourceImage {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

export interface CanvasRenderOptions {
  targetWidthPx?: number;
  fontSizePx?: number;
  characterSpacingPx?: number;
  showCheckerboardOnTransparent?: boolean;
  pixelRatio?: number;
  effects?: Partial<AsciiEffectsConfig>;
  sourceImage?: CanvasSourceImage | null;
  forceOpaqueBackgroundHex?: string;
}

function drawBlurredBackdrop(
  ctx: CanvasRenderingContext2D,
  source: CanvasSourceImage,
  width: number,
  height: number,
  opacityPercent: number,
  blurPx: number
): void {
  if (typeof document === "undefined" || source.width <= 0 || source.height <= 0) {
    return;
  }
  const offscreen = document.createElement("canvas");
  offscreen.width = source.width;
  offscreen.height = source.height;
  const offCtx = offscreen.getContext("2d");
  if (!offCtx) {
    return;
  }
  const imageData = offCtx.createImageData(source.width, source.height);
  imageData.data.set(source.rgba);
  offCtx.putImageData(imageData, 0, 0);

  ctx.save();
  ctx.globalAlpha = clamp(opacityPercent / 100, 0, 1);
  if (blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }
  ctx.drawImage(offscreen, 0, 0, width, height);
  ctx.restore();

  offscreen.width = 0;
  offscreen.height = 0;
}

function drawPostEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fx: AsciiEffectsConfig
): void {
  if (fx.scanlines > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${((fx.scanlines / 100) * 0.42).toFixed(3)})`;
    const step = Math.max(3, Math.round(height / 240));
    for (let y = 0; y < height; y += step * 2) {
      ctx.fillRect(0, y, width, step);
    }
    ctx.restore();
  }

  if (fx.grain > 0 && typeof document !== "undefined") {
    const tile = 96;
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = tile;
    grainCanvas.height = tile;
    const gCtx = grainCanvas.getContext("2d");
    if (gCtx) {
      const img = gCtx.createImageData(tile, tile);
      let seed = 1337;
      const alpha = Math.round((fx.grain / 100) * 48);
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = alpha;
      }
      gCtx.putImageData(img, 0, 0);
      const pattern = ctx.createPattern(grainCanvas, "repeat");
      if (pattern) {
        ctx.save();
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      grainCanvas.width = 0;
      grainCanvas.height = 0;
    }
  }

  if (fx.vignette > 0) {
    ctx.save();
    const cx = width / 2;
    const cy = height / 2;
    const outerRadius = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      outerRadius * 0.32,
      cx,
      cy,
      outerRadius
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, `rgba(0, 0, 0, ${((fx.vignette / 100) * 0.72).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export function renderAsciiToCanvas(
  canvas: HTMLCanvasElement,
  grid: AsciiGridResult,
  options: CanvasRenderOptions = {}
): { width: number; height: number } {
  const config = resolveSafeExportConfig(grid, {
    targetWidthPx: options.targetWidthPx,
    fontSizePx: options.fontSizePx,
    characterSpacingPx: options.characterSpacingPx,
  });
  const metrics = computeGridMetrics(grid, config);
  const dpr = clamp(options.pixelRatio ?? 1, 1, 2);
  const fx = resolveEffectsConfig(options.effects);

  canvas.width = Math.min(MAX_EXPORT_DIM_PX, Math.round(metrics.width * dpr));
  canvas.height = Math.min(MAX_EXPORT_DIM_PX, Math.round(metrics.height * dpr));

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context is unavailable.");
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, metrics.width, metrics.height);

  const effectiveBgHex =
    grid.backgroundColorHex ?? options.forceOpaqueBackgroundHex ?? null;

  if (effectiveBgHex) {
    ctx.fillStyle = normalizeHexColor(effectiveBgHex) ?? "#ffffff";
    ctx.fillRect(0, 0, metrics.width, metrics.height);
  } else if (options.showCheckerboardOnTransparent) {
    drawCheckerboard(
      ctx,
      metrics.width,
      metrics.height,
      10,
      shouldUseDarkCheckerboard(grid)
    );
  }

  if (fx.backdropOpacity > 0 && options.sourceImage) {
    drawBlurredBackdrop(
      ctx,
      options.sourceImage,
      metrics.width,
      metrics.height,
      fx.backdropOpacity,
      fx.backdropBlurPx
    );
  }

  ctx.font = `${metrics.fontSizePx.toFixed(2)}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textBaseline = "top";

  const glowRadius = fx.glow > 0 ? (fx.glow / 100) * Math.max(4, metrics.fontSizePx * 0.9) : 0;

  for (let row = 0; row < grid.rows; row += 1) {
    const y = metrics.paddingY + row * metrics.lineHeightPx;
    const lineChars = Array.from(grid.lines[row] ?? "");

    for (let col = 0; col < grid.columns; col += 1) {
      const ch = lineChars[col] ?? " ";
      if (ch === " ") {
        continue;
      }
      const idx = (row * grid.columns + col) * 4;
      const alpha = grid.cellRgba[idx + 3] ?? 0;
      if (alpha === 0) {
        continue;
      }

      const r = grid.cellRgba[idx] ?? 0;
      const g = grid.cellRgba[idx + 1] ?? 0;
      const b = grid.cellRgba[idx + 2] ?? 0;
      const fill = `rgb(${r}, ${g}, ${b})`;
      ctx.fillStyle = fill;
      if (glowRadius > 0) {
        ctx.shadowColor = fill;
        ctx.shadowBlur = glowRadius;
      }
      ctx.fillText(ch, metrics.paddingX + col * metrics.cellAdvanceX, y);
    }
  }

  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";

  drawPostEffects(ctx, metrics.width, metrics.height, fx);

  ctx.restore();
  return { width: metrics.width, height: metrics.height };
}

export interface RasterExportExtras {
  effects?: Partial<AsciiEffectsConfig>;
  sourceImage?: CanvasSourceImage | null;
}

export async function exportAsciiAsPngBlob(
  grid: AsciiGridResult,
  partialConfig?: Partial<AsciiExportConfig>,
  extras?: RasterExportExtras
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  renderAsciiToCanvas(canvas, grid, {
    targetWidthPx: partialConfig?.targetWidthPx,
    fontSizePx: partialConfig?.fontSizePx,
    characterSpacingPx: partialConfig?.characterSpacingPx,
    showCheckerboardOnTransparent: false,
    pixelRatio: 1,
    effects: extras?.effects,
    sourceImage: extras?.sourceImage,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) {
        reject(new Error("Browser failed to encode ASCII PNG export."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export async function exportAsciiAsJpgBlob(
  grid: AsciiGridResult,
  partialConfig?: Partial<AsciiExportConfig>,
  extras?: RasterExportExtras
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  renderAsciiToCanvas(canvas, grid, {
    targetWidthPx: partialConfig?.targetWidthPx,
    fontSizePx: partialConfig?.fontSizePx,
    characterSpacingPx: partialConfig?.characterSpacingPx,
    showCheckerboardOnTransparent: false,
    pixelRatio: 1,
    effects: extras?.effects,
    sourceImage: extras?.sourceImage,
    forceOpaqueBackgroundHex: shouldUseDarkCheckerboard(grid) ? "#0a0a0a" : "#ffffff",
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) {
          reject(new Error("Browser failed to encode ASCII JPG export."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      0.92
    );
  });
}
