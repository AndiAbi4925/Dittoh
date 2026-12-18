import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { STATE } from "mathjax-full/js/core/MathItem.js";
import { SerializedMmlVisitor } from "mathjax-full/js/core/MmlTree/SerializedMmlVisitor.js";
import "mathjax-full/js/input/tex/base/BaseConfiguration.js";
import "mathjax-full/js/input/tex/ams/AmsConfiguration.js";
import "mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js";
import "mathjax-full/js/input/tex/color/ColorConfiguration.js";
import "mathjax-full/js/input/tex/mhchem/MhchemConfiguration.js";
import "mathjax-full/js/input/tex/cancel/CancelConfiguration.js";
import "mathjax-full/js/input/tex/physics/PhysicsConfiguration.js";
import "mathjax-full/js/input/tex/textmacros/TextMacrosConfiguration.js";

import { stripMathDelimiters } from "@/lib/docs/latex-readable";
import {
  getFormulaTheme,
  type FormulaConfig,
} from "@/lib/docs/latex-types";

export interface LatexRenderSuccess {
  ok: true;
  cleanedLatex: string;
  svgMarkup: string;
  mathml: string;
  widthEx: number;
  heightEx: number;
  viewBox: [number, number, number, number];
}

export interface LatexRenderError {
  ok: false;
  cleanedLatex: string;
  error: string;
}

export type LatexRenderResult = LatexRenderSuccess | LatexRenderError;

export interface ComposedFormulaCard {
  svg: string;
  width: number;
  height: number;
}

class TexSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TexSyntaxError";
  }
}

interface MathJaxEngineSingleton {
  adaptor: ReturnType<typeof liteAdaptor>;
  doc: ReturnType<typeof mathjax.document>;
  mmlVisitor: SerializedMmlVisitor;
}

let cachedEngine: MathJaxEngineSingleton | null = null;

function getEngine(): MathJaxEngineSingleton {
  if (cachedEngine) {
    return cachedEngine;
  }
  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);

  const tex = new TeX({
    packages: [
      "base",
      "ams",
      "boldsymbol",
      "color",
      "mhchem",
      "cancel",
      "physics",
      "textmacros",
    ],
    formatError(_jax: unknown, err: { message?: string }) {
      throw new TexSyntaxError(err?.message || "Invalid LaTeX syntax");
    },
  });

  const svg = new SVG({
    fontCache: "local",
  });

  const doc = mathjax.document("", {
    InputJax: tex,
    OutputJax: svg,
  });

  const mmlVisitor = new SerializedMmlVisitor();
  cachedEngine = { adaptor, doc, mmlVisitor };
  return cachedEngine;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseExAttr(svgMarkup: string, attr: "width" | "height"): number {
  const m = svgMarkup.match(new RegExp(`${attr}="([0-9.]+)ex"`));
  const val = m?.[1] ? Number(m[1]) : NaN;
  return Number.isFinite(val) && val > 0 ? val : 10;
}

function parseViewBox(svgMarkup: string): [number, number, number, number] {
  const m = svgMarkup.match(/viewBox="([^"]+)"/);
  if (m?.[1]) {
    const parts = m[1]
      .trim()
      .split(/\s+/)
      .map((p) => Number(p));
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
      return [parts[0]!, parts[1]!, parts[2]!, parts[3]!];
    }
  }
  return [0, -1000, 10000, 2000];
}

/**
 * Compiles raw LaTeX synchronously into standalone vector SVG paths + native MathML.
 * Runs 100% locally in both browser and Node with zero external font or network fetches.
 */
export function renderLatexDocument(
  rawLatex: string,
  displayMode = true
): LatexRenderResult {
  const cleanedLatex = stripMathDelimiters(rawLatex);
  if (!cleanedLatex) {
    return {
      ok: false,
      cleanedLatex: "",
      error: "Enter a LaTeX expression to render.",
    };
  }

  try {
    const { adaptor, doc, mmlVisitor } = getEngine();
    const svgNode = doc.convert(cleanedLatex, { display: displayMode });
    const rawSvg = adaptor.innerHTML(svgNode);
    const svgMatch = rawSvg.match(/<svg[\s\S]*<\/svg>/);
    const svgMarkup = svgMatch ? svgMatch[0] : rawSvg;

    const mmlRoot = doc.convert(cleanedLatex, {
      display: displayMode,
      end: STATE.CONVERT,
    });
    const mathml = mmlVisitor.visitTree(mmlRoot);

    const widthEx = parseExAttr(svgMarkup, "width");
    const heightEx = parseExAttr(svgMarkup, "height");
    const viewBox = parseViewBox(svgMarkup);

    return {
      ok: true,
      cleanedLatex,
      svgMarkup,
      mathml,
      widthEx,
      heightEx,
      viewBox,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not parse LaTeX expression.";
    return {
      ok: false,
      cleanedLatex,
      error: message.replace(/^TeX parse error:\s*/i, ""),
    };
  }
}

/**
 * Wraps the pure-vector math SVG inside a styled, standalone Dittoh Formula Card SVG
 * ready for Figma, Illustrator, Keynote, GitHub READMEs, and 4K Canvas PNG export.
 */
export function composeFormulaCardSvg(
  rendered: LatexRenderSuccess,
  config: FormulaConfig
): ComposedFormulaCard {
  const theme = getFormulaTheme(config.theme);
  const pad = Math.max(16, Math.min(128, config.paddingPx));
  const scaleFactor = Math.max(0.6, Math.min(1.8, config.scalePct / 100));

  // MathJax 1ex at presentation scale is ~13.5px; scale cleanly with user dial
  const basePxPerEx = 13.5 * scaleFactor;
  const naturalMathW = Math.max(48, rendered.widthEx * basePxPerEx);
  const naturalMathH = Math.max(24, rendered.heightEx * basePxPerEx);

  const hasTitle = Boolean(config.title.trim()) && !theme.isTransparent;
  const hasEqNum = Boolean(config.equationNumber.trim());
  const headerBandH = hasTitle ? 38 : 0;
  const eqNumReserveW = hasEqNum ? 76 : 0;

  let cardW = Math.round(
    Math.max(460, naturalMathW + pad * 2 + eqNumReserveW * 2)
  );
  let cardH = Math.round(
    Math.max(190, naturalMathH + pad * 2 + headerBandH)
  );

  if (config.aspect === "16:9") {
    cardW = Math.max(960, Math.round(naturalMathW + pad * 2 + eqNumReserveW * 2));
    cardH = Math.round((cardW * 9) / 16);
    if (cardH < naturalMathH + pad * 2 + headerBandH) {
      cardH = Math.round(naturalMathH + pad * 2 + headerBandH);
      cardW = Math.round((cardH * 16) / 9);
    }
  } else if (config.aspect === "4:3") {
    cardW = Math.max(880, Math.round(naturalMathW + pad * 2 + eqNumReserveW * 2));
    cardH = Math.round((cardW * 3) / 4);
    if (cardH < naturalMathH + pad * 2 + headerBandH) {
      cardH = Math.round(naturalMathH + pad * 2 + headerBandH);
      cardW = Math.round((cardH * 4) / 3);
    }
  } else if (config.aspect === "1:1") {
    const side = Math.max(
      760,
      Math.round(naturalMathW + pad * 2 + eqNumReserveW * 2),
      Math.round(naturalMathH + pad * 2 + headerBandH)
    );
    cardW = side;
    cardH = side;
  }

  // Fit math cleanly inside available inner stage without ever clipping
  const availW = Math.max(120, cardW - pad * 2 - eqNumReserveW * 2);
  const availH = Math.max(80, cardH - pad * 2 - headerBandH);
  const fitRatio = Math.min(1, availW / naturalMathW, availH / naturalMathH);
  const drawMathW = Math.round(naturalMathW * fitRatio * 100) / 100;
  const drawMathH = Math.round(naturalMathH * fitRatio * 100) / 100;

  const mathX = Math.round(((cardW - drawMathW) / 2) * 100) / 100;
  const stageTop = pad + headerBandH;
  const mathY =
    Math.round((stageTop + (availH - drawMathH) / 2) * 100) / 100;

  // Replace currentColor inside MathJax SVG with explicit theme foreground color
  // and embed inner content inside a positioned nested <svg>.
  const innerMatch = rendered.svgMarkup.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
  const innerSvgBody = (innerMatch ? innerMatch[1]! : rendered.svgMarkup).replace(
    /currentColor/g,
    theme.foreground
  );

  const strokeBoost = Math.max(0, Math.min(40, config.strokeBoostPct));
  const extraStrokeWidth =
    strokeBoost > 0 ? Math.round((strokeBoost / 100) * 32) : 0;
  const [vbX, vbY, vbW, vbH] = rendered.viewBox;
  const radius = Math.max(0, Math.min(16, config.borderRadiusPx));

  const layers: string[] = [];

  // Optional drafting grid pattern def
  const defs: string[] = [];
  if (config.showGrid && !theme.isTransparent) {
    defs.push(
      `<pattern id="dittoh-formula-grid" width="24" height="24" patternUnits="userSpaceOnUse">` +
        `<circle cx="1.5" cy="1.5" r="1.15" fill="${theme.gridColor}" />` +
        `</pattern>`
    );
  }
  if (defs.length > 0) {
    layers.push(`<defs>${defs.join("")}</defs>`);
  }

  if (!theme.isTransparent) {
    layers.push(
      `<rect x="0.75" y="0.75" width="${cardW - 1.5}" height="${cardH - 1.5}" rx="${radius}" ry="${radius}" fill="${theme.background}" stroke="${theme.border}" stroke-width="1.5" />`
    );
    if (config.showGrid) {
      layers.push(
        `<rect x="1.5" y="1.5" width="${cardW - 3}" height="${cardH - 3}" rx="${Math.max(0, radius - 1)}" ry="${Math.max(0, radius - 1)}" fill="url(#dittoh-formula-grid)" />`
      );
    }
    if (config.accentBar) {
      layers.push(
        `<rect x="1.5" y="1.5" width="${cardW - 3}" height="4" fill="${theme.accent}" />`
      );
    }
  }

  if (hasTitle) {
    layers.push(
      `<text x="${pad}" y="${pad + 14}" fill="${theme.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="13" font-weight="700" letter-spacing="1.6">${escapeXml(
        config.title.trim().toUpperCase()
      )}</text>`
    );
  }

  if (hasEqNum) {
    const eqY = Math.round(mathY + drawMathH / 2 + 5);
    layers.push(
      `<text x="${cardW - pad}" y="${eqY}" text-anchor="end" fill="${theme.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="16" font-weight="600">${escapeXml(
        config.equationNumber.trim()
      )}</text>`
    );
  }

  // Nested pure vector math SVG
  layers.push(
    `<svg x="${mathX}" y="${mathY}" width="${drawMathW}" height="${drawMathH}" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" overflow="visible">` +
      `<g fill="${theme.foreground}" stroke="${theme.foreground}"${
        extraStrokeWidth > 0 ? ` stroke-width="${extraStrokeWidth}"` : ""
      }>` +
      innerSvgBody +
      `</g></svg>`
  );

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="${escapeXml(
      config.title.trim() || "Typeset LaTeX Formula"
    )}">` +
    layers.join("") +
    `</svg>`;

  return { svg, width: cardW, height: cardH };
}

/**
 * Renders a standalone pure-vector Formula Card SVG onto an HTMLCanvasElement
 * at the desired output resolution scale (HD / 2K / 4K).
 */
export async function renderFormulaSvgToCanvas(
  canvas: HTMLCanvasElement,
  card: ComposedFormulaCard,
  targetLongEdgePx: number
): Promise<void> {
  const longest = Math.max(card.width, card.height, 1);
  const scale = Math.max(1, targetLongEdgePx / longest);
  const outW = Math.max(2, Math.round(card.width * scale));
  const outH = Math.max(2, Math.round(card.height * scale));

  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context.");
  }
  ctx.clearRect(0, 0, outW, outH);

  const blob = new Blob([card.svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Could not rasterize formula SVG to PNG canvas."));
      image.src = url;
    });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, outW, outH);
  } finally {
    URL.revokeObjectURL(url);
  }
}
