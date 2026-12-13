import { DEFAULT_CHART_CONFIG } from "@/lib/design/chart-parser";
import {
  CHART_THEMES,
  computeChartCanvasSize,
  sanitizeChartConfig,
  type ChartConfig,
} from "@/lib/design/chart-types";
import { drawBarChartVariants } from "@/lib/design/render-bar-charts";
import { drawLineAndAreaCharts } from "@/lib/design/render-line-charts";
import { drawRadialAndKpiCharts } from "@/lib/design/render-radial-charts";

export interface ChartRenderOptions {
  phase01?: number;
  transparentOverride?: boolean;
}

export function renderMotionChartToCanvas(
  target: HTMLCanvasElement,
  rawConfig: ChartConfig,
  options: ChartRenderOptions = {}
): void {
  const cfg = sanitizeChartConfig(rawConfig, DEFAULT_CHART_CONFIG);
  const { width, height } = computeChartCanvasSize(cfg.aspect);
  target.width = width;
  target.height = height;
  const ctx = target.getContext("2d");
  if (!ctx) return;

  const theme = CHART_THEMES[cfg.theme];
  const transparent = options.transparentOverride ?? cfg.transparentBg;
  const phase01 = options.phase01 ?? 1;
  const fontScale = cfg.fontScalePct / 100;

  ctx.clearRect(0, 0, width, height);

  if (!transparent) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle inset editorial card frame
    const inset = 22;
    ctx.fillStyle = theme.card;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(inset, inset, width - inset * 2, height - inset * 2, 20);
    ctx.fill();
    ctx.stroke();
  }

  // Editorial header block (Title, Subtitle, Series Legend)
  const padX = Math.round(width * 0.075);
  const titleY = Math.round(height * (cfg.aspect === "9:16" ? 0.085 : 0.11));

  ctx.save();
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${Math.round(36 * fontScale)}px "Inter Tight", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(cfg.title || "Untitled Metric", padX, titleY);

  if (cfg.subtitle.trim()) {
    ctx.fillStyle = theme.muted;
    ctx.font = `500 ${Math.round(18 * fontScale)}px "Inter Tight", sans-serif`;
    ctx.fillText(cfg.subtitle.trim(), padX, titleY + Math.round(30 * fontScale));
  }

  // Dual-series legend pills when Stacked Bar or Multi-Line
  if (cfg.kind === "stacked-bar" || cfg.kind === "multi-line") {
    const legY = titleY + Math.round(58 * fontScale);
    const seriesItems = [
      { label: cfg.primarySeriesName || "Primary", hex: theme.series[0] },
      { label: cfg.secondarySeriesName || "Secondary", hex: theme.series[1] },
    ];
    let lx = padX;
    ctx.font = `600 ${Math.round(13 * fontScale)}px "JetBrains Mono", monospace`;
    ctx.textBaseline = "middle";
    for (const s of seriesItems) {
      ctx.fillStyle = s.hex;
      ctx.beginPath();
      ctx.arc(lx + 6, legY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.muted;
      ctx.fillText(s.label.toUpperCase(), lx + 18, legY);
      lx += Math.round(ctx.measureText(s.label.toUpperCase()).width + 44);
    }
  }
  ctx.restore();

  // Chart body dispatch
  if (
    cfg.kind === "trend-bars" ||
    cfg.kind === "highlight-bar" ||
    cfg.kind === "stacked-bar"
  ) {
    drawBarChartVariants(ctx, cfg, theme, width, height, phase01);
  } else if (cfg.kind === "smooth-area" || cfg.kind === "multi-line") {
    drawLineAndAreaCharts(ctx, cfg, theme, width, height, phase01);
  } else {
    drawRadialAndKpiCharts(ctx, cfg, theme, width, height, phase01);
  }

  // Bottom source attribution line
  if (cfg.sourceNote.trim()) {
    ctx.save();
    ctx.fillStyle = theme.muted;
    ctx.font = `500 ${Math.round(13 * fontScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(
      cfg.sourceNote.trim().toUpperCase(),
      padX,
      height - 38
    );
    ctx.textAlign = "right";
    ctx.fillText("DITTOH LOCAL CHARTS", width - padX, height - 38);
    ctx.restore();
  }
}
