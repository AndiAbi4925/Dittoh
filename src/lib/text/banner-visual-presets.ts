import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import type { AsciiEffectsConfig, AsciiPaletteId } from "@/lib/ascii/types";
import type {
  BannerBorderStyle,
  BannerFontId,
  BannerRenderSettings,
} from "@/lib/text/banner-engine";

export interface BannerVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  patch: {
    fontId: BannerFontId;
    border: BannerBorderStyle;
    letterSpacing: number;
    paletteId: AsciiPaletteId;
    foregroundHex: string;
    backgroundHex: string;
  };
  effects: Pick<AsciiEffectsConfig, "scanlines" | "glow" | "vignette" | "grain">;
}

export const BANNER_VISUAL_PRESETS: readonly BannerVisualPreset[] = [
  {
    id: "op1-shadow",
    label: "OP-1 Shadow",
    glyph: "█░",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Warm paper canvas with 3D shaded block lettering",
    patch: {
      fontId: "shadow",
      border: "single",
      letterSpacing: 1,
      paletteId: "none",
      foregroundHex: "#1f1a14",
      backgroundHex: "#f7f2ea",
    },
    effects: { scanlines: 0, glow: 0, vignette: 0, grain: 0 },
  },
  {
    id: "terminal-crt",
    label: "Terminal CRT",
    glyph: "█▌",
    bgHex: "#08140b",
    fgHex: "#44e070",
    accentHex: "#209c44",
    subtitle: "Phosphor green terminal block header with subtle scanlines",
    patch: {
      fontId: "block",
      border: "double",
      letterSpacing: 1,
      paletteId: "terminal-green",
      foregroundHex: "#44e070",
      backgroundHex: "#08140b",
    },
    effects: { scanlines: 35, glow: 25, vignette: 15, grain: 0 },
  },
  {
    id: "amber-oled",
    label: "Amber OLED",
    glyph: "●·",
    bgHex: "#171108",
    fgHex: "#f5a524",
    accentHex: "#d65530",
    subtitle: "Hardware LED dot-matrix typography in warm amber",
    patch: {
      fontId: "dot-matrix",
      border: "single",
      letterSpacing: 1,
      paletteId: "amber-crt",
      foregroundHex: "#f5a524",
      backgroundHex: "#171108",
    },
    effects: { scanlines: 20, glow: 30, vignette: 10, grain: 0 },
  },
  {
    id: "blueprint-wireframe",
    label: "Blueprint",
    glyph: "#·",
    bgHex: "#102849",
    fgHex: "#dceeff",
    accentHex: "#62b0ff",
    subtitle: "Technical cyanotype hollow contour headline",
    patch: {
      fontId: "outline",
      border: "ascii",
      letterSpacing: 1,
      paletteId: "blueprint",
      foregroundHex: "#dceeff",
      backgroundHex: "#102849",
    },
    effects: { scanlines: 0, glow: 0, vignette: 10, grain: 5 },
  },
  {
    id: "braille-clean",
    label: "Braille Clean",
    glyph: "⣿⠇",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#2b7cd3",
    subtitle: "Compact high-resolution 2x4 Braille banner for README headers",
    patch: {
      fontId: "braille",
      border: "none",
      letterSpacing: 1,
      paletteId: "none",
      foregroundHex: "#1f1a14",
      backgroundHex: "#fbf8f3",
    },
    effects: { scanlines: 0, glow: 0, vignette: 0, grain: 0 },
  },
  {
    id: "risograph-block",
    label: "Riso Block",
    glyph: "██",
    bgHex: "#f4eadc",
    fgHex: "#d65530",
    accentHex: "#2b7cd3",
    subtitle: "Two-tone risograph print ink solid block title",
    patch: {
      fontId: "block",
      border: "none",
      letterSpacing: 1,
      paletteId: "risograph",
      foregroundHex: "#d65530",
      backgroundHex: "#f4eadc",
    },
    effects: { scanlines: 0, glow: 0, vignette: 0, grain: 15 },
  },
  {
    id: "gameboy-slant",
    label: "Pocket Slant",
    glyph: "//",
    bgHex: "#cadc9f",
    fgHex: "#0f380f",
    accentHex: "#306230",
    subtitle: "Forward-angled slash banner in handheld LCD olive",
    patch: {
      fontId: "slant",
      border: "single",
      letterSpacing: 1,
      paletteId: "gameboy",
      foregroundHex: "#0f380f",
      backgroundHex: "#cadc9f",
    },
    effects: { scanlines: 15, glow: 0, vignette: 0, grain: 0 },
  },
  {
    id: "binary-matrix",
    label: "Binary 01",
    glyph: "10",
    bgHex: "#141210",
    fgHex: "#d4cec2",
    accentHex: "#44e070",
    subtitle: "Machine bit-stream 01 banner framed in double box lines",
    patch: {
      fontId: "binary",
      border: "double",
      letterSpacing: 1,
      paletteId: "none",
      foregroundHex: "#e6dfd3",
      backgroundHex: "#141210",
    },
    effects: { scanlines: 20, glow: 10, vignette: 10, grain: 0 },
  },
  {
    id: "sepia-classic",
    label: "Sepia README",
    glyph: "##",
    bgHex: "#f0e5d1",
    fgHex: "#4a3320",
    accentHex: "#9b6b3e",
    subtitle: "Pure 7-bit ASCII hash lettering on archival cream stock",
    patch: {
      fontId: "retro-hash",
      border: "ascii",
      letterSpacing: 1,
      paletteId: "sepia",
      foregroundHex: "#4a3320",
      backgroundHex: "#f0e5d1",
    },
    effects: { scanlines: 0, glow: 0, vignette: 5, grain: 10 },
  },
  {
    id: "cyber-neon",
    label: "Synth Shadow",
    glyph: "█░",
    bgHex: "#120c24",
    fgHex: "#ff4db8",
    accentHex: "#3ce8ff",
    subtitle: "High-contrast 3D drop-shadow banner with neon glow",
    patch: {
      fontId: "shadow",
      border: "double",
      letterSpacing: 2,
      paletteId: "cyberpunk",
      foregroundHex: "#ff4db8",
      backgroundHex: "#120c24",
    },
    effects: { scanlines: 25, glow: 40, vignette: 20, grain: 0 },
  },
];

export function getBannerVisualPresetById(
  id: string
): BannerVisualPreset | undefined {
  return BANNER_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function applyBannerVisualPreset(
  current: BannerRenderSettings,
  preset: BannerVisualPreset
): BannerRenderSettings {
  return {
    ...current,
    fontId: preset.patch.fontId,
    border: preset.patch.border,
    letterSpacing: preset.patch.letterSpacing,
    paletteId: preset.patch.paletteId,
    foregroundHex: preset.patch.foregroundHex,
    backgroundHex: preset.patch.backgroundHex,
  };
}

export function toBannerVisualRailItems(): VisualPresetItem[] {
  return BANNER_VISUAL_PRESETS.map((preset) => ({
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
