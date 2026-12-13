import type { ChartConfig, ChartDataRow } from "@/lib/design/chart-types";

export interface StarterChartDataset {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  sourceNote: string;
  unitPrefix: string;
  unitSuffix: string;
  primarySeriesName: string;
  secondarySeriesName: string;
  highlightIndex: number;
  rows: ChartDataRow[];
}

export const STARTER_CHART_DATASETS: readonly StarterChartDataset[] = [
  {
    id: "local-exports",
    label: "Weekly Exports",
    title: "Local Studio Exports",
    subtitle: "Files processed directly in-browser with zero cloud uploads",
    sourceNote: "Dittoh Telemetry · Q4",
    unitPrefix: "",
    unitSuffix: "K",
    primarySeriesName: "Images & PDFs",
    secondarySeriesName: "Video & Audio",
    highlightIndex: 5,
    rows: [
      { id: "w1", label: "Mon", value: 18, secondaryValue: 7 },
      { id: "w2", label: "Tue", value: 26, secondaryValue: 11 },
      { id: "w3", label: "Wed", value: 23, secondaryValue: 14 },
      { id: "w4", label: "Thu", value: 34, secondaryValue: 16 },
      { id: "w5", label: "Fri", value: 41, secondaryValue: 19 },
      { id: "w6", label: "Sat", value: 52, secondaryValue: 24 },
    ],
  },
  {
    id: "studio-mix",
    label: "Format Mix",
    title: "Export Format Breakdown",
    subtitle: "Share of exported assets by studio category",
    sourceNote: "Local Session Summary",
    unitPrefix: "",
    unitSuffix: "%",
    primarySeriesName: "Primary Share",
    secondarySeriesName: "Prior Month",
    highlightIndex: 0,
    rows: [
      { id: "f1", label: "PDF & Docs", value: 34, secondaryValue: 29 },
      { id: "f2", label: "Stickers", value: 26, secondaryValue: 18 },
      { id: "f3", label: "Captions", value: 22, secondaryValue: 19 },
      { id: "f4", label: "ASCII Art", value: 18, secondaryValue: 14 },
    ],
  },
  {
    id: "mrr-growth",
    label: "SaaS Revenue",
    title: "Monthly Recurring Revenue",
    subtitle: "Bootstrapped creator product growth across six months",
    sourceNote: "Stripe Export · USD",
    unitPrefix: "$",
    unitSuffix: "K",
    primarySeriesName: "Net MRR",
    secondarySeriesName: "Expansion",
    highlightIndex: 5,
    rows: [
      { id: "m1", label: "Jul", value: 12, secondaryValue: 3 },
      { id: "m2", label: "Aug", value: 16, secondaryValue: 4 },
      { id: "m3", label: "Sep", value: 21, secondaryValue: 6 },
      { id: "m4", label: "Oct", value: 27, secondaryValue: 8 },
      { id: "m5", label: "Nov", value: 35, secondaryValue: 11 },
      { id: "m6", label: "Dec", value: 46, secondaryValue: 15 },
    ],
  },
  {
    id: "goal-completion",
    label: "Completion",
    title: "Quarterly Launch Targets",
    subtitle: "Completion rate across four studio milestones",
    sourceNote: "Release Checklist",
    unitPrefix: "",
    unitSuffix: "%",
    primarySeriesName: "Completed",
    secondarySeriesName: "Target",
    highlightIndex: 0,
    rows: [
      { id: "g1", label: "Design OS", value: 96, secondaryValue: 100 },
      { id: "g2", label: "Offline PWA", value: 92, secondaryValue: 100 },
      { id: "g3", label: "Creator Labs", value: 84, secondaryValue: 100 },
      { id: "g4", label: "Templates", value: 78, secondaryValue: 100 },
    ],
  },
];

export const DEFAULT_CHART_CONFIG: ChartConfig = {
  kind: "highlight-bar",
  theme: "warm-paper",
  aspect: "16:9",
  title: STARTER_CHART_DATASETS[0]!.title,
  subtitle: STARTER_CHART_DATASETS[0]!.subtitle,
  sourceNote: STARTER_CHART_DATASETS[0]!.sourceNote,
  unitPrefix: STARTER_CHART_DATASETS[0]!.unitPrefix,
  unitSuffix: STARTER_CHART_DATASETS[0]!.unitSuffix,
  primarySeriesName: STARTER_CHART_DATASETS[0]!.primarySeriesName,
  secondarySeriesName: STARTER_CHART_DATASETS[0]!.secondarySeriesName,
  highlightIndex: STARTER_CHART_DATASETS[0]!.highlightIndex,
  showValues: true,
  showGrid: true,
  transparentBg: false,
  durationMs: 1600,
  barRadiusPx: 8,
  strokeWidthPx: 4,
  fontScalePct: 100,
  rows: STARTER_CHART_DATASETS[0]!.rows.map((r) => ({ ...r })),
};

/**
 * Parses either a JSON array (`[{ label, value, secondaryValue? }]`)
 * or CSV/TSV lines (`Label, Value[, Secondary]`) into validated ChartDataRow[].
 */
export function parseChartDataInput(raw: string): ChartDataRow[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        const out: ChartDataRow[] = [];
        for (let i = 0; i < parsed.length && out.length < 12; i += 1) {
          const item = parsed[i] as Record<string, unknown> | null;
          if (!item || typeof item !== "object") continue;
          const label = String(
            item.label ?? item.name ?? item.category ?? `Item ${i + 1}`
          ).slice(0, 18);
          const value = Number(item.value ?? item.y ?? item.primary ?? 0);
          const sec = Number(item.secondaryValue ?? item.secondary ?? 0);
          if (Number.isFinite(value)) {
            out.push({
              id: `json-${i + 1}`,
              label,
              value: Math.max(0, value),
              secondaryValue: Number.isFinite(sec) ? Math.max(0, sec) : 0,
            });
          }
        }
        return out;
      }
    } catch {
      return [];
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ChartDataRow[] = [];
  for (let i = 0; i < lines.length && rows.length < 12; i += 1) {
    const parts = lines[i]!.split(/[,\t;]+/).map((p) => p.trim());
    if (parts.length < 2) continue;
    const cleanedPrimary = (parts[1] ?? "").replace(/[^0-9.-]/g, "");
    if (!cleanedPrimary) {
      // Skip non-numeric CSV header row such as "Month, Revenue"
      continue;
    }
    const val = Number(cleanedPrimary);
    if (!Number.isFinite(val)) {
      continue;
    }
    const cleanedSecondary = parts[2]
      ? parts[2].replace(/[^0-9.-]/g, "")
      : "";
    const secRaw = cleanedSecondary ? Number(cleanedSecondary) : 0;
    rows.push({
      id: `csv-${rows.length + 1}`,
      label: (parts[0] || `Row ${rows.length + 1}`).slice(0, 18),
      value: Math.max(0, val),
      secondaryValue: Number.isFinite(secRaw) ? Math.max(0, secRaw) : 0,
    });
  }
  return rows;
}
