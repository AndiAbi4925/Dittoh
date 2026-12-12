export type SocialCardKind =
  | "ios-widget"
  | "thread-post"
  | "message-bubble"
  | "follow-pill"
  | "rating-card"
  | "location-pill"
  | "macos-toast";

export type SocialSurfaceTheme =
  | "light-glass"
  | "dark-oled"
  | "warm-paper"
  | "cobalt-frost";

export type SocialBackdropMode = "checker" | "paper" | "gradient" | "dark";
export type SocialMotionStyle = "spring-pop" | "slide-up" | "float-tilt";
export type WidgetSizeMode = "2x2" | "4x2";
export type BubblePlatform = "imessage" | "whatsapp";

export interface SocialMockupConfig {
  kind: SocialCardKind;
  theme: SocialSurfaceTheme;
  backdrop: SocialBackdropMode;
  motionStyle: SocialMotionStyle;
  accentHex: string;
  cornerRadius: number;
  shadowDepth: number;
  scalePct: number;
  tiltDeg: number;

  // Shared identity fields
  displayName: string;
  handle: string;
  verified: boolean;
  timestamp: string;

  // iOS Widget fields
  widgetSize: WidgetSizeMode;
  widgetAppLabel: string;
  widgetMetric: string;
  widgetDelta: string;
  widgetCaption: string;

  // Thread post fields
  postBody: string;
  replyCount: string;
  repostCount: string;
  likeCount: string;

  // Message bubble fields
  bubblePlatform: BubblePlatform;
  bubbleIncoming: boolean;
  bubbleText: string;
  bubbleReceipt: string;

  // Follow pill fields
  followerCount: string;
  followCta: string;

  // Rating card fields
  ratingScore: number;
  ratingQuote: string;
  ratingSource: string;

  // Location pill fields
  locationTitle: string;
  locationMeta: string;

  // macOS notification toast fields
  toastApp: string;
  toastTitle: string;
  toastBody: string;
}

export const DEFAULT_SOCIAL_MOCKUP_CONFIG: SocialMockupConfig = {
  kind: "ios-widget",
  theme: "warm-paper",
  backdrop: "gradient",
  motionStyle: "spring-pop",
  accentHex: "#d65530",
  cornerRadius: 28,
  shadowDepth: 28,
  scalePct: 100,
  tiltDeg: 0,

  displayName: "Nadia Hartono",
  handle: "@nadia.builds",
  verified: true,
  timestamp: "2m ago",

  widgetSize: "4x2",
  widgetAppLabel: "DITTOH STUDIO",
  widgetMetric: "14,820",
  widgetDelta: "+24.8%",
  widgetCaption: "Local exports shipped this week",

  postBody:
    "Switched our entire video caption and sticker workflow to local browser tools. Zero cloud wait times, 4K PNGs straight to clipboard.",
  replyCount: "48",
  repostCount: "192",
  likeCount: "1.4K",

  bubblePlatform: "imessage",
  bubbleIncoming: false,
  bubbleText:
    "Just dropped the final 4K overlay pack. Everything rendered locally in 3 seconds.",
  bubbleReceipt: "Delivered",

  followerCount: "48.2K followers",
  followCta: "Follow",

  ratingScore: 5,
  ratingQuote:
    "Cleanest motion overlays we have used for Reels and launch demos. Exports crisp transparent PNGs every time.",
  ratingSource: "Verified Creator",

  locationTitle: "Shibuya Crossing",
  locationMeta: "Tokyo, JP · 35.6595 N",

  toastApp: "Dittoh",
  toastTitle: "Export Complete",
  toastBody: "launch-overlay-4k.png saved to Downloads",
};

export interface SocialSurfacePalette {
  cardBg: string;
  cardBorder: string;
  ink: string;
  muted: string;
  subtle: string;
  badgeBg: string;
}

export const SOCIAL_THEME_PALETTES: Record<
  SocialSurfaceTheme,
  SocialSurfacePalette
> = {
  "warm-paper": {
    cardBg: "#fbf8f3",
    cardBorder: "#d8cfbf",
    ink: "#1f1a14",
    muted: "#665d52",
    subtle: "#ece4d7",
    badgeBg: "#f2ece2",
  },
  "light-glass": {
    cardBg: "rgba(255, 255, 255, 0.94)",
    cardBorder: "rgba(31, 26, 20, 0.12)",
    ink: "#141414",
    muted: "#61646c",
    subtle: "#f0f2f5",
    badgeBg: "#f5f6f8",
  },
  "dark-oled": {
    cardBg: "#191817",
    cardBorder: "#34302c",
    ink: "#f5f1e8",
    muted: "#a59c90",
    subtle: "#282420",
    badgeBg: "#2e2924",
  },
  "cobalt-frost": {
    cardBg: "#122238",
    cardBorder: "#29466e",
    ink: "#f0f6ff",
    muted: "#9db8db",
    subtle: "#1c3352",
    badgeBg: "#1b365d",
  },
};

export const SOCIAL_ACCENT_SWATCHES: readonly string[] = [
  "#d65530",
  "#2b7cd3",
  "#2d7a4f",
  "#c98a18",
  "#1f1a14",
  "#7a4cc2",
];

export function sanitizeSocialMockupConfig(
  input: Partial<SocialMockupConfig>
): SocialMockupConfig {
  const clamp = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;

  return {
    ...DEFAULT_SOCIAL_MOCKUP_CONFIG,
    ...input,
    cornerRadius: Math.round(
      clamp(
        input.cornerRadius ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.cornerRadius,
        8,
        44
      )
    ),
    shadowDepth: Math.round(
      clamp(
        input.shadowDepth ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.shadowDepth,
        0,
        60
      )
    ),
    scalePct: Math.round(
      clamp(input.scalePct ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.scalePct, 75, 118)
    ),
    tiltDeg: Math.round(
      clamp(input.tiltDeg ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.tiltDeg, -14, 14)
    ),
    ratingScore: Math.round(
      clamp(input.ratingScore ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.ratingScore, 1, 5)
    ),
    displayName: (
      input.displayName ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.displayName
    ).slice(0, 36),
    handle: (input.handle ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.handle).slice(0, 28),
    postBody: (input.postBody ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.postBody).slice(
      0,
      260
    ),
    bubbleText: (
      input.bubbleText ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.bubbleText
    ).slice(0, 220),
    ratingQuote: (
      input.ratingQuote ?? DEFAULT_SOCIAL_MOCKUP_CONFIG.ratingQuote
    ).slice(0, 220),
  };
}
