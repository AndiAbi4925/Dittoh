import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import type { CaptionStyleConfig } from "@/lib/video/subtitle-engine";

export interface CaptionVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  style: CaptionStyleConfig;
}

export const CAPTION_VISUAL_PRESETS: readonly CaptionVisualPreset[] = [
  {
    id: "bold-ochre",
    label: "Bold Ochre",
    glyph: "POP!",
    bgHex: "#18191b",
    fgHex: "#f59e0b",
    accentHex: "#d65530",
    subtitle: "High-impact uppercase kinetic pop with ochre accent",
    style: {
      preset: "kinetic-pop",
      position: "bottom",
      fontSizeScale: 1.15,
      accentHex: "#f59e0b",
      uppercase: true,
    },
  },
  {
    id: "op1-vermillion",
    label: "OP-1 Orange",
    glyph: "OP-1",
    bgHex: "#141210",
    fgHex: "#f7f2ea",
    accentHex: "#d65530",
    subtitle: "Signature vermillion pop pill for vertical reels",
    style: {
      preset: "kinetic-pop",
      position: "bottom",
      fontSizeScale: 1.05,
      accentHex: "#d65530",
      uppercase: false,
    },
  },
  {
    id: "alabaster-swiss",
    label: "Alabaster",
    glyph: "SWISS",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    subtitle: "Clean editorial Swiss subtitle bar",
    style: {
      preset: "minimal-swiss",
      position: "bottom",
      fontSizeScale: 1.0,
      accentHex: "#1f1a14",
      uppercase: false,
    },
  },
  {
    id: "cinema-outline",
    label: "Bold Outline",
    glyph: "FILM",
    bgHex: "#111113",
    fgHex: "#ffffff",
    accentHex: "#38bdf8",
    subtitle: "Heavy-stroke outline text readable over bright footage",
    style: {
      preset: "bold-outline",
      position: "bottom",
      fontSizeScale: 1.1,
      accentHex: "#ffffff",
      uppercase: true,
    },
  },
  {
    id: "terminal-mono",
    label: "CRT Mono",
    glyph: ">_SUB",
    bgHex: "#06110b",
    fgHex: "#4ade80",
    accentHex: "#22c55e",
    subtitle: "Monospace developer demo captions in phosphor green",
    style: {
      preset: "mono-terminal",
      position: "bottom",
      fontSizeScale: 0.95,
      accentHex: "#22c55e",
      uppercase: false,
    },
  },
  {
    id: "broadcast-cobalt",
    label: "Cobalt Bar",
    glyph: "NEWS",
    bgHex: "#16468a",
    fgHex: "#f0f9ff",
    accentHex: "#2b7cd3",
    subtitle: "Full-width lower-third broadcast bar in studio cobalt",
    style: {
      preset: "broadcast-bar",
      position: "bottom",
      fontSizeScale: 1.0,
      accentHex: "#2b7cd3",
      uppercase: false,
    },
  },
  {
    id: "center-hook",
    label: "Center Hook",
    glyph: "MID",
    bgHex: "#1f1a14",
    fgHex: "#fbf8f3",
    accentHex: "#e86b42",
    subtitle: "Centered uppercase hook captions for first 3 seconds",
    style: {
      preset: "kinetic-pop",
      position: "center",
      fontSizeScale: 1.25,
      accentHex: "#e86b42",
      uppercase: true,
    },
  },
  {
    id: "mint-sync",
    label: "Mint Sync",
    glyph: "SYNC",
    bgHex: "#0f2e22",
    fgHex: "#6ee7b7",
    accentHex: "#2d7a4f",
    subtitle: "Signal mint broadcast overlay for tutorials",
    style: {
      preset: "broadcast-bar",
      position: "bottom",
      fontSizeScale: 1.0,
      accentHex: "#2d7a4f",
      uppercase: false,
    },
  },
] as const;

export function getCaptionVisualPresetById(
  id: string
): CaptionVisualPreset | undefined {
  return CAPTION_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function toCaptionVisualRailItems(): VisualPresetItem[] {
  return CAPTION_VISUAL_PRESETS.map((preset) => ({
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
