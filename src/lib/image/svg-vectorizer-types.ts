import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";

export type VectorizerPresetId =
  | "editorial-4"
  | "mono-stamp"
  | "riso-3"
  | "poster-8"
  | "blueprint"
  | "dark-foil";

export interface VectorizerConfig {
  colorCount: number;
  gridCols: number;
  roundnessPct: number;
  minRunPx: number;
  transparentBg: boolean;
  strokeOutline: boolean;
  bgHex: string;
}

export interface VectorizerPreset {
  id: VectorizerPresetId;
  label: string;
  monoGlyph: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  config: VectorizerConfig;
}

export const DEFAULT_VECTORIZER_CONFIG: VectorizerConfig = {
  colorCount: 5,
  gridCols: 96,
  roundnessPct: 35,
  minRunPx: 1,
  transparentBg: false,
  strokeOutline: false,
  bgHex: "#fbf8f3",
};

export const VECTORIZER_PRESETS: readonly VectorizerPreset[] = [
  {
    id: "editorial-4",
    label: "Editorial 5",
    monoGlyph: "S5",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    config: {
      colorCount: 5,
      gridCols: 96,
      roundnessPct: 35,
      minRunPx: 1,
      transparentBg: false,
      strokeOutline: false,
      bgHex: "#fbf8f3",
    },
  },
  {
    id: "mono-stamp",
    label: "Mono Ink",
    monoGlyph: "2B",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#1f1a14",
    config: {
      colorCount: 2,
      gridCols: 112,
      roundnessPct: 20,
      minRunPx: 1,
      transparentBg: true,
      strokeOutline: false,
      bgHex: "#f7f2ea",
    },
  },
  {
    id: "riso-3",
    label: "Riso 3-Ink",
    monoGlyph: "R3",
    bgHex: "#f5ece0",
    fgHex: "#2b7cd3",
    accentHex: "#d65530",
    config: {
      colorCount: 3,
      gridCols: 84,
      roundnessPct: 55,
      minRunPx: 2,
      transparentBg: false,
      strokeOutline: false,
      bgHex: "#f5ece0",
    },
  },
  {
    id: "poster-8",
    label: "Poster 8",
    monoGlyph: "P8",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#2d7a4f",
    config: {
      colorCount: 8,
      gridCols: 116,
      roundnessPct: 25,
      minRunPx: 1,
      transparentBg: false,
      strokeOutline: false,
      bgHex: "#fbf8f3",
    },
  },
  {
    id: "blueprint",
    label: "Line Plot",
    monoGlyph: "LP",
    bgHex: "#132238",
    fgHex: "#e9f1fb",
    accentHex: "#4d98eb",
    config: {
      colorCount: 4,
      gridCols: 92,
      roundnessPct: 15,
      minRunPx: 1,
      transparentBg: false,
      strokeOutline: true,
      bgHex: "#132238",
    },
  },
  {
    id: "dark-foil",
    label: "Noir 6",
    monoGlyph: "N6",
    bgHex: "#191613",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    config: {
      colorCount: 6,
      gridCols: 100,
      roundnessPct: 40,
      minRunPx: 1,
      transparentBg: false,
      strokeOutline: false,
      bgHex: "#191613",
    },
  },
];

export function sanitizeVectorizerConfig(
  input: Partial<VectorizerConfig>,
  fallback: VectorizerConfig = DEFAULT_VECTORIZER_CONFIG
): VectorizerConfig {
  const clamp = (n: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, Math.round(n)));
  return {
    colorCount: clamp(input.colorCount ?? fallback.colorCount, 2, 12),
    gridCols: clamp(input.gridCols ?? fallback.gridCols, 32, 144),
    roundnessPct: clamp(input.roundnessPct ?? fallback.roundnessPct, 0, 100),
    minRunPx: clamp(input.minRunPx ?? fallback.minRunPx, 1, 4),
    transparentBg: Boolean(input.transparentBg ?? fallback.transparentBg),
    strokeOutline: Boolean(input.strokeOutline ?? fallback.strokeOutline),
    bgHex:
      typeof input.bgHex === "string" && /^#[0-9a-fA-F]{6}$/.test(input.bgHex)
        ? input.bgHex
        : fallback.bgHex,
  };
}

export function getVectorizerPresetById(id: string): VectorizerPreset | undefined {
  return VECTORIZER_PRESETS.find((p) => p.id === id);
}

export function resolveInitialVectorizerPreset(
  raw: string | null
): VectorizerPreset {
  if (raw) {
    const match = getVectorizerPresetById(raw.trim().toLowerCase());
    if (match) return match;
  }
  return VECTORIZER_PRESETS[0]!;
}

export function toVectorizerVisualRailItems(): VisualPresetItem[] {
  return VECTORIZER_PRESETS.map((p) => ({
    id: p.id,
    label: p.label,
    bgHex: p.bgHex,
    fgHex: p.fgHex,
    accentHex: p.accentHex,
    glyph: p.monoGlyph,
  }));
}
