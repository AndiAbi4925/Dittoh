export type Op1ChannelId = "orange" | "blue" | "green" | "ochre";

export interface Op1ChannelSpec {
  id: Op1ChannelId;
  code: string;
  label: string;
  lightHex: string;
  darkHex: string;
  cssVar: string;
  role: string;
}

export const V4_PALETTE = {
  light: {
    paper: "#f7f2ea",
    panel: "#f2ece2",
    card: "#fbf8f3",
    subtle: "#ece4d7",
    ink: "#1f1a14",
    muted: "#665d52",
    quiet: "#857a6c",
    rule: "#d8cfbf",
    ruleStrong: "#b8ac98",
    highlight: "#d65530",
    highlightSoft: "#f6e5dc",
    success: "#2d7a4f",
    surfaceDont: "#f7eae3",
    surfaceDo: "#edf3ec",
  },
  dark: {
    paper: "#1b1815",
    panel: "#221e1a",
    card: "#27231e",
    subtle: "#312c26",
    ink: "#f5f1e8",
    muted: "#a89f92",
    quiet: "#8d8478",
    rule: "#3f3830",
    ruleStrong: "#594f44",
    highlight: "#e86b42",
    highlightSoft: "#35231c",
    success: "#52b77d",
    surfaceDont: "#2c201b",
    surfaceDo: "#1d2821",
  },
} as const;

export const OP1_CHANNELS: Record<Op1ChannelId, Op1ChannelSpec> = {
  orange: {
    id: "orange",
    code: "CH 01",
    label: "Photo & Cutout",
    lightHex: "#d65530",
    darkHex: "#e86b42",
    cssVar: "var(--op-orange)",
    role: "Primary action, active LED, photo and sticker controls",
  },
  blue: {
    id: "blue",
    code: "CH 02",
    label: "PDF & Docs",
    lightHex: "#2b7cd3",
    darkHex: "#4d98eb",
    cssVar: "var(--op-blue)",
    role: "PDF suite, File to Markdown, and layout alignment controls",
  },
  green: {
    id: "green",
    code: "CH 03",
    label: "Design & Social",
    lightHex: "#2d7a4f",
    darkHex: "#52b77d",
    cssVar: "var(--op-green)",
    role: "Offline local readiness, charts, colour, and positive proof states",
  },
  ochre: {
    id: "ochre",
    code: "CH 04",
    label: "Video & Audio",
    lightHex: "#c98a18",
    darkHex: "#e4a83a",
    cssVar: "var(--op-ochre)",
    role: "Whisper captions, timeline playhead, and audio loudness controls",
  },
} as const;

export const V4_RADII = {
  controlPx: 6,
  cardPx: 8,
  panelPx: 12,
  artboardPx: 16,
  pillPx: 999,
} as const;

export const V4_EXPORT_QUALITIES = ["HD", "2K", "4K"] as const;
export type ExportQualityTier = (typeof V4_EXPORT_QUALITIES)[number];

export function getChannelSpecForCategory(
  category: string
): Op1ChannelSpec {
  switch (category) {
    case "pdf":
      return OP1_CHANNELS.blue;
    case "video":
    case "audio":
      return OP1_CHANNELS.ochre;
    case "design":
      return OP1_CHANNELS.green;
    case "image":
    case "ascii":
    default:
      return OP1_CHANNELS.orange;
  }
}

export function clampEncoderValue(
  value: number,
  min: number,
  max: number,
  step = 1
): number {
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);
  const clamped = Math.min(safeMax, Math.max(safeMin, value));
  if (step <= 0) {
    return clamped;
  }
  const snapped = Math.round((clamped - safeMin) / step) * step + safeMin;
  return Number(Math.min(safeMax, Math.max(safeMin, snapped)).toFixed(4));
}

export function valueToDialAngle(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 0) {
    return -135;
  }
  const ratio = Math.min(1, Math.max(0, (value - min) / span));
  return -135 + ratio * 270;
}
