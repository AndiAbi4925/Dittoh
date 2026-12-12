import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import {
  sanitizeStickerConfig,
  type StickerConfig,
} from "@/lib/image/sticker-types";

export interface StickerVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  patch: Partial<StickerConfig>;
}

export const STICKER_VISUAL_PRESETS: readonly StickerVisualPreset[] = [
  {
    id: "vinyl-diecut",
    label: "Vinyl Die-Cut",
    glyph: "DC",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Crisp warm-paper vinyl border hugged tightly to cutout edges",
    patch: {
      mode: "die-cut",
      finish: "matte",
      borderWidthPx: 26,
      borderHex: "#fbf8f3",
      innerBorderHex: "#1f1a14",
      rotationDeg: -3,
      shadowBlur: 24,
      peelAmount: 16,
    },
  },
  {
    id: "vintage-postage",
    label: "Vintage Stamp",
    glyph: "042",
    bgHex: "#f2ece2",
    fgHex: "#1f1a14",
    accentHex: "#c98a18",
    subtitle: "Perforated postage teeth with warm archival paper and postmark",
    patch: {
      mode: "stamp",
      finish: "paper",
      borderWidthPx: 24,
      borderHex: "#f7f2ea",
      innerBorderHex: "#1f1a14",
      rotationDeg: 2,
      shadowBlur: 20,
      peelAmount: 10,
      stampToothSizePx: 14,
      stampTitle: "DITTOH POST",
      stampValue: "042",
      stampPostmark: true,
    },
  },
  {
    id: "holo-starburst",
    label: "Holo Star",
    glyph: "*",
    bgHex: "#201a2d",
    fgHex: "#f7f2ea",
    accentHex: "#62b0ff",
    subtitle: "10-point starburst sticker coated in prismatic foil",
    patch: {
      mode: "shaped",
      shape: "star",
      finish: "holographic",
      borderWidthPx: 22,
      borderHex: "#ffffff",
      innerBorderHex: "#2b7cd3",
      rotationDeg: -6,
      shadowBlur: 28,
      peelAmount: 24,
    },
  },
  {
    id: "paper-scallop",
    label: "Scallop Seal",
    glyph: "@",
    bgHex: "#e7d8be",
    fgHex: "#3d2d1d",
    accentHex: "#d65530",
    subtitle: "18-lobe scalloped wax-style stamp on uncoated kraft stock",
    patch: {
      mode: "shaped",
      shape: "scalloped",
      finish: "paper",
      borderWidthPx: 24,
      borderHex: "#e7d8be",
      innerBorderHex: "#4a3320",
      rotationDeg: 4,
      shadowBlur: 18,
      peelAmount: 12,
    },
  },
  {
    id: "vermillion-seal",
    label: "Vermillion Cut",
    glyph: "OP",
    bgHex: "#d65530",
    fgHex: "#fbf8f3",
    accentHex: "#1f1a14",
    subtitle: "High-visibility vermillion die-cut vinyl with glossy sheen",
    patch: {
      mode: "die-cut",
      finish: "glossy",
      borderWidthPx: 30,
      borderHex: "#d65530",
      innerBorderHex: "#1f1a14",
      rotationDeg: -2,
      shadowBlur: 26,
      peelAmount: 28,
    },
  },
  {
    id: "matte-circle",
    label: "Matte Circle",
    glyph: "O",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#2d7a4f",
    subtitle: "Clean circular avatar badge with satin low-glare finish",
    patch: {
      mode: "shaped",
      shape: "circle",
      finish: "matte",
      borderWidthPx: 20,
      borderHex: "#fbf8f3",
      innerBorderHex: "#2d7a4f",
      rotationDeg: 0,
      shadowBlur: 20,
      peelAmount: 0,
    },
  },
  {
    id: "holo-hexagon",
    label: "Dev Hex",
    glyph: "<>",
    bgHex: "#1f2a3d",
    fgHex: "#dceeff",
    accentHex: "#2b7cd3",
    subtitle: "Laptop-ready hexagonal developer sticker in holographic foil",
    patch: {
      mode: "shaped",
      shape: "hexagon",
      finish: "holographic",
      borderWidthPx: 22,
      borderHex: "#ffffff",
      innerBorderHex: "#1f1a14",
      rotationDeg: 0,
      shadowBlur: 22,
      peelAmount: 14,
    },
  },
  {
    id: "vertical-card",
    label: "Tall Card",
    glyph: "3:4",
    bgHex: "#f4eadc",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Portrait collector card with thick matte vinyl frame",
    patch: {
      mode: "shaped",
      shape: "vertical",
      finish: "matte",
      borderWidthPx: 26,
      borderHex: "#fbf8f3",
      innerBorderHex: "#1f1a14",
      rotationDeg: -4,
      shadowBlur: 24,
      peelAmount: 18,
    },
  },
  {
    id: "kraft-stamp",
    label: "Air Mail",
    glyph: "AIR",
    bgHex: "#dfd0b4",
    fgHex: "#2a4c7d",
    accentHex: "#d65530",
    subtitle: "Classic air-mail perforated stamp with cobalt ink border",
    patch: {
      mode: "stamp",
      finish: "paper",
      borderWidthPx: 28,
      borderHex: "#e7d8be",
      innerBorderHex: "#2b7cd3",
      rotationDeg: -2,
      shadowBlur: 18,
      peelAmount: 8,
      stampToothSizePx: 12,
      stampTitle: "AIR MAIL",
      stampValue: "100",
      stampPostmark: true,
    },
  },
  {
    id: "glossy-pill",
    label: "Glossy Pill",
    glyph: "()",
    bgHex: "#2d7a4f",
    fgHex: "#fbf8f3",
    accentHex: "#c98a18",
    subtitle: "Wide capsule label sticker with glossy specular highlight",
    patch: {
      mode: "shaped",
      shape: "pill",
      finish: "glossy",
      borderWidthPx: 20,
      borderHex: "#2d7a4f",
      innerBorderHex: "#fbf8f3",
      rotationDeg: -2,
      shadowBlur: 22,
      peelAmount: 20,
    },
  },
  {
    id: "midnight-vinyl",
    label: "Dark Vinyl",
    glyph: "DK",
    bgHex: "#1b1815",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    subtitle: "Charcoal die-cut vinyl silhouette for bright backgrounds",
    patch: {
      mode: "die-cut",
      finish: "glossy",
      borderWidthPx: 28,
      borderHex: "#1f1a14",
      innerBorderHex: "#e86b42",
      rotationDeg: 3,
      shadowBlur: 30,
      peelAmount: 22,
    },
  },
  {
    id: "pocket-square",
    label: "Pocket Tile",
    glyph: "[]",
    bgHex: "#c98a18",
    fgHex: "#1f1a14",
    accentHex: "#fbf8f3",
    subtitle: "Rounded square ochre sticker tile with clean matte coat",
    patch: {
      mode: "shaped",
      shape: "square",
      finish: "matte",
      borderWidthPx: 24,
      borderHex: "#c98a18",
      innerBorderHex: "#1f1a14",
      rotationDeg: 2,
      shadowBlur: 20,
      peelAmount: 12,
    },
  },
];

export function getStickerPresetById(
  id: string
): StickerVisualPreset | undefined {
  return STICKER_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function applyStickerPreset(
  current: StickerConfig,
  preset: StickerVisualPreset
): StickerConfig {
  return sanitizeStickerConfig({
    ...current,
    ...preset.patch,
  });
}

export function toStickerVisualRailItems(): VisualPresetItem[] {
  return STICKER_VISUAL_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    glyph: preset.glyph,
    bgHex: preset.bgHex,
    fgHex: preset.fgHex,
    accentHex: preset.accentHex,
    subtitle: preset.subtitle,
    monoGlyph: true,
  }));
}

export function resolveInitialStickerPreset(
  queryPreset: string | null | undefined
): StickerVisualPreset {
  if (queryPreset) {
    const matched = getStickerPresetById(queryPreset.trim().toLowerCase());
    if (matched) {
      return matched;
    }
  }
  return STICKER_VISUAL_PRESETS[0]!;
}
