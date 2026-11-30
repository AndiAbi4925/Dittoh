export type AsciiPresetId =
  | "standard"
  | "detailed"
  | "minimal"
  | "blocks"
  | "braille"
  | "quadrants"
  | "dots"
  | "bars"
  | "binary"
  | "katakana"
  | "edge"
  | "custom";

export type AsciiColorMode = "monochrome" | "original" | "custom";

export type AsciiDitherMode =
  | "none"
  | "floyd-steinberg"
  | "atkinson"
  | "bayer-4x4"
  | "bayer-8x8";

export type AsciiPaletteId =
  | "none"
  | "terminal-green"
  | "amber-crt"
  | "gameboy"
  | "blueprint"
  | "risograph"
  | "sepia"
  | "cyberpunk";

export interface AsciiEffectsConfig {
  backdropOpacity: number;
  backdropBlurPx: number;
  scanlines: number;
  glow: number;
  vignette: number;
  grain: number;
}

export interface AsciiConversionSettings {
  presetId: AsciiPresetId;
  customCharacters: string;
  columns: number;
  colorMode: AsciiColorMode;
  invert: boolean;
  customForegroundHex: string;
  customBackgroundHex: string;
  transparentBackground: boolean;
  fontSizePx: number;
  characterSpacingPx: number;
  aspectRatioCorrection: number;
  brightness: number;
  contrast: number;
  gamma: number;
  alphaThreshold: number;
  dithering?: boolean;
  ditherMode?: AsciiDitherMode;
  paletteId?: AsciiPaletteId;
  effects?: AsciiEffectsConfig;
}

export interface AsciiPresetDefinition {
  id: AsciiPresetId;
  label: string;
  ramp: string;
  description: string;
  badge?: string;
}

export interface AsciiPaletteDefinition {
  id: AsciiPaletteId;
  label: string;
  backgroundHex: string;
  swatches: readonly [string, string, string, string];
}

export interface AsciiRecipeDefinition {
  id: string;
  label: string;
  tagline: string;
  accentHex: string;
  patch: Partial<AsciiConversionSettings>;
}

export interface AsciiGridResult {
  columns: number;
  rows: number;
  lines: string[];
  cellRgba: Uint8ClampedArray;
  backgroundColorHex: string | null;
  defaultForegroundHex: string;
  renderMs: number;
  autoContrastBackgroundApplied?: boolean;
}

export type AsciiExportFormat =
  | "png"
  | "jpg"
  | "txt"
  | "md"
  | "svg"
  | "html"
  | "ansi"
  | "react";

export interface AsciiExportConfig {
  targetWidthPx: number;
  fontSizePx: number;
  characterSpacingPx: number;
}

export interface SavedAsciiPreset {
  id: string;
  name: string;
  createdAt: string;
  settings: AsciiConversionSettings;
}

export interface AsciiHistoryEntry {
  id: string;
  fileName: string;
  format: string;
  columns: number;
  rows: number;
  previewText: string;
  createdAt: string;
  settings: AsciiConversionSettings;
}

export type AspectCropPreset = "original" | "1:1" | "4:5" | "16:9" | "9:16";

export interface ImageFramingState {
  rotationDeg: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  aspectCrop: AspectCropPreset;
}
