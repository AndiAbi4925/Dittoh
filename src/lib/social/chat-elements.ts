import {
  CHAT_REACTION_OPTIONS,
  type ChatReactionId,
} from "@/lib/social/chat-types";

export function drawChatReactionBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  reaction: ChatReactionId,
  canvasBg: string
): void {
  if (reaction === "none") return;
  const spec = CHAT_REACTION_OPTIONS.find((r) => r.id === reaction);
  if (!spec || !spec.badgeText) return;

  ctx.save();
  ctx.font = '700 12px "JetBrains Mono", monospace';
  const textW = ctx.measureText(spec.badgeText).width;
  const w = Math.max(38, Math.round(textW + 18));
  const h = 24;

  // Outer halo matching stage background so pill separates cleanly from bubble edge
  ctx.fillStyle = canvasBg;
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, (h + 4) / 2);
  ctx.fill();

  ctx.fillStyle = spec.accentHex;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();

  ctx.fillStyle = "#fbf8f3";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.badgeText, x + w / 2, y + h / 2 + 0.5);
  ctx.restore();
}

export function drawTypingIndicatorBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bubbleBg: string,
  dotHex: string,
  phase01: number
): void {
  const w = 88;
  const h = 44;

  ctx.save();
  ctx.fillStyle = bubbleBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();

  for (let i = 0; i < 3; i += 1) {
    const wave = Math.sin(phase01 * Math.PI * 4 - i * 0.9);
    const bounceY = Math.min(0, wave * 5.5);
    const alpha = 0.45 + 0.55 * Math.max(0, (wave + 1) / 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = dotHex;
    ctx.beginPath();
    ctx.arc(x + 25 + i * 19, y + h / 2 + bounceY, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
