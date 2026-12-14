export type SpecSheetPaper = "a4" | "letter";
export type SpecSheetOrientation = "portrait" | "landscape";
export type SpecSheetTheme = "paper" | "archival";

export interface SpecSheetMetaItem {
  label: string;
  value: string;
}

export interface SpecSheetSwatch {
  label: string;
  hex: string;
  note?: string;
}

export interface SpecSheetOptions {
  paper: SpecSheetPaper;
  orientation: SpecSheetOrientation;
  theme: SpecSheetTheme;
  plateCode: string;
  studioName: string;
  title: string;
  subtitle?: string;
  notes?: string;
  pngBytes?: Uint8Array;
  meta: SpecSheetMetaItem[];
  swatches?: SpecSheetSwatch[];
  issuedDate?: string;
}

export interface SpecSheetPageBox {
  width: number;
  height: number;
  paper: SpecSheetPaper;
  orientation: SpecSheetOrientation;
}

export interface SpecSheetPaletteRgb {
  bg: readonly [number, number, number];
  frameBg: readonly [number, number, number];
  ink: readonly [number, number, number];
  muted: readonly [number, number, number];
  rule: readonly [number, number, number];
  accent: readonly [number, number, number];
}

export const SPEC_SHEET_PAPER_PORTRAIT_PT: Record<
  SpecSheetPaper,
  { width: number; height: number }
> = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

export const SPEC_SHEET_THEMES: Record<SpecSheetTheme, SpecSheetPaletteRgb> = {
  paper: {
    bg: [247 / 255, 242 / 255, 234 / 255],
    frameBg: [251 / 255, 248 / 255, 243 / 255],
    ink: [31 / 255, 26 / 255, 20 / 255],
    muted: [101 / 255, 92 / 255, 79 / 255],
    rule: [204 / 255, 195 / 255, 181 / 255],
    accent: [214 / 255, 85 / 255, 48 / 255],
  },
  archival: {
    bg: [253 / 255, 252 / 255, 250 / 255],
    frameBg: [255 / 255, 255 / 255, 255 / 255],
    ink: [24 / 255, 21 / 255, 18 / 255],
    muted: [104 / 255, 96 / 255, 86 / 255],
    rule: [214 / 255, 208 / 255, 199 / 255],
    accent: [214 / 255, 85 / 255, 48 / 255],
  },
};

export const DEFAULT_SPEC_SHEET_PREFS = {
  paper: "a4" as SpecSheetPaper,
  orientation: "portrait" as SpecSheetOrientation,
  theme: "paper" as SpecSheetTheme,
};

export function resolveSpecSheetPageBox(
  paper: SpecSheetPaper,
  orientation: SpecSheetOrientation
): SpecSheetPageBox {
  const base = SPEC_SHEET_PAPER_PORTRAIT_PT[paper] ?? SPEC_SHEET_PAPER_PORTRAIT_PT.a4;
  if (orientation === "landscape") {
    return {
      width: base.height,
      height: base.width,
      paper,
      orientation,
    };
  }
  return {
    width: base.width,
    height: base.height,
    paper,
    orientation,
  };
}

export function parseHexToRgb01(
  hex: string
): readonly [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return null;
  }
  const r = parseInt(expanded.slice(0, 2), 16) / 255;
  const g = parseInt(expanded.slice(2, 4), 16) / 255;
  const b = parseInt(expanded.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function sanitizeSpecSheetMeta(
  meta: readonly SpecSheetMetaItem[]
): SpecSheetMetaItem[] {
  return meta
    .filter((item) => item.label.trim().length > 0 && item.value.trim().length > 0)
    .slice(0, 8)
    .map((item) => ({
      label: item.label.trim().slice(0, 32),
      value: item.value.trim().slice(0, 64),
    }));
}

export function sanitizeSpecSheetSwatches(
  swatches: readonly SpecSheetSwatch[] | undefined
): SpecSheetSwatch[] {
  if (!swatches) return [];
  return swatches
    .filter((s) => parseHexToRgb01(s.hex) !== null)
    .slice(0, 12)
    .map((s) => ({
      label: s.label.trim().slice(0, 20),
      hex: s.hex.trim().toUpperCase(),
      note: s.note ? s.note.trim().slice(0, 28) : undefined,
    }));
}
