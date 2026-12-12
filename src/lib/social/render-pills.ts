import {
  drawAvatarCircle,
  drawLocationPinVector,
  drawSurfacePanel,
  drawVerifiedCheckBadge,
} from "@/lib/social/canvas-helpers";
import type {
  SocialMockupConfig,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

export function drawFollowPillCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette,
  avatarCanvas?: HTMLCanvasElement | null
): void {
  const w = 680;
  const h = 132;
  const x = -w / 2;
  const y = -h / 2;
  const radius = h / 2;

  drawSurfacePanel(ctx, x, y, w, h, radius, palette, cfg.shadowDepth);

  const avatarR = 42;
  const avatarCx = x + 24 + avatarR;
  const avatarCy = 0;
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
  const textX = avatarCx + avatarR + 22;
  ctx.fillStyle = palette.ink;
  ctx.font = '700 26px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const name = cfg.displayName.trim() || "Creator";
  ctx.fillText(name, textX, -14);

  if (cfg.verified) {
    const nameW = ctx.measureText(name).width;
    drawVerifiedCheckBadge(ctx, textX + nameW + 18, -14, 11, cfg.accentHex);
  }

  ctx.fillStyle = palette.muted;
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText(
    `${cfg.handle || "@creator"} · ${cfg.followerCount || "48.2K"}`,
    textX,
    18
  );

  // Accent Follow CTA pill button on right
  const btnLabel = cfg.followCta.trim() || "Follow";
  ctx.font = '700 20px "Inter Tight", sans-serif';
  const btnW = Math.max(132, Math.round(ctx.measureText(btnLabel).width + 54));
  const btnH = 62;
  const btnX = x + w - 24 - btnW;
  const btnY = -btnH / 2;

  ctx.fillStyle = cfg.accentHex;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fill();

  ctx.fillStyle = "#fbf8f3";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(btnLabel, btnX + btnW / 2, 0);
  ctx.restore();
}

export function drawLocationPillCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette
): void {
  const title = cfg.locationTitle.trim() || "Shibuya Crossing";
  const meta = cfg.locationMeta.trim() || "Tokyo, JP";

  ctx.save();
  ctx.font = '700 28px "Inter Tight", sans-serif';
  const titleW = ctx.measureText(title).width;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  const metaW = ctx.measureText(meta).width;

  const w = Math.max(360, Math.min(720, Math.round(Math.max(titleW, metaW) + 174)));
  const h = 118;
  const x = -w / 2;
  const y = -h / 2;
  const radius = h / 2;

  drawSurfacePanel(ctx, x, y, w, h, radius, palette, cfg.shadowDepth);

  // Pin medallion circle
  const badgeR = 38;
  const badgeCx = x + 22 + badgeR;
  ctx.fillStyle = palette.badgeBg;
  ctx.beginPath();
  ctx.arc(badgeCx, 0, badgeR, 0, Math.PI * 2);
  ctx.fill();

  drawLocationPinVector(ctx, badgeCx, 0, 44, cfg.accentHex);

  const textX = badgeCx + badgeR + 22;
  ctx.fillStyle = palette.ink;
  ctx.font = '700 28px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, textX, -14);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(meta, textX, 18);
  ctx.restore();
}
