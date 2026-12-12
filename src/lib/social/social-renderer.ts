import { drawSocialBackdrop } from "@/lib/social/canvas-helpers";
import {
  SOCIAL_THEME_PALETTES,
  sanitizeSocialMockupConfig,
  type SocialMockupConfig,
  type SocialMotionStyle,
} from "@/lib/social/mockup-types";
import {
  drawMacosToastCard,
  drawRatingCard,
} from "@/lib/social/render-cards";
import { drawIosWidgetCard } from "@/lib/social/render-ios-widget";
import { drawMessageBubbleCard } from "@/lib/social/render-message-bubble";
import {
  drawFollowPillCard,
  drawLocationPillCard,
} from "@/lib/social/render-pills";
import { drawThreadPostCard } from "@/lib/social/render-thread-card";

export interface SocialMotionTransform {
  scale: number;
  translateY: number;
  rotateDeg: number;
  opacity: number;
}

export function computeSocialMotionTransform(
  phase01: number,
  style: SocialMotionStyle
): SocialMotionTransform {
  const t = Math.max(0, Math.min(1, phase01));
  if (t >= 0.999) {
    return { scale: 1, translateY: 0, rotateDeg: 0, opacity: 1 };
  }

  if (style === "spring-pop") {
    const enter = Math.min(1, t / 0.55);
    const overshoot =
      1 - Math.exp(-enter * 7.2) * Math.cos(enter * Math.PI * 2.6);
    const scale = 0.72 + 0.28 * overshoot;
    const translateY = (1 - overshoot) * 44;
    const opacity = Math.min(1, t / 0.16);
    return { scale, translateY, rotateDeg: 0, opacity };
  }

  if (style === "slide-up") {
    const eased = 1 - Math.pow(1 - Math.min(1, t / 0.45), 3);
    return {
      scale: 0.96 + 0.04 * eased,
      translateY: (1 - eased) * 76,
      rotateDeg: 0,
      opacity: Math.min(1, t / 0.22),
    };
  }

  // float-tilt gentle pendulum drift
  const wave = Math.sin(t * Math.PI * 2);
  return {
    scale: 1 + wave * 0.015,
    translateY: wave * 12,
    rotateDeg: wave * 2.2,
    opacity: 1,
  };
}

export interface SocialRenderOptions {
  includeBackdrop?: boolean;
  outputWidthPx?: number;
  outputHeightPx?: number;
  animationPhase01?: number;
  avatarCanvas?: HTMLCanvasElement | null;
}

export function renderSocialMockupToCanvas(
  target: HTMLCanvasElement,
  rawConfig: SocialMockupConfig,
  options: SocialRenderOptions = {}
): void {
  const cfg = sanitizeSocialMockupConfig(rawConfig);
  const w = Math.max(480, Math.min(2048, options.outputWidthPx ?? 1080));
  const h = Math.max(360, Math.min(2048, options.outputHeightPx ?? 720));

  target.width = w;
  target.height = h;
  const ctx = target.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  if (options.includeBackdrop) {
    drawSocialBackdrop(ctx, w, h, cfg.backdrop, cfg.accentHex);
  }

  const palette = SOCIAL_THEME_PALETTES[cfg.theme];
  const phase01 = options.animationPhase01 ?? 1;
  const motion = computeSocialMotionTransform(phase01, cfg.motionStyle);
  const baseScale = (w / 1080) * (cfg.scalePct / 100);

  ctx.save();
  ctx.globalAlpha = motion.opacity;
  ctx.translate(w / 2, h / 2 + motion.translateY * (w / 1080));
  ctx.rotate(((cfg.tiltDeg + motion.rotateDeg) * Math.PI) / 180);
  ctx.scale(baseScale * motion.scale, baseScale * motion.scale);

  switch (cfg.kind) {
    case "ios-widget":
      drawIosWidgetCard(ctx, cfg, palette, phase01);
      break;
    case "thread-post":
      drawThreadPostCard(ctx, cfg, palette, options.avatarCanvas);
      break;
    case "message-bubble":
      drawMessageBubbleCard(ctx, cfg, palette);
      break;
    case "follow-pill":
      drawFollowPillCard(ctx, cfg, palette, options.avatarCanvas);
      break;
    case "rating-card":
      drawRatingCard(ctx, cfg, palette, options.avatarCanvas);
      break;
    case "location-pill":
      drawLocationPillCard(ctx, cfg, palette);
      break;
    case "macos-toast":
      drawMacosToastCard(ctx, cfg, palette);
      break;
  }

  ctx.restore();
}
