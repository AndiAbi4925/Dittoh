import {
  computeNiceMax,
  computePlotBounds,
  computeSeriesSummary,
  easeOutCubic,
  formatChartMetric,
} from "@/lib/design/chart-math";
import type {
  ChartConfig,
  ChartThemePalette,
} from "@/lib/design/chart-types";
import { addEasedColorStops } from "@/lib/design/eased-gradients";
import { drawHorizontalGridlines } from "@/lib/design/render-bar-charts";

interface Pt {
  x: number;
  y: number;
  value: number;
  label: string;
}

function traceSmoothPath(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  if (pts.length === 0) return;
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const midX = (p0.x + p1.x) / 2;
    ctx.bezierCurveTo(midX, p0.y, midX, p1.y, p1.x, p1.y);
  }
}

export function drawLineAndAreaCharts(
  ctx: CanvasRenderingContext2D,
  cfg: ChartConfig,
  theme: ChartThemePalette,
  width: number,
  height: number,
  phase01: number
): void {
  const { plotX, plotY, plotW, plotH } = computePlotBounds(cfg, width, height);
  const summary = computeSeriesSummary(cfg.rows);
  const maxVal = computeNiceMax(summary.max);

  drawHorizontalGridlines(ctx, cfg, theme, plotX, plotY, plotW, plotH, maxVal);

  const count = cfg.rows.length;
  const stepX = count > 1 ? plotW / (count - 1) : plotW;
  const primaryPts: Pt[] = cfg.rows.map((r, i) => ({
    x: plotX + i * stepX,
    y: plotY + plotH - (r.value / maxVal) * plotH,
    value: r.value,
    label: r.label,
  }));

  const secondaryPts: Pt[] = cfg.rows.map((r, i) => ({
    x: plotX + i * stepX,
    y: plotY + plotH - (r.secondaryValue / maxVal) * plotH,
    value: r.secondaryValue,
    label: r.label,
  }));

  const reveal = easeOutCubic(phase01);
  const clipW = Math.max(8, (plotW + 40) * reveal);
  const labelFont = Math.round(14 * (cfg.fontScalePct / 100));

  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX - 20, plotY - 40, clipW, plotH + 72);
  ctx.clip();

  if (cfg.kind === "smooth-area" && primaryPts.length >= 2) {
    ctx.beginPath();
    traceSmoothPath(ctx, primaryPts);
    ctx.lineTo(primaryPts[primaryPts.length - 1]!.x, plotY + plotH);
    ctx.lineTo(primaryPts[0]!.x, plotY + plotH);
    ctx.closePath();

    const grad = addEasedColorStops(
      ctx.createLinearGradient(0, plotY, 0, plotY + plotH),
      theme.accent,
      theme.accent,
      0.34,
      0
    );
    ctx.fillStyle = grad;
    ctx.fill();
  }

  if (cfg.kind === "multi-line" && secondaryPts.length >= 2) {
    ctx.strokeStyle = theme.series[1];
    ctx.lineWidth = Math.max(2, cfg.strokeWidthPx - 1);
    ctx.lineCap = "round";
    ctx.beginPath();
    traceSmoothPath(ctx, secondaryPts);
    ctx.stroke();

    for (const pt of secondaryPts) {
      ctx.fillStyle = theme.card;
      ctx.strokeStyle = theme.series[1];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Primary smooth curve
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = cfg.strokeWidthPx;
  ctx.lineCap = "round";
  ctx.beginPath();
  traceSmoothPath(ctx, primaryPts);
  ctx.stroke();

  // Primary vertices + values
  for (let i = 0; i < primaryPts.length; i += 1) {
    const pt = primaryPts[i]!;
    const isHighlight = i === cfg.highlightIndex;
    ctx.fillStyle = isHighlight ? theme.accent : theme.card;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isHighlight ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (cfg.showValues) {
      ctx.fillStyle = isHighlight ? theme.accent : theme.ink;
      ctx.font = `700 ${labelFont}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        formatChartMetric(pt.value, cfg.unitPrefix, cfg.unitSuffix),
        pt.x,
        pt.y - 14
      );
    }
  }

  ctx.restore();

  // X-axis labels outside reveal clip so axes stay anchored
  ctx.save();
  ctx.fillStyle = theme.muted;
  ctx.font = `600 ${labelFont}px "Inter Tight", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const pt of primaryPts) {
    ctx.fillText(pt.label, pt.x, plotY + plotH + 16);
  }
  ctx.restore();
}
