import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";

export type AudiogramStyleId = "bars" | "mirror" | "ring" | "pulse";
export type AudiogramAspectId = "9:16" | "1:1" | "16:9";
export type AudiogramThemeId =
  | "warm-paper"
  | "dark-studio"
  | "cobalt-deck"
  | "sage-press";

export interface AudiogramConfig {
  style: AudiogramStyleId;
  aspect: AudiogramAspectId;
  theme: AudiogramThemeId;
  showTitle: string;
  episodeTitle: string;
  speakerLabel: string;
  captionText: string;
  barCount: number;
  gainPct: number;
  barRadiusPx: number;
  durationSec: number;
  showProgressBar: boolean;
}

export interface AudiogramThemeSpec {
  bg: string;
  card: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  track: string;
}

export const AUDIOGRAM_THEMES: Record<AudiogramThemeId, AudiogramThemeSpec> = {
  "warm-paper": {
    bg: "#f7f2ea",
    card: "#fbf8f3",
    border: "#d8cfbf",
    ink: "#1f1a14",
    muted: "#655c4f",
    accent: "#d65530",
    track: "#e5dccd",
  },
  "dark-studio": {
    bg: "#191613",
    card: "#24201b",
    border: "#3b342c",
    ink: "#f5f1e8",
    muted: "#a89f92",
    accent: "#e86b42",
    track: "#332d26",
  },
  "cobalt-deck": {
    bg: "#101b2d",
    card: "#16243b",
    border: "#2a3f62",
    ink: "#edf3fc",
    muted: "#9eb3d1",
    accent: "#4d98eb",
    track: "#223554",
  },
  "sage-press": {
    bg: "#edf1ea",
    card: "#f6f8f4",
    border: "#cad4c5",
    ink: "#1d261d",
    muted: "#576558",
    accent: "#2d7a4f",
    track: "#d7e0d3",
  },
};

export interface AudiogramPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  config: Partial<AudiogramConfig>;
}

export const DEFAULT_AUDIOGRAM_CONFIG: AudiogramConfig = {
  style: "mirror",
  aspect: "1:1",
  theme: "warm-paper",
  showTitle: "LOCAL STUDIO NOTES · EP 14",
  episodeTitle: "Building zero-upload creative tools on the open web",
  speakerLabel: "Nadia Hartono",
  captionText:
    "When your audio runs locally in WebAudio, you export clean 60fps clips in seconds.",
  barCount: 48,
  gainPct: 115,
  barRadiusPx: 6,
  durationSec: 6,
  showProgressBar: true,
};

export const AUDIOGRAM_PRESETS: readonly AudiogramPreset[] = [
  {
    id: "warm-square",
    label: "Warm Mirror",
    glyph: "||",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    config: { style: "mirror", aspect: "1:1", theme: "warm-paper", barCount: 48 },
  },
  {
    id: "noir-reel",
    label: "Noir 9:16",
    glyph: "9:16",
    bgHex: "#191613",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    config: { style: "bars", aspect: "9:16", theme: "dark-studio", barCount: 40 },
  },
  {
    id: "cobalt-wide",
    label: "Cobalt 16:9",
    glyph: "16:9",
    bgHex: "#101b2d",
    fgHex: "#edf3fc",
    accentHex: "#4d98eb",
    config: { style: "pulse", aspect: "16:9", theme: "cobalt-deck", barCount: 64 },
  },
  {
    id: "sage-ring",
    label: "Sage Ring",
    glyph: "(O)",
    bgHex: "#edf1ea",
    fgHex: "#1d261d",
    accentHex: "#2d7a4f",
    config: { style: "ring", aspect: "1:1", theme: "sage-press", barCount: 56 },
  },
  {
    id: "dark-ring",
    label: "Orbital Reel",
    glyph: "O9",
    bgHex: "#191613",
    fgHex: "#f5f1e8",
    accentHex: "#e4a83a",
    config: { style: "ring", aspect: "9:16", theme: "dark-studio", barCount: 52 },
  },
  {
    id: "editorial-pulse",
    label: "Paper Pulse",
    glyph: "~W",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    config: { style: "pulse", aspect: "16:9", theme: "warm-paper", barCount: 60 },
  },
];

export function sanitizeAudiogramConfig(
  input: Partial<AudiogramConfig>,
  fallback: AudiogramConfig = DEFAULT_AUDIOGRAM_CONFIG
): AudiogramConfig {
  const clamp = (n: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, Math.round(n)));
  return {
    style:
      input.style && ["bars", "mirror", "ring", "pulse"].includes(input.style)
        ? input.style
        : fallback.style,
    aspect:
      input.aspect && ["9:16", "1:1", "16:9"].includes(input.aspect)
        ? input.aspect
        : fallback.aspect,
    theme:
      input.theme && input.theme in AUDIOGRAM_THEMES
        ? input.theme
        : fallback.theme,
    showTitle: (input.showTitle ?? fallback.showTitle).slice(0, 64),
    episodeTitle: (input.episodeTitle ?? fallback.episodeTitle).slice(0, 110),
    speakerLabel: (input.speakerLabel ?? fallback.speakerLabel).slice(0, 48),
    captionText: (input.captionText ?? fallback.captionText).slice(0, 180),
    barCount: clamp(input.barCount ?? fallback.barCount, 20, 84),
    gainPct: clamp(input.gainPct ?? fallback.gainPct, 50, 200),
    barRadiusPx: clamp(input.barRadiusPx ?? fallback.barRadiusPx, 0, 16),
    durationSec: clamp(input.durationSec ?? fallback.durationSec, 3, 20),
    showProgressBar: Boolean(input.showProgressBar ?? fallback.showProgressBar),
  };
}

export function getAudiogramPresetById(id: string): AudiogramPreset | undefined {
  return AUDIOGRAM_PRESETS.find((p) => p.id === id);
}

export function resolveInitialAudiogramPreset(
  raw: string | null
): AudiogramPreset {
  if (raw) {
    const found = getAudiogramPresetById(raw.trim().toLowerCase());
    if (found) return found;
  }
  return AUDIOGRAM_PRESETS[0]!;
}

export function toAudiogramVisualRailItems(): VisualPresetItem[] {
  return AUDIOGRAM_PRESETS.map((p) => ({
    id: p.id,
    label: p.label,
    bgHex: p.bgHex,
    fgHex: p.fgHex,
    accentHex: p.accentHex,
    glyph: p.glyph,
  }));
}
