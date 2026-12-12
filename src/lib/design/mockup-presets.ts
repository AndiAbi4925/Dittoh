import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";

export type MockupFrameMode =
  | "browser"
  | "macbook"
  | "phone"
  | "matte"
  | "digicam"
  | "polaroid"
  | "crt"
  | "gameboy"
  | "mspaint"
  | "folder";

export type MockupBackdropMode =
  | "paper"
  | "obsidian"
  | "grid"
  | "vermillion"
  | "blueprint"
  | "sage";

export type MockupAspectMode = "auto" | "16:9" | "4:3" | "1:1" | "4:5";

export interface MockupRenderConfig {
  frame: MockupFrameMode;
  backdrop: MockupBackdropMode;
  aspect: MockupAspectMode;
  paddingPx: number;
  shadowDepth: number;
  captionText: string;
  folderLabel: string;
}

export interface MockupVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  config: Partial<MockupRenderConfig>;
}

export const MOCKUP_FRAME_OPTIONS: ReadonlyArray<{
  id: MockupFrameMode;
  label: string;
  group: "device" | "camlab" | "folderlab";
}> = [
  { id: "browser", label: "Browser", group: "device" },
  { id: "macbook", label: "Laptop", group: "device" },
  { id: "phone", label: "Phone", group: "device" },
  { id: "matte", label: "Gallery Matte", group: "device" },
  { id: "digicam", label: "Digicam", group: "camlab" },
  { id: "polaroid", label: "Polaroid", group: "camlab" },
  { id: "crt", label: "CRT Monitor", group: "camlab" },
  { id: "gameboy", label: "Game Boy", group: "camlab" },
  { id: "mspaint", label: "Retro Paint", group: "camlab" },
  { id: "folder", label: "Folder Peek", group: "folderlab" },
] as const;

export const MOCKUP_VISUAL_PRESETS: readonly MockupVisualPreset[] = [
  {
    id: "op1-browser",
    label: "OP-1 Browser",
    glyph: "WEB",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Clean browser window on warm paper dot grid",
    config: {
      frame: "browser",
      backdrop: "grid",
      aspect: "16:9",
      paddingPx: 72,
      shadowDepth: 28,
      captionText: "dittoh.vercel.app",
    },
  },
  {
    id: "camlab-digicam",
    label: "Digicam 2004",
    glyph: "REC",
    bgHex: "#141210",
    fgHex: "#f59e0b",
    accentHex: "#d65530",
    subtitle: "Retro digicam viewfinder HUD with orange date stamp",
    config: {
      frame: "digicam",
      backdrop: "obsidian",
      aspect: "4:3",
      paddingPx: 56,
      shadowDepth: 24,
      captionText: "'26 12 13",
    },
  },
  {
    id: "camlab-polaroid",
    label: "Polaroid",
    glyph: "INST",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#c98a18",
    subtitle: "Instant film white frame with chin caption",
    config: {
      frame: "polaroid",
      backdrop: "paper",
      aspect: "4:5",
      paddingPx: 68,
      shadowDepth: 32,
      captionText: "Studio Proof 04",
    },
  },
  {
    id: "folderlab-macos",
    label: "Folder Peek",
    glyph: "DIR",
    bgHex: "#e9eff7",
    fgHex: "#1d4ed8",
    accentHex: "#2b7cd3",
    subtitle: "FolderLab peeking photo tucked inside a sleek blue desktop folder",
    config: {
      frame: "folder",
      backdrop: "paper",
      aspect: "1:1",
      paddingPx: 74,
      shadowDepth: 30,
      folderLabel: "Exports 4K",
    },
  },
  {
    id: "camlab-crt",
    label: "Phosphor CRT",
    glyph: "CRT",
    bgHex: "#0b1410",
    fgHex: "#4ade80",
    accentHex: "#22c55e",
    subtitle: "Curved CRT scanline monitor bezel with green power LED",
    config: {
      frame: "crt",
      backdrop: "obsidian",
      aspect: "4:3",
      paddingPx: 64,
      shadowDepth: 36,
      captionText: "CH 03 VIDEO",
    },
  },
  {
    id: "camlab-gameboy",
    label: "Pocket LCD",
    glyph: "GB",
    bgHex: "#2e4d23",
    fgHex: "#9bbc0f",
    accentHex: "#8bac0f",
    subtitle: "Handheld 4-shade olive green LCD cartridge frame",
    config: {
      frame: "gameboy",
      backdrop: "sage",
      aspect: "1:1",
      paddingPx: 64,
      shadowDepth: 26,
      captionText: "DOT MATRIX",
    },
  },
  {
    id: "camlab-mspaint",
    label: "Retro Paint",
    glyph: "WIN",
    bgHex: "#dcdce0",
    fgHex: "#0055ff",
    accentHex: "#141416",
    subtitle: "Classic desktop paint window chrome with tool rail",
    config: {
      frame: "mspaint",
      backdrop: "grid",
      aspect: "4:3",
      paddingPx: 62,
      shadowDepth: 22,
      captionText: "untitled.bmp",
    },
  },
  {
    id: "dark-macbook",
    label: "Dark Laptop",
    glyph: "PRO",
    bgHex: "#141210",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    subtitle: "Aluminum laptop frame on deep vermillion stage",
    config: {
      frame: "macbook",
      backdrop: "vermillion",
      aspect: "16:9",
      paddingPx: 76,
      shadowDepth: 38,
    },
  },
  {
    id: "phone-reel",
    label: "Phone Frame",
    glyph: "9:16",
    bgHex: "#18191b",
    fgHex: "#fafafa",
    accentHex: "#2b7cd3",
    subtitle: "Minimal matte phone bezel on warm paper",
    config: {
      frame: "phone",
      backdrop: "paper",
      aspect: "4:5",
      paddingPx: 70,
      shadowDepth: 34,
    },
  },
  {
    id: "gallery-matte",
    label: "Gallery Print",
    glyph: "ART",
    bgHex: "#ece4d7",
    fgHex: "#1f1a14",
    subtitle: "Museum white matte border on archival stock",
    config: {
      frame: "matte",
      backdrop: "paper",
      aspect: "4:3",
      paddingPx: 84,
      shadowDepth: 24,
    },
  },
  {
    id: "blueprint-browser",
    label: "CAD Browser",
    glyph: "CAD",
    bgHex: "#0b223e",
    fgHex: "#38bdf8",
    accentHex: "#93c5fd",
    subtitle: "Browser mockup on cyan architectural blueprint grid",
    config: {
      frame: "browser",
      backdrop: "blueprint",
      aspect: "16:9",
      paddingPx: 70,
      shadowDepth: 30,
      captionText: "localhost:3000",
    },
  },
  {
    id: "folder-dark",
    label: "Studio Folder",
    glyph: "ARC",
    bgHex: "#1c1917",
    fgHex: "#f5f1e8",
    accentHex: "#d65530",
    subtitle: "Peeking photo folder over matte obsidian stage",
    config: {
      frame: "folder",
      backdrop: "obsidian",
      aspect: "1:1",
      paddingPx: 74,
      shadowDepth: 34,
      folderLabel: "Archive 2026",
    },
  },
] as const;

export function getMockupPresetById(id: string): MockupVisualPreset | undefined {
  return MOCKUP_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function toMockupVisualRailItems(): VisualPresetItem[] {
  return MOCKUP_VISUAL_PRESETS.map((preset) => ({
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

export function computeMockupOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  aspect: MockupAspectMode,
  paddingPx: number,
  chromeTop: number
): { width: number; height: number } {
  const outW = Math.min(1600, Math.max(960, sourceWidth + paddingPx * 2));
  let outH = sourceHeight + chromeTop + paddingPx * 2;
  if (aspect === "16:9") outH = Math.round((outW * 9) / 16);
  else if (aspect === "4:3") outH = Math.round((outW * 3) / 4);
  else if (aspect === "1:1") outH = outW;
  else if (aspect === "4:5") outH = Math.round((outW * 5) / 4);
  return { width: outW, height: Math.max(360, outH) };
}
