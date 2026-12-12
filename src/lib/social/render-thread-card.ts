import {
  drawAvatarCircle,
  drawSurfacePanel,
  drawVerifiedCheckBadge,
  wrapCanvasLines,
} from "@/lib/social/canvas-helpers";
import type {
  SocialMockupConfig,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

export function drawThreadPostCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette,
  avatarCanvas?: HTMLCanvasElement | null
): void {
  const w = 740;
  const pad = 36;
  ctx.font = '500 24px "Inter Tight", sans-serif';
  const lines = wrapCanvasLines(ctx, cfg.postBody, w - pad * 2, 6);
  const lineH = 34;
  const bodyH = lines.length * lineH;
  const h = Math.max(270, 152 + bodyH + 62);
  const x = -w / 2;
  const y = -h / 2;

  drawSurfacePanel(ctx, x, y, w, h, cfg.cornerRadius, palette, cfg.shadowDepth);

  // Header: Avatar + Display Name + Verified Badge + Handle + Timestamp
  const avatarR = 28;
  const avatarCx = x + pad + avatarR;
  const avatarCy = y + pad + avatarR;
  drawAvatarCircle(
    ctx,
    avatarCx,
    avatarCy,
    avatarR,
    cfg.displayName,
    cfg.accentHex,
    avatarCanvas
  );

  ctx.save();
  const textX = avatarCx + avatarR + 18;
  ctx.fillStyle = palette.ink;
  ctx.font = '700 22px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const nameStr = cfg.displayName.trim() || "Creator";
  ctx.fillText(nameStr, textX, avatarCy - 10);

  if (cfg.verified) {
    const nameW = ctx.measureText(nameStr).width;
    drawVerifiedCheckBadge(
      ctx,
      textX + nameW + 15,
      avatarCy - 10,
      10,
      cfg.accentHex
    );
  }

  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(cfg.handle || "@creator", textX, avatarCy + 16);

  ctx.textAlign = "right";
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(cfg.timestamp || "2m ago", x + w - pad, avatarCy - 8);

  // Wrapped body copy
  ctx.fillStyle = palette.ink;
  ctx.font = '500 24px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const bodyStartY = y + pad + avatarR * 2 + 44;
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + pad, bodyStartY + idx * lineH);
  });

  // Hairline rule + footer engagement stats
  const footerY = y + h - 54;
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + pad, footerY - 22);
  ctx.lineTo(x + w - pad, footerY - 22);
  ctx.stroke();

  const metrics = [
    { label: "REPLIES", value: cfg.replyCount || "0" },
    { label: "REPOSTS", value: cfg.repostCount || "0" },
    { label: "LIKES", value: cfg.likeCount || "0" },
  ];

  metrics.forEach((m, i) => {
    const mx = x + pad + i * 190;
    ctx.fillStyle = palette.ink;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(m.value, mx, footerY + 6);
    const valW = ctx.measureText(m.value).width;
    ctx.fillStyle = palette.muted;
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(m.label, mx + valW + 8, footerY + 6);
  });

  ctx.restore();
}
