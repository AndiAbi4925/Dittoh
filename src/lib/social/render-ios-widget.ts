import { drawSurfacePanel } from "@/lib/social/canvas-helpers";
import type {
  SocialMockupConfig,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

const SPARKLINE_SERIES = [0.34, 0.52, 0.44, 0.68, 0.61, 0.84, 0.78, 1.0];

export function drawIosWidgetCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette,
  phase01 = 1
): void {
  const isWide = cfg.widgetSize === "4x2";
  const w = isWide ? 720 : 410;
  const h = isWide ? 344 : 410;
  const x = -w / 2;
  const y = -h / 2;
  const r = Math.min(cfg.cornerRadius + 10, 44);

  drawSurfacePanel(ctx, x, y, w, h, r, palette, cfg.shadowDepth);

  // Header row: status dot + app label + timestamp
  const pad = 34;
  ctx.save();
  ctx.fillStyle = cfg.accentHex;
  ctx.beginPath();
  ctx.arc(x + pad + 7, y + pad + 7, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.muted;
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    cfg.widgetAppLabel.trim().toUpperCase() || "DITTOH STUDIO",
    x + pad + 24,
    y + pad + 8
  );

  ctx.textAlign = "right";
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText(cfg.timestamp || "now", x + w - pad, y + pad + 8);

  // Main metric + delta pill
  const metricY = isWide ? y + 136 : y + 144;
  ctx.fillStyle = palette.ink;
  ctx.font = `700 ${isWide ? 68 : 58}px "Inter Tight", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(cfg.widgetMetric || "14,820", x + pad, metricY);

  const deltaText = cfg.widgetDelta.trim() || "+24.8%";
  ctx.font = '700 15px "JetBrains Mono", monospace';
  const deltaW = ctx.measureText(deltaText).width + 24;
  const deltaX = x + pad;
  const deltaY = metricY + 18;

  ctx.fillStyle = cfg.accentHex;
  ctx.beginPath();
  ctx.roundRect(deltaX, deltaY, deltaW, 30, 15);
  ctx.fill();

  ctx.fillStyle = "#fbf8f3";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(deltaText, deltaX + deltaW / 2, deltaY + 15);

  // Caption line
  ctx.fillStyle = palette.muted;
  ctx.font = '500 17px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(
    cfg.widgetCaption || "Local exports shipped this week",
    x + pad,
    y + h - pad
  );

  // Right-side (4x2) or lower-mid (2x2) mini sparkline bars
  const barCount = isWide ? 8 : 6;
  const barBoxW = isWide ? 248 : w - pad * 2;
  const barBoxH = isWide ? 148 : 88;
  const barBoxX = isWide ? x + w - pad - barBoxW : x + pad;
  const barBoxY = isWide ? y + 104 : y + 236;
  const gap = 10;
  const barW = (barBoxW - gap * (barCount - 1)) / barCount;
  const reveal = Math.max(0.15, Math.min(1, phase01));

  for (let i = 0; i < barCount; i += 1) {
    const val = SPARKLINE_SERIES[i % SPARKLINE_SERIES.length] ?? 0.5;
    const bh = Math.max(12, Math.round(barBoxH * val * reveal));
    const bx = barBoxX + i * (barW + gap);
    const by = barBoxY + barBoxH - bh;
    const isPeak = i === barCount - 1;
    ctx.fillStyle = isPeak ? cfg.accentHex : palette.subtle;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, bh, 6);
    ctx.fill();
  }

  ctx.restore();
}
