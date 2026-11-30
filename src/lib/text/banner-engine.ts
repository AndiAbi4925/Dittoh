import { resolvePaletteDefinition } from "@/lib/ascii/presets";
import type { AsciiGridResult, AsciiPaletteId } from "@/lib/ascii/types";
import { normalizeHexColor, parseHexToRgb } from "@/lib/media/colors";

export type BannerFontId =
  | "block"
  | "shadow"
  | "dot-matrix"
  | "slant"
  | "outline"
  | "braille"
  | "binary"
  | "retro-hash";

export type BannerBorderStyle = "none" | "single" | "double" | "ascii";
export type BannerAlign = "left" | "center" | "right";

export interface BannerRenderSettings {
  text: string;
  fontId: BannerFontId;
  letterSpacing: number;
  align: BannerAlign;
  border: BannerBorderStyle;
  paletteId: AsciiPaletteId;
  foregroundHex: string;
  backgroundHex: string;
  transparentBackground: boolean;
}

export const BANNER_FONTS: ReadonlyArray<{
  id: BannerFontId;
  label: string;
  tagline: string;
}> = [
  { id: "block", label: "SOLID BLOCK", tagline: "Bold full-block terminal header" },
  { id: "shadow", label: "ANSI SHADOW", tagline: "3D shaded block drop-shadow" },
  { id: "dot-matrix", label: "DOT MATRIX", tagline: "Hardware LED dot-grid display" },
  { id: "slant", label: "SLANT ITALIC", tagline: "Dynamic forward-angled slashes" },
  { id: "outline", label: "WIREFRAME", tagline: "Crisp hollow contour lettering" },
  { id: "braille", label: "BRAILLE 2X4", tagline: "Compact high-res Braille header" },
  { id: "binary", label: "BINARY 01", tagline: "Machine bit-stream typography" },
  { id: "retro-hash", label: "CLASSIC #", tagline: "Pure 7-bit ASCII README banner" },
];

export const BANNER_PRESET_PHRASES: readonly string[] = [
  "DITTOH",
  "HELLO WORLD",
  "OPEN SOURCE",
  "BUILD FAST",
  "ASCII ART",
  "SYSTEM READY",
];

export const DEFAULT_BANNER_SETTINGS: BannerRenderSettings = {
  text: "DITTOH",
  fontId: "shadow",
  letterSpacing: 1,
  align: "center",
  border: "none",
  paletteId: "none",
  foregroundHex: "#000000",
  backgroundHex: "#ffffff",
  transparentBackground: false,
};

// Crisp 5-wide x 5-tall bitmap glyphs for A-Z, 0-9, and common ASCII punctuation.
const GLYPHS_5X5: Record<string, readonly [string, string, string, string, string]> = {
  A: ["01110", "10001", "11111", "10001", "10001"],
  B: ["11110", "10001", "11110", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  F: ["11111", "10000", "11110", "10000", "10000"],
  G: ["01111", "10000", "10111", "10001", "01110"],
  H: ["10001", "10001", "11111", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "11100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "11110", "10000", "10000"],
  Q: ["01110", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "11110", "10010", "10001"],
  S: ["01111", "10000", "01110", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
  X: ["10001", "01010", "00100", "01010", "10001"],
  Y: ["10001", "01010", "00100", "00100", "00100"],
  Z: ["11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10011", "10101", "11001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00110", "01000", "11111"],
  "3": ["11110", "00001", "01110", "00001", "11110"],
  "4": ["10010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "11110"],
  "6": ["01110", "10000", "11110", "10001", "01110"],
  "7": ["11111", "00010", "00100", "01000", "01000"],
  "8": ["01110", "10001", "01110", "10001", "01110"],
  "9": ["01110", "10001", "01111", "00001", "01110"],
  " ": ["000", "000", "000", "000", "000"],
  "-": ["0000", "0000", "1111", "0000", "0000"],
  "_": ["0000", "0000", "0000", "0000", "1111"],
  ".": ["00", "00", "00", "00", "10"],
  ",": ["00", "00", "00", "01", "10"],
  "!": ["1", "1", "1", "0", "1"],
  "?": ["01110", "10001", "00110", "00000", "00100"],
  ":": ["0", "1", "0", "1", "0"],
  "/": ["00001", "00010", "00100", "01000", "10000"],
  "+": ["00000", "00100", "01110", "00100", "00000"],
  "=": ["0000", "1111", "0000", "1111", "0000"],
  "#": ["01010", "11111", "01010", "11111", "01010"],
  "@": ["01110", "10111", "10101", "10000", "01111"],
  "&": ["01100", "10010", "01101", "10010", "01101"],
  "(": ["01", "10", "10", "10", "01"],
  ")": ["10", "01", "01", "01", "10"],
  "*": ["00100", "10101", "01110", "10101", "00100"],
};

const BRAILLE_BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const;

function sanitizeLines(raw: string): string[] {
  const cleaned = raw
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .toUpperCase()
    .split(/\r?\n/)
    .map((l) => l.trim().slice(0, 24))
    .filter((l) => l.length > 0)
    .slice(0, 3);
  return cleaned.length > 0 ? cleaned : ["DITTOH"];
}

function buildLineBitmap(line: string, spacing: number): number[][] {
  const gap = Math.max(0, Math.min(3, Math.round(spacing)));
  const rows: number[][] = [[], [], [], [], []];

  for (let idx = 0; idx < line.length; idx += 1) {
    const ch = line[idx] ?? " ";
    const glyph = GLYPHS_5X5[ch] ?? GLYPHS_5X5["?"]!;
    for (let r = 0; r < 5; r += 1) {
      const pattern = glyph[r] ?? "";
      for (let c = 0; c < pattern.length; c += 1) {
        rows[r]!.push(pattern[c] === "1" ? 1 : 0);
      }
      if (idx < line.length - 1) {
        for (let g = 0; g < gap; g += 1) {
          rows[r]!.push(0);
        }
      }
    }
  }
  return rows;
}

function stylizeBitmapLine(
  bitmap: number[][],
  fontId: BannerFontId
): string[] {
  const height = bitmap.length;
  const width = bitmap[0]?.length ?? 0;

  if (fontId === "braille") {
    // Upscale 2x horizontally & vertically so 5x5 maps cleanly onto 2x4 Braille cells
    const upH = height * 2;
    const upW = width * 2;
    const cellRows = Math.ceil(upH / 4);
    const cellCols = Math.ceil(upW / 2);
    const out: string[] = [];

    for (let cr = 0; cr < cellRows; cr += 1) {
      let line = "";
      for (let cc = 0; cc < cellCols; cc += 1) {
        let mask = 0;
        for (let sy = 0; sy < 4; sy += 1) {
          for (let sx = 0; sx < 2; sx += 1) {
            const py = Math.floor((cr * 4 + sy) / 2);
            const px = Math.floor((cc * 2 + sx) / 2);
            if ((bitmap[py]?.[px] ?? 0) === 1) {
              mask |= BRAILLE_BITS[sy]?.[sx] ?? 0;
            }
          }
        }
        line += mask === 0 ? " " : String.fromCharCode(0x2800 + mask);
      }
      out.push(line);
    }
    return out;
  }

  if (fontId === "shadow") {
    const outH = height + 1;
    const outW = width * 2 + 1;
    const grid = Array.from({ length: outH }, () =>
      new Array<string>(outW).fill(" ")
    );
    // Drop shadow layer first (shifted right 1, down 1)
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        if (bitmap[r]?.[c] === 1) {
          grid[r + 1]![c * 2 + 1] = "░";
          if (c * 2 + 2 < outW) {
            grid[r + 1]![c * 2 + 2] = "░";
          }
        }
      }
    }
    // Foreground solid layer
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        if (bitmap[r]?.[c] === 1) {
          grid[r]![c * 2] = "█";
          grid[r]![c * 2 + 1] = "█";
        }
      }
    }
    return grid.map((row) => row.join(""));
  }

  if (fontId === "slant") {
    const out: string[] = [];
    for (let r = 0; r < height; r += 1) {
      const lead = " ".repeat(height - 1 - r);
      const trail = " ".repeat(r);
      let body = "";
      for (let c = 0; c < width; c += 1) {
        body += bitmap[r]?.[c] === 1 ? "//" : "  ";
      }
      out.push(`${lead}${body}${trail}`);
    }
    return out;
  }

  if (fontId === "outline") {
    // Expand 2x so outlines look crisp and readable
    const outH = height + 2;
    const outW = width * 2 + 2;
    const filled = (r: number, c: number) => {
      const br = r - 1;
      const bc = Math.floor((c - 1) / 2);
      if (br < 0 || br >= height || bc < 0 || bc >= width || c < 1 || c > width * 2) {
        return false;
      }
      return bitmap[br]?.[bc] === 1;
    };
    const out: string[] = [];
    for (let r = 0; r < outH; r += 1) {
      let rowStr = "";
      for (let c = 0; c < outW; c += 1) {
        if (filled(r, c)) {
          rowStr += "·";
        } else {
          const adj =
            filled(r - 1, c) ||
            filled(r + 1, c) ||
            filled(r, c - 1) ||
            filled(r, c + 1);
          rowStr += adj ? "#" : " ";
        }
      }
      out.push(rowStr);
    }
    return out;
  }

  // Standard 2-char-wide fonts: block, dot-matrix, binary, retro-hash
  const out: string[] = [];
  for (let r = 0; r < height; r += 1) {
    let rowStr = "";
    for (let c = 0; c < width; c += 1) {
      const on = bitmap[r]?.[c] === 1;
      if (fontId === "block") {
        rowStr += on ? "██" : "  ";
      } else if (fontId === "dot-matrix") {
        rowStr += on ? "● " : "· ";
      } else if (fontId === "binary") {
        rowStr += on ? (((r + c) & 1) === 0 ? "10" : "01") : "  ";
      } else {
        rowStr += on ? "##" : "  ";
      }
    }
    out.push(rowStr);
  }
  return out;
}

function alignLines(rawLines: string[], align: BannerAlign): string[] {
  const widths = rawLines.map((l) => Array.from(l).length);
  const maxWidth = Math.max(1, ...widths);
  return rawLines.map((line, i) => {
    const len = widths[i] ?? 0;
    const diff = Math.max(0, maxWidth - len);
    if (align === "center") {
      const left = Math.floor(diff / 2);
      const right = diff - left;
      return `${" ".repeat(left)}${line}${" ".repeat(right)}`;
    }
    if (align === "right") {
      return `${" ".repeat(diff)}${line}`;
    }
    return `${line}${" ".repeat(diff)}`;
  });
}

function wrapBorder(lines: string[], border: BannerBorderStyle): string[] {
  if (border === "none") {
    return lines;
  }
  const innerWidth = Array.from(lines[0] ?? "").length;
  const chars =
    border === "double"
      ? { tl: "╔", tr: "╗", bl: "╚", br: "╝", h: "═", v: "║" }
      : border === "single"
        ? { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" }
        : { tl: "+", tr: "+", bl: "+", br: "+", h: "-", v: "|" };

  const horiz = chars.h.repeat(innerWidth + 2);
  const top = `${chars.tl}${horiz}${chars.tr}`;
  const bottom = `${chars.bl}${horiz}${chars.br}`;
  const body = lines.map((l) => `${chars.v} ${l} ${chars.v}`);
  return [top, ...body, bottom];
}

export function renderTextBannerToAsciiGrid(
  settings: BannerRenderSettings
): AsciiGridResult {
  const startedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  const textLines = sanitizeLines(settings.text);
  const styledGroups = textLines.map((l) =>
    stylizeBitmapLine(buildLineBitmap(l, settings.letterSpacing), settings.fontId)
  );

  const combined: string[] = [];
  styledGroups.forEach((group, idx) => {
    combined.push(...group);
    if (idx < styledGroups.length - 1) {
      combined.push("");
    }
  });

  const aligned = alignLines(combined, settings.align);
  const finalLines = wrapBorder(aligned, settings.border);

  const rows = finalLines.length;
  const columns = Math.max(1, ...finalLines.map((l) => Array.from(l).length));
  const paddedLines = finalLines.map((l) => {
    const chars = Array.from(l);
    return chars.length < columns
      ? l + " ".repeat(columns - chars.length)
      : l;
  });

  const palette = resolvePaletteDefinition(settings.paletteId);
  const paletteStops = palette
    ? palette.swatches.map(
        (hex) => parseHexToRgb(hex) ?? { r: 0, g: 0, b: 0, a: 255 }
      )
    : null;

  const fgHex = normalizeHexColor(settings.foregroundHex) ?? "#000000";
  const bgHex = normalizeHexColor(settings.backgroundHex) ?? "#ffffff";
  const fgRgb = parseHexToRgb(fgHex) ?? { r: 0, g: 0, b: 0, a: 255 };

  const backgroundColorHex = settings.transparentBackground
    ? null
    : palette
      ? palette.backgroundHex
      : bgHex;
  const defaultForegroundHex = palette
    ? (palette.swatches[palette.swatches.length - 1] ?? fgHex)
    : fgHex;

  const cellRgba = new Uint8ClampedArray(columns * rows * 4);

  for (let row = 0; row < rows; row += 1) {
    const chars = Array.from(paddedLines[row] ?? "");
    for (let col = 0; col < columns; col += 1) {
      const ch = chars[col] ?? " ";
      const idx = (row * columns + col) * 4;
      if (ch === " ") {
        cellRgba[idx + 3] = 0;
        continue;
      }

      if (paletteStops && paletteStops.length > 0) {
        const isSoft = ch === "░" || ch === "·";
        const ratio = isSoft
          ? 0.28
          : columns > 1
            ? 0.45 + (col / (columns - 1)) * 0.55
            : 1;
        const stopIdx = Math.max(
          0,
          Math.min(
            paletteStops.length - 1,
            Math.round(ratio * (paletteStops.length - 1))
          )
        );
        const stop = paletteStops[stopIdx] ?? paletteStops[paletteStops.length - 1]!;
        cellRgba[idx] = stop.r;
        cellRgba[idx + 1] = stop.g;
        cellRgba[idx + 2] = stop.b;
      } else {
        const isShadow = ch === "░" || ch === "·";
        cellRgba[idx] = isShadow ? Math.round(fgRgb.r * 0.55 + 90) : fgRgb.r;
        cellRgba[idx + 1] = isShadow ? Math.round(fgRgb.g * 0.55 + 90) : fgRgb.g;
        cellRgba[idx + 2] = isShadow ? Math.round(fgRgb.b * 0.55 + 90) : fgRgb.b;
      }
      cellRgba[idx + 3] = 255;
    }
  }

  const endedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    columns,
    rows,
    lines: paddedLines,
    cellRgba,
    backgroundColorHex,
    defaultForegroundHex,
    renderMs: Math.max(1, Math.round(endedAt - startedAt)),
  };
}
