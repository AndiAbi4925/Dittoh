import type { ChartConfig, ChartDataRow } from "@/lib/design/chart-types";

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function staggerProgress(
  phase01: number,
  index: number,
  total: number
): number {
  if (phase01 >= 0.999) return 1;
  const span = 0.48;
  const start = total > 1 ? (index / (total - 1)) * (1 - span) : 0;
  return easeOutCubic((phase01 - start) / span);
}

export function computeNiceMax(rawMax: number): number {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return 100;
  }
  const exp = Math.floor(Math.log10(rawMax));
  const mag = Math.pow(10, exp);
  const norm = rawMax / mag;
  let niceNorm = 10;
  if (norm <= 1.2) niceNorm = 1.2;
  else if (norm <= 1.5) niceNorm = 1.5;
  else if (norm <= 2) niceNorm = 2;
  else if (norm <= 2.5) niceNorm = 2.5;
  else if (norm <= 3) niceNorm = 3;
  else if (norm <= 4) niceNorm = 4;
  else if (norm <= 5) niceNorm = 5;
  else if (norm <= 6) niceNorm = 6;
  else if (norm <= 8) niceNorm = 8;
  return niceNorm * mag;
}

export function formatChartMetric(
  value: number,
  prefix = "",
  suffix = ""
): string {
  const rounded =
    Math.abs(value) >= 100
      ? Math.round(value).toLocaleString("en-US")
      : Number.isInteger(value)
        ? String(value)
        : value.toFixed(1);
  return `${prefix}${rounded}${suffix}`;
}

export function computeSeriesSummary(rows: readonly ChartDataRow[]): {
  total: number;
  max: number;
  stackedMax: number;
  firstValue: number;
  lastValue: number;
  deltaPct: number;
} {
  if (rows.length === 0) {
    return {
      total: 0,
      max: 100,
      stackedMax: 100,
      firstValue: 0,
      lastValue: 0,
      deltaPct: 0,
    };
  }
  let total = 0;
  let max = 0;
  let stackedMax = 0;
  for (const r of rows) {
    total += r.value;
    max = Math.max(max, r.value, r.secondaryValue);
    stackedMax = Math.max(stackedMax, r.value + r.secondaryValue);
  }
  const firstValue = rows[0]!.value;
  const lastValue = rows[rows.length - 1]!.value;
  const deltaPct =
    firstValue > 0
      ? Math.round(((lastValue - firstValue) / firstValue) * 100)
      : 0;
  return { total, max, stackedMax, firstValue, lastValue, deltaPct };
}

export function computePlotBounds(
  cfg: ChartConfig,
  width: number,
  height: number
): {
  padX: number;
  plotX: number;
  plotY: number;
  plotW: number;
  plotH: number;
} {
  const padX = Math.round(width * 0.075);
  const topY = Math.round(height * (cfg.aspect === "9:16" ? 0.2 : 0.25));
  const bottomPad = Math.round(height * 0.14);
  const leftAxis = 56;
  return {
    padX,
    plotX: padX + leftAxis,
    plotY: topY,
    plotW: Math.max(120, width - padX * 2 - leftAxis),
    plotH: Math.max(120, height - topY - bottomPad),
  };
}
