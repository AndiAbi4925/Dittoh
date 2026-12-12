import { drawAvatarCircle } from "@/lib/social/canvas-helpers";
import type { ChatPlatformTheme } from "@/lib/social/chat-themes";
import type { ChatStoryConfig } from "@/lib/social/chat-types";

export const CHAT_HEADER_HEIGHT = 112;
export const CHAT_COMPOSER_HEIGHT = 96;

export function drawChatHeaderChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  cfg: ChatStoryConfig,
  theme: ChatPlatformTheme
): void {
  const h = CHAT_HEADER_HEIGHT;
  ctx.save();
  ctx.fillStyle = theme.headerBg;
  ctx.fillRect(0, 0, width, h);

  ctx.strokeStyle = theme.headerBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h - 1);
  ctx.lineTo(width, h - 1);
  ctx.stroke();

  // Back chevron on left
  ctx.strokeStyle = theme.accentHex;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(38, h / 2 - 11);
  ctx.lineTo(26, h / 2);
  ctx.lineTo(38, h / 2 + 11);
  ctx.stroke();

  // Avatar monogram + Contact Name + Subtitle
  const avatarR = 26;
  const avatarCx = 82;
  const avatarCy = h / 2;
  drawAvatarCircle(
    ctx,
    avatarCx,
    avatarCy,
    avatarR,
    cfg.contactName,
    theme.accentHex
  );

  const tx = avatarCx + avatarR + 18;
  ctx.fillStyle = theme.headerInk;
  ctx.font = '700 22px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(cfg.contactName || "Contact", tx, avatarCy - 10);

  ctx.fillStyle = theme.headerMuted;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText(cfg.contactSubtitle || "Active now", tx, avatarCy + 14);

  // Subtle platform pill on top-right
  const tag = theme.shortLabel.toUpperCase();
  ctx.font = '600 11px "JetBrains Mono", monospace';
  const tagW = ctx.measureText(tag).width + 20;
  ctx.fillStyle = theme.composerBg;
  ctx.strokeStyle = theme.headerBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(width - 28 - tagW, h / 2 - 14, tagW, 28, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.headerMuted;
  ctx.textAlign = "center";
  ctx.fillText(tag, width - 28 - tagW / 2, h / 2 + 0.5);
  ctx.restore();
}

export function drawChatComposerChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ChatPlatformTheme
): void {
  const h = CHAT_COMPOSER_HEIGHT;
  const y = height - h;

  ctx.save();
  ctx.fillStyle = theme.headerBg;
  ctx.fillRect(0, y, width, h);

  ctx.strokeStyle = theme.headerBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y + 1);
  ctx.lineTo(width, y + 1);
  ctx.stroke();

  // Input capsule
  const pillX = 28;
  const pillY = y + 22;
  const pillW = width - 56;
  const pillH = 52;

  ctx.fillStyle = theme.composerBg;
  ctx.strokeStyle = theme.composerBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.headerMuted;
  ctx.font = '500 18px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(theme.composerPlaceholder, pillX + 22, pillY + pillH / 2);

  // Send button arrow circle on right end of input
  const sendCx = pillX + pillW - 26;
  const sendCy = pillY + pillH / 2;
  ctx.fillStyle = theme.accentHex;
  ctx.beginPath();
  ctx.arc(sendCx, sendCy, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(sendCx, sendCy + 7);
  ctx.lineTo(sendCx, sendCy - 7);
  ctx.moveTo(sendCx - 5, sendCy - 2);
  ctx.lineTo(sendCx, sendCy - 7);
  ctx.lineTo(sendCx + 5, sendCy - 2);
  ctx.stroke();
  ctx.restore();
}
