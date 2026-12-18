import {
  latexToPlainEnglish,
  latexToUnicode,
  looksLikeLatex,
  stripMathDelimiters,
} from "@/lib/docs/latex-readable";
import { matchToolsForFile, searchTools, type ToolDefinition } from "@/lib/tools/registry";

export interface LatexInspection {
  raw: string;
  cleaned: string;
  unicode: string;
  english: string;
}

export interface ColourInspection {
  hex: string;
  rgb: string;
  hsl: string;
  r: number;
  g: number;
  b: number;
  contrastOnWhite: number;
  contrastOnBlack: number;
  aaWhite: boolean;
  aaBlack: boolean;
}

export interface OmniDetectionResult {
  kind: "empty" | "colour" | "url" | "latex" | "query";
  colour?: ColourInspection;
  urlHost?: string;
  latex?: LatexInspection;
  tools: ToolDefinition[];
}

function srgbChannelToLinear(value255: number): number {
  const c = value255 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

function rgbToHslString(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export function parseHexColour(input: string): ColourInspection | null {
  const trimmed = input.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  const raw = match?.[1];
  if (!raw) {
    return null;
  }
  const full =
    raw.length === 3
      ? `${raw.charAt(0)}${raw.charAt(0)}${raw.charAt(1)}${raw.charAt(1)}${raw.charAt(2)}${raw.charAt(2)}`
      : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = relativeLuminance(r, g, b);
  const contrastOnWhite = contrastRatio(lum, 1);
  const contrastOnBlack = contrastRatio(lum, 0);

  return {
    hex: `#${full.toLowerCase()}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: rgbToHslString(r, g, b),
    r,
    g,
    b,
    contrastOnWhite,
    contrastOnBlack,
    aaWhite: contrastOnWhite >= 4.5,
    aaBlack: contrastOnBlack >= 4.5,
  };
}

export function analyzeOmniInput(input: string): OmniDetectionResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      kind: "empty",
      tools: searchTools("", { includeUpcoming: false }),
    };
  }

  if (trimmed.startsWith("#")) {
    const colour = parseHexColour(trimmed);
    if (colour) {
      return {
        kind: "colour",
        colour,
        tools: searchTools("colour", { includeUpcoming: true }),
      };
    }
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const isMediaHost = /(youtube\.com|youtu\.be|x\.com|twitter\.com|instagram\.com)/i.test(
        parsed.hostname
      );
      return {
        kind: "url",
        urlHost: parsed.hostname,
        tools: isMediaHost
          ? searchTools("download", { includeUpcoming: true })
          : searchTools("banner", { includeUpcoming: true }),
      };
    } catch {
      // Fall through to normal query search.
    }
  }

  if (looksLikeLatex(trimmed)) {
    const cleaned = stripMathDelimiters(trimmed);
    return {
      kind: "latex",
      latex: {
        raw: trimmed,
        cleaned,
        unicode: latexToUnicode(cleaned),
        english: latexToPlainEnglish(cleaned),
      },
      tools: searchTools("latex", { includeUpcoming: true }),
    };
  }

  return {
    kind: "query",
    tools: searchTools(trimmed, { includeUpcoming: true }),
  };
}

export function detectToolsForDroppedFiles(files: readonly File[]): ToolDefinition[] {
  if (files.length === 0) {
    return [];
  }
  const hasPdf = files.some(
    (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
  );
  const hasImage = files.some(
    (f) =>
      f.type.startsWith("image/") ||
      /\.(png|jpe?g|webp|avif|heic|dng|cr2|nef|arw)$/i.test(f.name)
  );
  const hasVideo = files.some(
    (f) =>
      f.type.startsWith("video/") || /\.(mp4|mov|webm|gif)$/i.test(f.name)
  );

  const hasTex = files.some((f) => /\.(tex|latex)$/i.test(f.name));
  const hasDocToMd = files.some((f) =>
    /\.(docx|pptx|xlsx|epub|html?|xhtml|csv|tsv|json|srt|vtt|rtf|eml|xml)$/i.test(
      f.name
    )
  );

  const unique = new Map<string, ToolDefinition>();
  for (const file of files) {
    for (const tool of matchToolsForFile(file)) {
      unique.set(tool.id, tool);
    }
  }

  // Prioritize multi-file PDF Merge when >1 PDFs are dropped, or Images -> PDF when >1 images are dropped.
  const list = Array.from(unique.values());
  return list.sort((a, b) => {
    const score = (tool: ToolDefinition): number => {
      if (hasTex && tool.id === "docs-latex") return 110;
      if (hasDocToMd && tool.id === "docs-to-markdown") return 105;
      if (hasPdf && files.length > 1 && tool.id === "pdf-organize") return 100;
      if (hasPdf && tool.category === "pdf") return 80;
      if (hasImage && files.length > 1 && tool.id === "pdf-from-image") return 95;
      if (hasImage && tool.id === "ascii-photo") return 90;
      if (hasVideo && tool.id === "ascii-video") return 95;
      return 10;
    };
    return score(b) - score(a);
  });
}
