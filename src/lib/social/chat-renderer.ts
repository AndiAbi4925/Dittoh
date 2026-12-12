import {
  drawAvatarCircle,
  wrapCanvasLines,
} from "@/lib/social/canvas-helpers";
import {
  CHAT_COMPOSER_HEIGHT,
  CHAT_HEADER_HEIGHT,
  drawChatComposerChrome,
  drawChatHeaderChrome,
} from "@/lib/social/chat-chrome";
import {
  drawChatReactionBadge,
  drawTypingIndicatorBubble,
} from "@/lib/social/chat-elements";
import { CHAT_PLATFORM_THEMES } from "@/lib/social/chat-themes";
import {
  buildChatTimeline,
  evaluateChatTimelineAt,
} from "@/lib/social/chat-timeline";
import {
  computeChatCanvasSize,
  type ChatStoryConfig,
} from "@/lib/social/chat-types";

export interface ChatRenderOptions {
  elapsedMs?: number;
  transparentOverride?: boolean;
}

export function renderChatStoryToCanvas(
  target: HTMLCanvasElement,
  cfg: ChatStoryConfig,
  options: ChatRenderOptions = {}
): void {
  const { width, height } = computeChatCanvasSize(cfg.aspect);
  target.width = width;
  target.height = height;
  const ctx = target.getContext("2d");
  if (!ctx) return;

  const theme = CHAT_PLATFORM_THEMES[cfg.platform];
  const transparent = options.transparentOverride ?? cfg.transparentStage;
  const timeline = buildChatTimeline(cfg);
  const elapsedMs = options.elapsedMs ?? timeline.totalDurationMs;
  const snapshot = evaluateChatTimelineAt(timeline, elapsedMs);

  ctx.clearRect(0, 0, width, height);
  if (!transparent) {
    ctx.fillStyle = theme.canvasBg;
    ctx.fillRect(0, 0, width, height);
  }

  const topSafe = cfg.showHeader && !transparent ? CHAT_HEADER_HEIGHT + 24 : 36;
  const bottomSafe =
    cfg.showComposer && !transparent ? CHAT_COMPOSER_HEIGHT + 28 : 36;
  const viewportH = height - topSafe - bottomSafe;

  const fontSize = Math.round(23 * (cfg.fontScalePct / 100));
  const lineH = Math.round(fontSize * 1.38);
  const padX = 24;
  const padY = 18;
  const marginX = 28;
  const maxBubbleW =
    theme.layoutMode === "stacked-channel"
      ? width - marginX * 2 - 64
      : Math.round(width * 0.74);

  // Measure every visible bubble so we can auto-scroll smoothly when tall
  ctx.font = `500 ${fontSize}px "Inter Tight", sans-serif`;
  const measured = snapshot.visibleTurns.map((vt) => {
    const lines = wrapCanvasLines(
      ctx,
      vt.turn.text || "...",
      maxBubbleW - padX * 2,
      8
    );
    const maxLineW = Math.max(
      70,
      ...lines.map((l) => ctx.measureText(l).width)
    );
    const bw =
      theme.layoutMode === "stacked-channel"
        ? maxBubbleW
        : Math.min(maxBubbleW, Math.round(maxLineW + padX * 2));
    const extraHeader = theme.layoutMode === "stacked-channel" ? 26 : 0;
    const bh = padY * 2 + lines.length * lineH + extraHeader;
    const reactionPad = vt.showReaction ? 18 : 0;
    return { vt, lines, bw, bh, rowHeight: bh + 20 + reactionPad };
  });

  const typingRowH = snapshot.showTypingBubble ? 62 : 0;
  const contentH =
    measured.reduce((acc, item) => acc + item.rowHeight, 0) + typingRowH;
  const scrollOffsetY = Math.max(0, contentH - viewportH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topSafe - 8, width, viewportH + 16);
  ctx.clip();

  let cursorY = topSafe - scrollOffsetY;

  for (const item of measured) {
    const { vt, lines, bw, bh } = item;
    const isMe = vt.turn.sender === "me";
    const t = vt.enterProgress01;
    const eased =
      t >= 1 ? 1 : 1 - Math.exp(-t * 6.5) * Math.cos(t * Math.PI * 1.8);
    const popScale = 0.86 + 0.14 * eased;
    const slideY = (1 - eased) * 26;

    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 2.4);

    if (theme.layoutMode === "stacked-channel") {
      const bx = marginX + 56;
      const by = cursorY + slideY;

      drawAvatarCircle(
        ctx,
        marginX + 20,
        by + 24,
        20,
        isMe ? "You" : cfg.contactName,
        isMe ? "#2d7a4f" : theme.accentHex
      );

      ctx.fillStyle = isMe ? theme.meBubbleBg : theme.themBubbleBg;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, Math.min(14, cfg.bubbleRadiusPx));
      ctx.fill();

      ctx.fillStyle = isMe ? "#52b77d" : theme.accentHex;
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        isMe ? "YOU" : (cfg.contactName || "TEAM").toUpperCase(),
        bx + padX,
        by + 22
      );

      ctx.fillStyle = isMe ? theme.meBubbleInk : theme.themBubbleInk;
      ctx.font = `500 ${fontSize}px "Inter Tight", sans-serif`;
      ctx.textBaseline = "alphabetic";
      lines.forEach((line, idx) => {
        ctx.fillText(line, bx + padX, by + 48 + fontSize * 0.8 + idx * lineH);
      });

      if (vt.showReaction) {
        drawChatReactionBadge(
          ctx,
          bx + padX,
          by + bh - 10,
          vt.turn.reaction,
          transparent ? "rgba(0,0,0,0)" : theme.canvasBg
        );
      }
    } else {
      const bx = isMe ? width - marginX - bw : marginX;
      const by = cursorY + slideY;
      const pivotX = isMe ? bx + bw : bx;
      const pivotY = by + bh;

      ctx.translate(pivotX, pivotY);
      ctx.scale(popScale, popScale);
      ctx.translate(-pivotX, -pivotY);

      ctx.fillStyle = isMe ? theme.meBubbleBg : theme.themBubbleBg;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, cfg.bubbleRadiusPx);
      ctx.fill();

      ctx.fillStyle = isMe ? theme.meBubbleInk : theme.themBubbleInk;
      ctx.font = `500 ${fontSize}px "Inter Tight", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      lines.forEach((line, idx) => {
        ctx.fillText(
          line,
          bx + padX,
          by + padY + Math.round(fontSize * 0.86) + idx * lineH
        );
      });

      if (vt.showReaction) {
        const badgeX = isMe ? bx + 12 : bx + bw - 54;
        drawChatReactionBadge(
          ctx,
          badgeX,
          by + bh - 10,
          vt.turn.reaction,
          transparent ? "rgba(0,0,0,0)" : theme.canvasBg
        );
      }
    }

    ctx.restore();
    cursorY += item.rowHeight;
  }

  if (snapshot.showTypingBubble) {
    drawTypingIndicatorBubble(
      ctx,
      theme.layoutMode === "stacked-channel" ? marginX + 56 : marginX,
      cursorY,
      theme.themBubbleBg,
      theme.headerMuted,
      snapshot.typingPhase01
    );
  }

  ctx.restore();

  if (!transparent && cfg.showHeader) {
    drawChatHeaderChrome(ctx, width, cfg, theme);
  }
  if (!transparent && cfg.showComposer) {
    drawChatComposerChrome(ctx, width, height, theme);
  }
}
