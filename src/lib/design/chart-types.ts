export type ChartKindId =
  | "trend-bars"
  | "highlight-bar"
  | "stacked-bar"
  | "smooth-area"
  | "multi-line"
  | "donut-ring"
  | "progress-rings"
  | "kpi-card";

export type ChartThemeId =
  | "warm-paper"
  | "dark-studio"
  | "blueprint-ink"
  | "sage-editorial";

export type ChartAspectId = "16:9" | "1:1" | "9:16";

export interface ChartDataRow {
  id: string;
  label: string;
  value: number;
  secondaryValue: number;
}

export interface ChartConfig {
  kind: ChartKindId;
  theme: ChartThemeId;
  aspect: ChartAspectId;
  title: string;
  subtitle: string;
  sourceNote: string;
  unitPrefix: string;
  unitSuffix: string;
  primarySeriesName: string;
  secondarySeriesName: string;
  highlightIndex: number;
  showValues: boolean;
  showGrid: boolean;
  transparentBg: boolean;
  durationMs: number;
  barRadiusPx: number;
  strokeWidthPx: number;
  fontScalePct: number;
  rows: ChartDataRow[];
}

export interface ChartThemePalette {
  id: ChartThemeId;
  label: string;
  bg: string;
  card: string;
  border: string;
  ink: string;
  muted: string;
  grid: string;
  accent: string;
  series: readonly [string, string, string, string, string, string];
}

export const CHART_THEMES: Record<ChartThemeId, ChartThemePalette> = {
  "warm-paper": {
    id: "warm-paper",
    label: "Warm Paper",
    bg: "#f7f2ea",
    card: "#fbf8f3",
    border: "#d8cfbf",
    ink: "#1f1a14",
    muted: "#665d52",
    grid: "#e3dacb",
    accent: "#d65530",
    series: ["#d65530", "#2b7cd3", "#2d7a4f", "#c98a18", "#5b5147", "#8a4b2a"],
  },
  "dark-studio": {
    id: "dark-studio",
    label: "Dark Studio",
    bg: "#161412",
    card: "#221e1a",
    border: "#3b352d",
    ink: "#f5f1e8",
    muted: "#a89f92",
    grid: "#312c26",
    accent: "#e86b42",
    series: ["#e86b42", "#4e9af1", "#52b77d", "#e3a638", "#b287f5", "#d9826c"],
  },
  "blueprint-ink": {
    id: "blueprint-ink",
    label: "Blueprint",
    bg: "#0f223b",
    card: "#152d4d",
    border: "#2a4a73",
    ink: "#eef6ff",
    muted: "#9db8db",
    grid: "#213f66",
    accent: "#62b0ff",
    series: ["#62b0ff", "#e86b42", "#52d1a0", "#f5c451", "#9ec9ff", "#7b8cff"],
  },
  "sage-editorial": {
    id: "sage-editorial",
    label: "Sage Press",
    bg: "#edf2eb",
    card: "#f6f9f4",
    border: "#cad6c6",
    ink: "#1b281e",
    muted: "#536657",
    grid: "#d8e3d4",
    accent: "#2d7a4f",
    series: ["#2d7a4f", "#d65530", "#2b7cd3", "#c98a18", "#486b58", "#7e9985"],
  },
};

export const CHART_KIND_OPTIONS: ReadonlyArray<{
  id: ChartKindId;
  label: string;
  glyph: string;
}> = [
  { id: "trend-bars", label: "Trend Bars", glyph: "|||" },
  { id: "highlight-bar", label: "Highlight Bar", glyph: "||!" },
  { id: "stacked-bar", label: "Stacked Bar", glyph: "===" },
  { id: "smooth-area", label: "Smooth Area", glyph: "/\\_" },
  { id: "multi-line", label: "Multi-Line", glyph: "X//" },
  { id: "donut-ring", label: "Donut Ring", glyph: "O" },
  { id: "progress-rings", label: "Progress Rings", glyph: "(o)" },
  { id: "kpi-card", label: "KPI Card", glyph: "KPI" },
];

export function computeChartCanvasSize(aspect: ChartAspectId): {
  width: number;
  height: number;
} {
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  if (aspect === "9:16") return { width: 720, height: 1280 };
  return { width: 1280, height: 720 };
}

export function sanitizeChartConfig(
  input: Partial<ChartConfig>,
  fallback: ChartConfig
): ChartConfig {
  const clamp = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;

  const rawRows = input.rows ?? fallback.rows;
  const rows: ChartDataRow[] = rawRows.slice(0, 12).map((row, idx) => ({
    id: row.id || `row-${idx + 1}`,
    label: String(row.label ?? `Item ${idx + 1}`).slice(0, 18),
    value: Number.isFinite(row.value) ? Math.max(0, row.value) : 0,
    secondaryValue: Number.isFinite(row.secondaryValue)
      ? Math.max(0, row.secondaryValue)
      : 0,
  }));

  const safeRows = rows.length >= 2 ? rows : fallback.rows;

  return {
    ...fallback,
    ...input,
    title: (input.title ?? fallback.title).slice(0, 64),
    subtitle: (input.subtitle ?? fallback.subtitle).slice(0, 96),
    sourceNote: (input.sourceNote ?? fallback.sourceNote).slice(0, 64),
    unitPrefix: (input.unitPrefix ?? fallback.unitPrefix).slice(0, 6),
    unitSuffix: (input.unitSuffix ?? fallback.unitSuffix).slice(0, 8),
    highlightIndex: Math.max(
      0,
      Math.min(
        safeRows.length - 1,
        Math.round(input.highlightIndex ?? fallback.highlightIndex)
      )
    ),
    durationMs: Math.round(
      clamp(input.durationMs ?? fallback.durationMs, 800, 5000)
    ),
    barRadiusPx: Math.round(
      clamp(input.barRadiusPx ?? fallback.barRadiusPx, 0, 20)
    ),
    strokeWidthPx: Math.round(
      clamp(input.strokeWidthPx ?? fallback.strokeWidthPx, 2, 10)
    ),
    fontScalePct: Math.round(
      clamp(input.fontScalePct ?? fallback.fontScalePct, 85, 125)
    ),
    rows: safeRows,
  };
}
