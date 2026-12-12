import { wrapCanvasLines } from "@/lib/social/canvas-helpers";
import type {
  SocialMockupConfig,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

export function drawMessageBubbleCard(
  ctx: CanvasRenderingContext2D,
  cfg: SocialMockupConfig,
  palette: SocialSurfacePalette
): void {
  const maxBubbleW = 640;
  const padX = 30;
  const padY = 24;

  ctx.font = '500 26px "Inter Tight", sans-serif';
  const lines = wrapCanvasLines(ctx, cfg.bubbleText, maxBubbleW - padX * 2, 6);
  const longest = Math.max(
    180,
    ...lines.map((line) => ctx.measureText(line).width)
  );
  const w = Math.min(maxBubbleW, Math.round(longest + padX * 2 + 12));
  const lineH = 36;
  const extraFooter = cfg.bubblePlatform === "whatsapp" ? 26 : 0;
  const h = padY * 2 + lines.length * lineH + extraFooter;
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(cfg.cornerRadius, Math.floor(h / 2) - 4);

  const isWhatsApp = cfg.bubblePlatform === "whatsapp";
  let bubbleBg: string;
  let textColor: string;
  if (cfg.bubbleIncoming) {
    bubbleBg = palette.cardBg;
    textColor = palette.ink;
  } else if (isWhatsApp) {
    bubbleBg = "#1c6b48";
    textColor = "#f7f2ea";
  } else {
    bubbleBg = cfg.accentHex === "#d65530" ? "#2b7cd3" : cfg.accentHex;
    textColor = "#ffffff";
  }

  ctx.save();
  if (cfg.shadowDepth > 0) {
    ctx.shadowColor = "rgba(22, 18, 14, 0.22)";
    ctx.shadowBlur = cfg.shadowDepth * 1.25;
    ctx.shadowOffsetY = Math.round(cfg.shadowDepth * 0.4);
  }

  // Main rounded bubble body + directional speech tail
  ctx.fillStyle = bubbleBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  const tailY = y + h - 8;
  ctx.beginPath();
  if (cfg.bubbleIncoming) {
    ctx.moveTo(x + 18, tailY - 22);
    ctx.quadraticCurveTo(x + 4, tailY + 4, x - 16, tailY + 6);
    ctx.quadraticCurveTo(x + 12, tailY + 10, x + 36, tailY - 4);
  } else {
    ctx.moveTo(x + w - 18, tailY - 22);
    ctx.quadraticCurveTo(x + w - 4, tailY + 4, x + w + 16, tailY + 6);
    ctx.quadraticCurveTo(x + w - 12, tailY + 10, x + w - 36, tailY - 4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Message copy
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = '500 26px "Inter Tight", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + padX, y + padY + 26 + idx * lineH);
  });

  if (isWhatsApp) {
    // Timestamp + double checkmarks inside bottom right
    const metaY = y + h - 16;
    ctx.fillStyle = cfg.bubbleIncoming
      ? palette.muted
      : "rgba(247, 242, 234, 0.82)";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const rightAnchor = x + w - padX;
    ctx.fillText(
      cfg.timestamp || "10:42",
      cfg.bubbleIncoming ? rightAnchor : rightAnchor - 26,
      metaY
    );

    if (!cfg.bubbleIncoming) {
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const cx = rightAnchor - 12;
      for (const offset of [0, 6]) {
        ctx.beginPath();
        ctx.moveTo(cx - 6 + offset, metaY);
        ctx.lineTo(cx - 2 + offset, metaY + 4);
        ctx.lineTo(cx + 5 + offset, metaY - 4);
        ctx.stroke();
      }
    }
  } else {
    // iMessage delivery caption below bubble
    ctx.fillStyle = palette.muted;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.textAlign = cfg.bubbleIncoming ? "left" : "right";
    ctx.textBaseline = "top";
    const receipt = `${cfg.bubbleReceipt || "Delivered"} · ${cfg.timestamp || "now"}`;
    ctx.fillText(
      receipt,
      cfg.bubbleIncoming ? x + 10 : x + w - 10,
      y + h + 14
    );
  }
  ctx.restore();
}
