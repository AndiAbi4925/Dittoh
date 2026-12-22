export type Op1ChannelId = "orange" | "blue" | "green" | "ochre";

export interface Op1ChannelSpec {
  id: Op1ChannelId;
  code: string;
  label: string;
  lightHex: string;
  darkHex: string;
  cssVar: string;
  inkCssVar: string;
  role: string;
}

export const V4_NEUTRAL_HUE_DEG = 48;

export const V4_PALETTE = {
  light: {
    paper: "#ecebe6",
    panel: "#f5f4f0",
    card: "#ffffff",
    subtle: "#e3e1da",
    ink: "#18191b",
    muted: "#575651",
    quiet: "#62615b",
    rule: "#d8d6ce",
    ruleStrong: "#bab7ad",
    highlight: "#ff5722",
    highlightInk: "#b8350b",
    highlightFill: "#c93a0c",
    highlightSoft: "#fdece6",
    success: "#008f66",
    surfaceDont: "#f8ebe6",
    surfaceDo: "#e7f3ee",
  },
  dark: {
    paper: "#121214",
    panel: "#18191d",
    card: "#1e1f23",
    subtle: "#26282e",
    ink: "#f5f4f0",
    muted: "#a3a29c",
    quiet: "#92918b",
    rule: "#2e3038",
    ruleStrong: "#434651",
    highlight: "#ff5722",
    highlightInk: "#ff784c",
    highlightFill: "#c93a0c",
    highlightSoft: "#2b1914",
    success: "#00a878",
    surfaceDont: "#271916",
    surfaceDo: "#14241e",
  },
} as const;

export const V4_SHADOWS = {
  light: {
    sm: "0 1px 2px rgba(24, 25, 27, 0.06), 0 3px 10px -4px rgba(24, 25, 27, 0.08)",
    md: "0 4px 14px -4px rgba(24, 25, 27, 0.1), 0 10px 24px -10px rgba(24, 25, 27, 0.14)",
    lg: "0 10px 26px -8px rgba(24, 25, 27, 0.14), 0 22px 44px -14px rgba(24, 25, 27, 0.18)",
    accent: "0 4px 14px -2px rgba(255, 87, 34, 0.34), 0 2px 4px rgba(178, 52, 14, 0.22)",
    blue: "0 4px 14px -2px rgba(37, 99, 235, 0.3), 0 2px 4px rgba(24, 64, 166, 0.22)",
    green: "0 4px 14px -2px rgba(0, 143, 102, 0.3), 0 2px 4px rgba(0, 96, 68, 0.22)",
    ochre: "0 4px 14px -2px rgba(217, 119, 6, 0.32), 0 2px 4px rgba(146, 78, 4, 0.22)",
  },
  dark: {
    sm: "0 1px 2px rgba(8, 8, 10, 0.32), 0 4px 12px -4px rgba(8, 8, 10, 0.42)",
    md: "0 6px 18px -4px rgba(8, 8, 10, 0.42), 0 16px 34px -10px rgba(8, 8, 10, 0.54)",
    lg: "0 12px 28px -8px rgba(8, 8, 10, 0.48), 0 26px 54px -14px rgba(8, 8, 10, 0.64)",
    accent: "0 4px 16px -2px rgba(255, 87, 34, 0.38), 0 2px 4px rgba(168, 46, 12, 0.3)",
    blue: "0 4px 16px -2px rgba(59, 130, 246, 0.36), 0 2px 4px rgba(29, 78, 216, 0.28)",
    green: "0 4px 16px -2px rgba(0, 168, 120, 0.34), 0 2px 4px rgba(0, 108, 76, 0.28)",
    ochre: "0 4px 16px -2px rgba(229, 137, 10, 0.36), 0 2px 4px rgba(154, 82, 4, 0.28)",
  },
} as const;

export const V4_EASED_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0.19, 0.738],
  [0.34, 0.541],
  [0.47, 0.382],
  [0.565, 0.278],
  [0.65, 0.194],
  [0.73, 0.126],
  [0.802, 0.075],
  [0.861, 0.042],
  [0.91, 0.021],
  [0.952, 0.008],
  [0.982, 0.002],
  [1, 0],
];

export const OP1_CHANNELS: Record<Op1ChannelId, Op1ChannelSpec> = {
  orange: {
    id: "orange",
    code: "CH 01",
    label: "Photo & Cutout",
    lightHex: "#ff5722",
    darkHex: "#ff5722",
    cssVar: "var(--op-orange)",
    inkCssVar: "var(--op-orange-ink)",
    role: "Primary action, active channel, photo, PDF, and sticker controls",
  },
  blue: {
    id: "blue",
    code: "CH 02",
    label: "PDF & Docs",
    lightHex: "#2563eb",
    darkHex: "#3b82f6",
    cssVar: "var(--op-blue)",
    inkCssVar: "var(--op-blue-ink)",
    role: "PDF OCR, social mockups, and vector alignment controls",
  },
  green: {
    id: "green",
    code: "CH 03",
    label: "Design & Markdown",
    lightHex: "#008f66",
    darkHex: "#00a878",
    cssVar: "var(--op-green)",
    inkCssVar: "var(--op-green-ink)",
    role: "File to Markdown, isometric diagrams, colour, and local status states",
  },
  ochre: {
    id: "ochre",
    code: "CH 04",
    label: "Video & Audio",
    lightHex: "#d97706",
    darkHex: "#e5890a",
    cssVar: "var(--op-ochre)",
    inkCssVar: "var(--op-ochre-ink)",
    role: "Whisper captions, chat stories, timeline playhead, and audio controls",
  },
} as const;

export const V4_RADII = {
  stickerPx: 0,
  controlPx: 2,
  cardPx: 4,
  panelPx: 4,
  artboardPx: 4,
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
