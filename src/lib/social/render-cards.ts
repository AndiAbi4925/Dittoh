import {
  drawAvatarCircle,
  drawStarVector,
  drawSurfacePanel,
  wrapCanvasLines,
} from "@/lib/social/canvas-helpers";
import type {
  SocialMockupConfig,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

export function drawRatingCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette,
  avatarCanvas?: HTMLCanvasElement | null
): void {
  const w = 700;
  const pad = 38;
  ctx.font = '500 24px "Inter Tight", sans-serif';
  const lines = wrapCanvasLines(ctx, cfg.ratingQuote, w - pad * 2, 5);
  const lineH = 34;
  const h = Math.max(264, 108 + lines.length * lineH + 92);
  const x = -w / 2;
  const y = -h / 2;

  drawSurfacePanel(ctx, x, y, w, h, cfg.cornerRadius, palette, cfg.shadowDepth);

  // 5-star vector rating row + score label
  const starY = y + pad + 16;
  for (let i = 0; i < 5; i += 1) {
    drawStarVector(
      ctx,
      x + pad + 14 + i * 34,
      starY,
      14,
      i < cfg.ratingScore,
      "#c98a18",
      palette.subtle
    );
  }

  ctx.save();
  ctx.fillStyle = palette.muted;
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(`${cfg.ratingScore}.0 / 5.0`, x + w - pad, starY);

  // Wrapped quote copy
  ctx.fillStyle = palette.ink;
  ctx.font = '500 24px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const quoteY = starY + 52;
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + pad, quoteY + idx * lineH);
  });

  // Reviewer attribution footer
  const footerCy = y + h - 46;
  const avatarR = 20;
  drawAvatarCircle(
    ctx,
    x + pad + avatarR,
    footerCy,
    avatarR,
    cfg.displayName,
    cfg.accentHex,
    avatarCanvas
  );

  ctx.fillStyle = palette.ink;
  ctx.font = '700 18px "Inter Tight", sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText(cfg.displayName || "Reviewer", x + pad + avatarR * 2 + 14, footerCy - 8);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(
    cfg.ratingSource || "Verified Creator",
    x + pad + avatarR * 2 + 14,
    footerCy + 12
  );
  ctx.restore();
}

export function drawMacosToastCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette
): void {
  const w = 680;
  const h = 152;
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(cfg.cornerRadius, 32);

  drawSurfacePanel(ctx, x, y, w, h, radius, palette, cfg.shadowDepth);

  // App squircle tile on left
  const iconSize = 84;
  const ix = x + 32;
  const iy = -iconSize / 2;

  ctx.save();
  ctx.fillStyle = cfg.accentHex;
  ctx.beginPath();
  ctx.roundRect(ix, iy, iconSize, iconSize, 20);
  ctx.fill();

  ctx.fillStyle = "#fbf8f3";
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const appGlyph = (cfg.toastApp.trim() || "DT").slice(0, 2).toUpperCase();
  ctx.fillText(appGlyph, ix + iconSize / 2, 2);

  // App header + timestamp
  const tx = ix + iconSize + 24;
  ctx.fillStyle = palette.muted;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText((cfg.toastApp || "Dittoh").toUpperCase(), tx, y + 38);

  ctx.textAlign = "right";
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(cfg.timestamp || "now", x + w - 32, y + 38);

  // Notification title + body
  ctx.fillStyle = palette.ink;
  ctx.font = '700 24px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(cfg.toastTitle || "Export Complete", tx, y + 74);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 19px "Inter Tight", sans-serif';
  ctx.fillText(
    (cfg.toastBody || "Saved to Downloads").slice(0, 56),
    tx,
    y + 108
  );
  ctx.restore();
}
