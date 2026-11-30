import type {
  AsciiConversionSettings,
  AsciiDitherMode,
  AsciiEffectsConfig,
  AsciiPaletteDefinition,
  AsciiPaletteId,
  AsciiPresetDefinition,
  AsciiPresetId,
  AsciiRecipeDefinition,
} from "@/lib/ascii/types";

export const DEFAULT_ASCII_EFFECTS: AsciiEffectsConfig = {
  backdropOpacity: 0,
  backdropBlurPx: 10,
  scanlines: 0,
  glow: 0,
  vignette: 0,
  grain: 0,
};

export const ASCII_PRESETS: readonly AsciiPresetDefinition[] = [
  {
    id: "standard",
    label: "STANDARD",
    ramp: " .:-=+*#%@",
    description: "Balanced 10-step classical density ramp.",
  },
  {
    id: "detailed",
    label: "DETAILED",
    ramp: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    description: "High-precision 70-glyph tonal range for portraits and textures.",
  },
  {
    id: "minimal",
    label: "MINIMAL",
    ramp: " .oO#",
    description: "Crisp 5-step geometric dot-matrix ramp.",
  },
  {
    id: "braille",
    label: "BRAILLE HD",
    ramp: " ⠁⠃⠇⠏⠟⠿⡿⣿",
    description: "2x4 sub-pixel Unicode Braille for maximum text sharpness.",
    badge: "2x4",
  },
  {
    id: "quadrants",
    label: "QUADRANTS",
    ramp: " ▖▄▌▛█",
    description: "2x2 crisp pixel-block sub-cells for retro graphics.",
    badge: "2x2",
  },
  {
    id: "edge",
    label: "EDGE LINE",
    ramp: " .-:/|\\+#",
    description: "Directional Sobel strokes (/, \\, |, -) for logos and architecture.",
    badge: "SOBEL",
  },
  {
    id: "blocks",
    label: "BLOCKS",
    ramp: " \u2591\u2592\u2593\u2588",
    description: "Solid Unicode shade blocks for bold poster graphics.",
  },
  {
    id: "dots",
    label: "DOT MATRIX",
    ramp: " ·•●◉",
    description: "Hardware halftone dots inspired by LED panels.",
  },
  {
    id: "bars",
    label: "BARS",
    ramp: " ▁▂▃▄▅▆▇█",
    description: "Vertical equalizer bars for audio-visual textures.",
  },
  {
    id: "katakana",
    label: "KATAKANA",
    ramp: " ･ｰﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ",
    description: "Half-width Japanese Matrix-inspired glyph density.",
  },
  {
    id: "binary",
    label: "BINARY",
    ramp: " 01",
    description: "Stark machine bit-stream 0/1 silhouette.",
  },
  {
    id: "custom",
    label: "CUSTOM",
    ramp: " .+*#",
    description: "Define a bespoke ordered glyph sequence.",
  },
] as const;

export const ASCII_DITHER_MODES: ReadonlyArray<{
  id: AsciiDitherMode;
  label: string;
  hint: string;
}> = [
  { id: "none", label: "Off", hint: "Clean tonal bands" },
  { id: "floyd-steinberg", label: "Floyd", hint: "Smooth error diffusion" },
  { id: "atkinson", label: "Atkinson", hint: "Crisp classic Mac contrast" },
  { id: "bayer-4x4", label: "Bayer 4x4", hint: "Ordered geometric grid" },
  { id: "bayer-8x8", label: "Bayer 8x8", hint: "Fine print halftone" },
] as const;

export const ASCII_PALETTES: readonly AsciiPaletteDefinition[] = [
  {
    id: "none",
    label: "None",
    backgroundHex: "#ffffff",
    swatches: ["#000000", "#525252", "#a3a3a3", "#ffffff"],
  },
  {
    id: "terminal-green",
    label: "Terminal",
    backgroundHex: "#050d07",
    swatches: ["#0d3b1e", "#16803c", "#22c55e", "#bbf7d0"],
  },
  {
    id: "amber-crt",
    label: "Amber CRT",
    backgroundHex: "#0e0802",
    swatches: ["#5c2d06", "#b45309", "#f59e0b", "#fef3c7"],
  },
  {
    id: "gameboy",
    label: "Game Boy",
    backgroundHex: "#0f380f",
    swatches: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
  },
  {
    id: "blueprint",
    label: "Blueprint",
    backgroundHex: "#0b2545",
    swatches: ["#134074", "#3b82f6", "#93c5fd", "#f0f9ff"],
  },
  {
    id: "risograph",
    label: "Risograph",
    backgroundHex: "#faf6ef",
    swatches: ["#1d1b1a", "#d71921", "#f97316", "#f5d0c5"],
  },
  {
    id: "sepia",
    label: "Sepia Print",
    backgroundHex: "#f5efe2",
    swatches: ["#2b1d12", "#6b4423", "#a47551", "#d6c2a5"],
  },
  {
    id: "cyberpunk",
    label: "Cyber Neon",
    backgroundHex: "#090414",
    swatches: ["#4c1d95", "#ec4899", "#22d3ee", "#f0abfc"],
  },
] as const;

export const ASCII_RECIPES: readonly AsciiRecipeDefinition[] = [
  {
    id: "swiss-print",
    label: "Swiss Print",
    tagline: "Crisp monochrome + Bayer 4x4",
    accentHex: "#000000",
    patch: {
      presetId: "standard",
      colorMode: "monochrome",
      paletteId: "none",
      ditherMode: "bayer-4x4",
      dithering: true,
      contrast: 12,
      effects: { ...DEFAULT_ASCII_EFFECTS },
    },
  },
  {
    id: "braille-hd",
    label: "Braille HD",
    tagline: "2x4 sub-pixel dots + Atkinson",
    accentHex: "#d71921",
    patch: {
      presetId: "braille",
      colorMode: "monochrome",
      paletteId: "none",
      columns: 92,
      ditherMode: "atkinson",
      dithering: true,
      contrast: 10,
      effects: { ...DEFAULT_ASCII_EFFECTS },
    },
  },
  {
    id: "amber-crt",
    label: "Amber CRT",
    tagline: "Warm phosphor + scanlines",
    accentHex: "#f59e0b",
    patch: {
      presetId: "detailed",
      colorMode: "custom",
      paletteId: "amber-crt",
      ditherMode: "floyd-steinberg",
      dithering: true,
      contrast: 15,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        scanlines: 36,
        glow: 42,
        vignette: 30,
      },
    },
  },
  {
    id: "matrix-rain",
    label: "Matrix",
    tagline: "Katakana glyphs + green glow",
    accentHex: "#22c55e",
    patch: {
      presetId: "katakana",
      colorMode: "custom",
      paletteId: "terminal-green",
      ditherMode: "none",
      dithering: false,
      contrast: 18,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        scanlines: 24,
        glow: 48,
        vignette: 26,
      },
    },
  },
  {
    id: "gameboy-pocket",
    label: "Game Boy",
    tagline: "2x2 quadrants + 4-shade LCD",
    accentHex: "#8bac0f",
    patch: {
      presetId: "quadrants",
      colorMode: "custom",
      paletteId: "gameboy",
      columns: 84,
      ditherMode: "bayer-4x4",
      dithering: true,
      contrast: 14,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        scanlines: 18,
      },
    },
  },
  {
    id: "edge-blueprint",
    label: "Blueprint",
    tagline: "Sobel vector lines on cobalt",
    accentHex: "#3b82f6",
    patch: {
      presetId: "edge",
      colorMode: "custom",
      paletteId: "blueprint",
      columns: 110,
      ditherMode: "none",
      dithering: false,
      contrast: 24,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        vignette: 20,
      },
    },
  },
  {
    id: "photo-glass",
    label: "Photo Glass",
    tagline: "Photo colors + soft backdrop",
    accentHex: "#525252",
    patch: {
      presetId: "detailed",
      colorMode: "original",
      paletteId: "none",
      customBackgroundHex: "#0a0a0a",
      ditherMode: "floyd-steinberg",
      dithering: true,
      contrast: 8,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        backdropOpacity: 42,
        backdropBlurPx: 12,
        vignette: 22,
      },
    },
  },
  {
    id: "risograph-dot",
    label: "Risograph",
    tagline: "Dot matrix + editorial red ink",
    accentHex: "#d71921",
    patch: {
      presetId: "dots",
      colorMode: "custom",
      paletteId: "risograph",
      columns: 90,
      ditherMode: "bayer-8x8",
      dithering: true,
      contrast: 16,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        grain: 18,
      },
    },
  },
  {
    id: "atkinson-mac",
    label: "1984 Mac",
    tagline: "Minimal 1-bit Atkinson ink",
    accentHex: "#171717",
    patch: {
      presetId: "minimal",
      colorMode: "monochrome",
      paletteId: "none",
      columns: 96,
      ditherMode: "atkinson",
      dithering: true,
      contrast: 18,
      effects: { ...DEFAULT_ASCII_EFFECTS },
    },
  },
  {
    id: "cyber-neon",
    label: "Cyber Neon",
    tagline: "Blocks + magenta/cyan bloom",
    accentHex: "#ec4899",
    patch: {
      presetId: "blocks",
      colorMode: "custom",
      paletteId: "cyberpunk",
      ditherMode: "floyd-steinberg",
      dithering: true,
      contrast: 15,
      effects: {
        ...DEFAULT_ASCII_EFFECTS,
        glow: 52,
        scanlines: 28,
        vignette: 32,
      },
    },
  },
] as const;

export const DEFAULT_ASCII_SETTINGS: AsciiConversionSettings = {
  presetId: "standard",
  customCharacters: " .:+*#%@",
  columns: 100,
  colorMode: "monochrome",
  invert: false,
  customForegroundHex: "#000000",
  customBackgroundHex: "#ffffff",
  transparentBackground: false,
  fontSizePx: 12,
  characterSpacingPx: 0,
  aspectRatioCorrection: 0.52,
  brightness: 0,
  contrast: 0,
  gamma: 1.0,
  alphaThreshold: 16,
  dithering: false,
  ditherMode: "none",
  paletteId: "none",
  effects: { ...DEFAULT_ASCII_EFFECTS },
};

export function resolveEffectiveDitherMode(
  settings: Pick<AsciiConversionSettings, "dithering" | "ditherMode">
): AsciiDitherMode {
  if (settings.ditherMode && settings.ditherMode !== "none") {
    return settings.ditherMode;
  }
  return settings.dithering ? "floyd-steinberg" : "none";
}

export function resolveEffectsConfig(
  effects?: Partial<AsciiEffectsConfig>
): AsciiEffectsConfig {
  return {
    backdropOpacity: Math.max(0, Math.min(100, Math.round(effects?.backdropOpacity ?? 0))),
    backdropBlurPx: Math.max(0, Math.min(32, Math.round(effects?.backdropBlurPx ?? 10))),
    scanlines: Math.max(0, Math.min(100, Math.round(effects?.scanlines ?? 0))),
    glow: Math.max(0, Math.min(100, Math.round(effects?.glow ?? 0))),
    vignette: Math.max(0, Math.min(100, Math.round(effects?.vignette ?? 0))),
    grain: Math.max(0, Math.min(100, Math.round(effects?.grain ?? 0))),
  };
}

export function resolvePaletteDefinition(
  paletteId?: AsciiPaletteId
): AsciiPaletteDefinition | null {
  if (!paletteId || paletteId === "none") {
    return null;
  }
  return ASCII_PALETTES.find((p) => p.id === paletteId) ?? null;
}

export function applyRecipeToSettings(
  current: AsciiConversionSettings,
  recipe: AsciiRecipeDefinition
): AsciiConversionSettings {
  const nextDither =
    recipe.patch.ditherMode ??
    (recipe.patch.dithering ? "floyd-steinberg" : "none");
  return {
    ...DEFAULT_ASCII_SETTINGS,
    columns: recipe.patch.columns ?? current.columns,
    fontSizePx: current.fontSizePx,
    characterSpacingPx: current.characterSpacingPx,
    aspectRatioCorrection: current.aspectRatioCorrection,
    transparentBackground: current.transparentBackground,
    ...recipe.patch,
    ditherMode: nextDither,
    dithering: nextDither !== "none",
    effects: resolveEffectsConfig(recipe.patch.effects),
  };
}

export function createShuffledSettings(
  current: AsciiConversionSettings
): AsciiConversionSettings {
  const candidates = ASCII_RECIPES.filter(
    (r) =>
      r.patch.presetId !== current.presetId ||
      (r.patch.paletteId ?? "none") !== (current.paletteId ?? "none")
  );
  const pool = candidates.length > 0 ? candidates : ASCII_RECIPES;
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? ASCII_RECIPES[0];
  if (!pick) {
    return current;
  }
  return applyRecipeToSettings(current, pick);
}

/**
 * Strips non-printable control characters so user-entered ramps cannot break
 * layout or smuggle control bytes into plain/vector/HTML exports.
 */
export function sanitizeCharacterRamp(rawInput: string): string[] {
  const cleaned = rawInput.replace(/[\u0000-\u001f\u007f]/g, "");
  const glyphs = Array.from(cleaned);
  if (glyphs.length >= 2) {
    return glyphs.slice(0, 128);
  }
  return Array.from(" .+*#");
}

export function resolvePresetRamp(
  presetId: AsciiPresetId,
  customCharacters: string
): string[] {
  if (presetId === "custom") {
    return sanitizeCharacterRamp(customCharacters);
  }
  const found = ASCII_PRESETS.find((preset) => preset.id === presetId);
  return Array.from(found?.ramp ?? ASCII_PRESETS[0]?.ramp ?? " .:-=+*#%@");
}
