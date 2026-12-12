import {
  computeNiceMax,
  computePlotBounds,
  computeSeriesSummary,
  formatChartMetric,
  staggerProgress,
} from "@/lib/design/chart-math";
import type {
  ChartConfig,
  ChartThemePalette,
} from "@/lib/design/chart-types";

export function drawHorizontalGridlines(
  ctx: CanvasRenderingContext2D,
  cfg: ChartConfig,
  theme: ChartThemePalette,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  maxVal: number
): void {
  const steps = 4;
  const fontPx = Math.round(13 * (cfg.fontScalePct / 100));
  ctx.save();
  ctx.font = `500 ${fontPx}px "JetBrains Mono", monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= steps; i += 1) {
    const ratio = i / steps;
    const y = plotY + plotH - ratio * plotH;
    if (cfg.showGrid || i === 0) {
      ctx.strokeStyle = i === 0 ? theme.border : theme.grid;
      ctx.lineWidth = i === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();
    }
    ctx.fillStyle = theme.muted;
    ctx.fillText(
      formatChartMetric(
        Math.round(maxVal * ratio),
        cfg.unitPrefix,
        cfg.unitSuffix
      ),
      plotX - 12,
      y
    );
  }
  ctx.restore();
}

export function drawBarChartVariants(
  ctx: CanvasRenderingContext2D,
  cfg: ChartConfig,
  theme: ChartThemePalette,
  width: number,
  height: number,
  phase01: number
): void {
  const { plotX, plotY, plotW, plotH } = computePlotBounds(cfg, width, height);
  const summary = computeSeriesSummary(cfg.rows);
  const isStacked = cfg.kind === "stacked-bar";
  const maxVal = computeNiceMax(
    isStacked ? summary.stackedMax : summary.max
  );

  drawHorizontalGridlines(ctx, cfg, theme, plotX, plotY, plotW, plotH, maxVal);

  const count = cfg.rows.length;
  const slotW = plotW / Math.max(1, count);
  const barW = Math.min(84, Math.max(20, Math.round(slotW * 0.56)));
  const labelFont = Math.round(14 * (cfg.fontScalePct / 100));

  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const row = cfg.rows[i]!;
    const anim = staggerProgress(phase01, i, count);
    const cx = plotX + slotW * i + slotW / 2;
    const bx = Math.round(cx - barW / 2);

    if (isStacked) {
      const h1 = Math.max(2, Math.round((row.value / maxVal) * plotH * anim));
      const h2 = Math.max(
        0,
        Math.round((row.secondaryValue / maxVal) * plotH * anim)
      );
      const y1 = plotY + plotH - h1;
      const y2 = y1 - h2;

      ctx.fillStyle = theme.series[0];
      ctx.beginPath();
      ctx.roundRect(
        bx,
        y1,
        barW,
        h1,
        h2 > 0 ? [0, 0, 2, 2] : [cfg.barRadiusPx, cfg.barRadiusPx, 2, 2]
      );
      ctx.fill();

      if (h2 > 0) {
        ctx.fillStyle = theme.series[1];
        ctx.beginPath();
        ctx.roundRect(bx, y2, barW, h2, [
          cfg.barRadiusPx,
          cfg.barRadiusPx,
          0,
          0,
        ]);
        ctx.fill();
      }

      if (cfg.showValues && anim > 0.35) {
        ctx.fillStyle = theme.ink;
        ctx.font = `700 ${labelFont}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          formatChartMetric(
            Math.round((row.value + row.secondaryValue) * anim),
            cfg.unitPrefix,
            cfg.unitSuffix
          ),
          cx,
          y2 - 10
        );
      }
    } else {
      const bh = Math.max(2, Math.round((row.value / maxVal) * plotH * anim));
      const by = plotY + plotH - bh;
      const isHighlighted =
        cfg.kind === "highlight-bar"
          ? i === cfg.highlightIndex
          : i === count - 1;

      ctx.fillStyle =
        cfg.kind === "highlight-bar"
          ? isHighlighted
            ? theme.accent
            : theme.grid
          : theme.series[i % theme.series.length]!;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, bh, [
        cfg.barRadiusPx,
        cfg.barRadiusPx,
        2,
        2,
      ]);
      ctx.fill();

      if (cfg.showValues && anim > 0.35) {
        ctx.fillStyle = isHighlighted ? theme.accent : theme.ink;
        ctx.font = `700 ${labelFont}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          formatChartMetric(
            Math.round(row.value * anim),
            cfg.unitPrefix,
            cfg.unitSuffix
          ),
          cx,
          by - 10
        );
      }
    }

    // X-axis label
    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${labelFont}px "Inter Tight", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(row.label, cx, plotY + plotH + 14);
  }
  ctx.restore();
}
