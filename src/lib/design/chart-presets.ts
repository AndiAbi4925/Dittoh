import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import { DEFAULT_CHART_CONFIG } from "@/lib/design/chart-parser";
import {
  sanitizeChartConfig,
  type ChartConfig,
} from "@/lib/design/chart-types";

export interface ChartVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  patch: Partial<ChartConfig>;
}

export const CHART_VISUAL_PRESETS: readonly ChartVisualPreset[] = [
  {
    id: "paper-highlight",
    label: "Peak Bar",
    glyph: "||!",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Warm paper highlight bar chart spotlighting your peak value",
    patch: {
      kind: "highlight-bar",
      theme: "warm-paper",
      aspect: "16:9",
      barRadiusPx: 8,
      showGrid: true,
      showValues: true,
    },
  },
  {
    id: "studio-trend",
    label: "Dark Trend",
    glyph: "|||",
    bgHex: "#161412",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    subtitle: "Multi-color trend bars on dark studio charcoal canvas",
    patch: {
      kind: "trend-bars",
      theme: "dark-studio",
      aspect: "16:9",
      barRadiusPx: 10,
      showGrid: true,
    },
  },
  {
    id: "stacked-breakdown",
    label: "Stacked 2-Up",
    glyph: "===",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#2b7cd3",
    subtitle: "Two-series stacked comparison bars for deck slides",
    patch: {
      kind: "stacked-bar",
      theme: "warm-paper",
      aspect: "16:9",
      barRadiusPx: 6,
      showGrid: true,
    },
  },
  {
    id: "blueprint-area",
    label: "Smooth Area",
    glyph: "/\\_",
    bgHex: "#0f223b",
    fgHex: "#eef6ff",
    accentHex: "#62b0ff",
    subtitle: "Technical blueprint smooth area curve with soft gradient fill",
    patch: {
      kind: "smooth-area",
      theme: "blueprint-ink",
      aspect: "16:9",
      strokeWidthPx: 4,
      showGrid: true,
    },
  },
  {
    id: "sage-multiline",
    label: "Dual Lines",
    glyph: "X//",
    bgHex: "#edf2eb",
    fgHex: "#1b281e",
    accentHex: "#2d7a4f",
    subtitle: "Editorial sage dual-series comparison line plot",
    patch: {
      kind: "multi-line",
      theme: "sage-editorial",
      aspect: "16:9",
      strokeWidthPx: 4,
      showGrid: true,
    },
  },
  {
    id: "paper-donut",
    label: "Donut Mix",
    glyph: "O",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Proportional donut ring with centered total readout and legend",
    patch: {
      kind: "donut-ring",
      theme: "warm-paper",
      aspect: "16:9",
      showValues: true,
    },
  },
  {
    id: "dark-rings",
    label: "Goal Rings",
    glyph: "(o)",
    bgHex: "#161412",
    fgHex: "#f5f1e8",
    accentHex: "#52b77d",
    subtitle: "Concentric radial progress gauges on dark OLED canvas",
    patch: {
      kind: "progress-rings",
      theme: "dark-studio",
      aspect: "1:1",
    },
  },
  {
    id: "headline-kpi",
    label: "KPI Headline",
    glyph: "KPI",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Count-up headline KPI card with delta badge and spark strip",
    patch: {
      kind: "kpi-card",
      theme: "warm-paper",
      aspect: "16:9",
      barRadiusPx: 6,
    },
  },
  {
    id: "reel-vertical-bar",
    label: "Reel 9:16",
    glyph: "9:16",
    bgHex: "#161412",
    fgHex: "#f5f1e8",
    accentHex: "#e86b42",
    subtitle: "Vertical 9:16 highlight bar formatted for Shorts and Reels",
    patch: {
      kind: "highlight-bar",
      theme: "dark-studio",
      aspect: "9:16",
      barRadiusPx: 12,
    },
  },
  {
    id: "square-area",
    label: "Square Area",
    glyph: "1:1",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Square 1:1 smooth growth curve ready for LinkedIn carousels",
    patch: {
      kind: "smooth-area",
      theme: "warm-paper",
      aspect: "1:1",
      strokeWidthPx: 5,
    },
  },
  {
    id: "blueprint-kpi",
    label: "Blueprint KPI",
    glyph: "+24%",
    bgHex: "#0f223b",
    fgHex: "#eef6ff",
    accentHex: "#62b0ff",
    subtitle: "Blueprint executive metric card with animated bottom spark bars",
    patch: {
      kind: "kpi-card",
      theme: "blueprint-ink",
      aspect: "1:1",
    },
  },
  {
    id: "sage-donut",
    label: "Sage Donut",
    glyph: "%O",
    bgHex: "#edf2eb",
    fgHex: "#1b281e",
    accentHex: "#2d7a4f",
    subtitle: "Calm editorial sage share breakdown ring for reports",
    patch: {
      kind: "donut-ring",
      theme: "sage-editorial",
      aspect: "1:1",
    },
  },
];

export function getChartPresetById(id: string): ChartVisualPreset | undefined {
  return CHART_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function applyChartPreset(
  current: ChartConfig,
  preset: ChartVisualPreset
): ChartConfig {
  return sanitizeChartConfig(
    {
      ...current,
      ...preset.patch,
    },
    DEFAULT_CHART_CONFIG
  );
}

export function toChartVisualRailItems(): VisualPresetItem[] {
  return CHART_VISUAL_PRESETS.map((preset) => ({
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

export function resolveInitialChartPreset(
  queryPreset: string | null | undefined
): ChartVisualPreset {
  if (queryPreset) {
    const matched = getChartPresetById(queryPreset.trim().toLowerCase());
    if (matched) {
      return matched;
    }
  }
  return CHART_VISUAL_PRESETS[0]!;
}
