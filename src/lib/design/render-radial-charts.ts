import {
  computeSeriesSummary,
  easeOutCubic,
  formatChartMetric,
  staggerProgress,
} from "@/lib/design/chart-math";
import type {
  ChartConfig,
  ChartThemePalette,
} from "@/lib/design/chart-types";

export function drawRadialAndKpiCharts(
  ctx: CanvasRenderingContext2D,
  cfg: ChartConfig,
  theme: ChartThemePalette,
  width: number,
  height: number,
  phase01: number
): void {
  const reveal = easeOutCubic(phase01);
  const summary = computeSeriesSummary(cfg.rows);
  const fontScale = cfg.fontScalePct / 100;

  if (cfg.kind === "kpi-card") {
    const padX = Math.round(width * 0.08);
    const centerY = Math.round(height * 0.52);
    const displayVal = summary.lastValue * reveal;

    ctx.save();
    // Large editorial display metric
    ctx.fillStyle = theme.ink;
    ctx.font = `700 ${Math.round(112 * fontScale)}px "Inter Tight", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const metricText = formatChartMetric(
      Math.round(displayVal),
      cfg.unitPrefix,
      cfg.unitSuffix
    );
    ctx.fillText(metricText, padX, centerY);

    // Delta pill beside metric
    const sign = summary.deltaPct >= 0 ? "+" : "";
    const deltaLabel = `${sign}${summary.deltaPct}% vs ${cfg.rows[0]?.label ?? "start"}`;
    ctx.font = `700 ${Math.round(18 * fontScale)}px "JetBrains Mono", monospace`;
    const pillW = Math.round(ctx.measureText(deltaLabel).width + 32);
    const pillH = 38;
    const pillY = centerY + 22;

    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(padX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.fillStyle = "#fbf8f3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(deltaLabel, padX + pillW / 2, pillY + pillH / 2 + 1);

    // Mini animated spark bars along bottom
    const stripY = Math.round(height * 0.72);
    const stripH = Math.round(height * 0.14);
    const stripW = width - padX * 2;
    const count = cfg.rows.length;
    const gap = 12;
    const bw = Math.max(16, (stripW - gap * (count - 1)) / Math.max(1, count));
    const maxV = Math.max(1, summary.max);

    for (let i = 0; i < count; i += 1) {
      const row = cfg.rows[i]!;
      const anim = staggerProgress(phase01, i, count);
      const bh = Math.max(8, Math.round((row.value / maxV) * stripH * anim));
      const bx = padX + i * (bw + gap);
      const by = stripY + stripH - bh;
      const active = i === cfg.highlightIndex || i === count - 1;
      ctx.fillStyle = active ? theme.accent : theme.grid;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, Math.min(8, cfg.barRadiusPx));
      ctx.fill();

      ctx.fillStyle = theme.muted;
      ctx.font = `600 ${Math.round(13 * fontScale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(row.label, bx + bw / 2, stripY + stripH + 10);
    }
    ctx.restore();
    return;
  }

  // Donut Ring & Progress Rings share circular layout area
  const isVertical = cfg.aspect === "9:16";
  const topY = Math.round(height * (isVertical ? 0.22 : 0.27));
  const areaH = height - topY - Math.round(height * 0.12);
  const cx = isVertical ? Math.round(width / 2) : Math.round(width * 0.34);
  const cy = isVertical
    ? Math.round(topY + areaH * 0.34)
    : Math.round(topY + areaH * 0.5);
  const outerR = Math.min(
    Math.round(width * (isVertical ? 0.3 : 0.2)),
    Math.round(areaH * (isVertical ? 0.32 : 0.44))
  );

  if (cfg.kind === "donut-ring") {
    const total = Math.max(1, summary.total);
    const ringThick = Math.max(24, Math.round(outerR * 0.28));
    let angle = -Math.PI / 2;

    ctx.save();
    for (let i = 0; i < cfg.rows.length; i += 1) {
      const row = cfg.rows[i]!;
      const sweep = (row.value / total) * Math.PI * 2 * reveal;
      if (sweep > 0.005) {
        ctx.strokeStyle = theme.series[i % theme.series.length]!;
        ctx.lineWidth = ringThick;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - ringThick / 2, angle, angle + sweep);
        ctx.stroke();
      }
      angle += sweep;
    }

    // Center KPI readout
    ctx.fillStyle = theme.ink;
    ctx.font = `700 ${Math.round(44 * fontScale)}px "Inter Tight", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      formatChartMetric(
        Math.round(summary.total * reveal),
        cfg.unitPrefix,
        cfg.unitSuffix
      ),
      cx,
      cy - 8
    );

    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${Math.round(13 * fontScale)}px "JetBrains Mono", monospace`;
    ctx.fillText("TOTAL", cx, cy + 26);

    // Legend column on right (or below on 9:16)
    const legX = isVertical ? Math.round(width * 0.14) : Math.round(width * 0.58);
    const legStartY = isVertical
      ? cy + outerR + 48
      : Math.round(cy - (cfg.rows.length * 42) / 2 + 12);

    cfg.rows.slice(0, 6).forEach((row, i) => {
      const ly = legStartY + i * 44;
      const pct = Math.round((row.value / total) * 100);
      ctx.fillStyle = theme.series[i % theme.series.length]!;
      ctx.beginPath();
      ctx.roundRect(legX, ly - 8, 16, 16, 4);
      ctx.fill();

      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${Math.round(18 * fontScale)}px "Inter Tight", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(row.label, legX + 28, ly);

      ctx.fillStyle = theme.muted;
      ctx.font = `700 ${Math.round(16 * fontScale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "right";
      ctx.fillText(
        `${formatChartMetric(row.value, cfg.unitPrefix, cfg.unitSuffix)} (${pct}%)`,
        isVertical ? width - legX : width - Math.round(width * 0.08),
        ly
      );
    });
    ctx.restore();
    return;
  }

  // Concentric Progress Rings (up to 4 rings)
  const items = cfg.rows.slice(0, 4);
  const maxRef = Math.max(100, summary.max);
  const ringStep = Math.max(22, Math.round((outerR * 0.72) / Math.max(1, items.length)));
  const strokeW = Math.max(12, Math.round(ringStep * 0.62));

  ctx.save();
  items.forEach((row, i) => {
    const r = Math.max(24, outerR - i * ringStep);
    const anim = staggerProgress(phase01, i, items.length);
    const pct = Math.max(0, Math.min(1, row.value / maxRef)) * anim;

    // Background track
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = strokeW;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Active progress arc
    ctx.strokeStyle = theme.series[i % theme.series.length]!;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.stroke();
  });

  // Ring Legend
  const legX = isVertical ? Math.round(width * 0.14) : Math.round(width * 0.58);
  const legStartY = isVertical
    ? cy + outerR + 48
    : Math.round(cy - (items.length * 52) / 2 + 16);

  items.forEach((row, i) => {
    const ly = legStartY + i * 54;
    ctx.fillStyle = theme.series[i % theme.series.length]!;
    ctx.beginPath();
    ctx.arc(legX + 8, ly, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.ink;
    ctx.font = `700 ${Math.round(20 * fontScale)}px "Inter Tight", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(row.label, legX + 28, ly);

    ctx.fillStyle = theme.accent;
    ctx.font = `700 ${Math.round(18 * fontScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "right";
    ctx.fillText(
      formatChartMetric(row.value, cfg.unitPrefix, cfg.unitSuffix),
      isVertical ? width - legX : width - Math.round(width * 0.08),
      ly
    );
  });
  ctx.restore();
}
