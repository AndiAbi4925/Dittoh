import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import {
  sanitizeSocialMockupConfig,
  type SocialMockupConfig,
} from "@/lib/social/mockup-types";

export interface SocialVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  patch: Partial<SocialMockupConfig>;
}

export const SOCIAL_VISUAL_PRESETS: readonly SocialVisualPreset[] = [
  {
    id: "widget-warm-4x2",
    label: "iOS 4x2 KPI",
    glyph: "4x2",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Warm paper wide iOS widget with sparkline bars and delta badge",
    patch: {
      kind: "ios-widget",
      widgetSize: "4x2",
      theme: "warm-paper",
      accentHex: "#d65530",
      cornerRadius: 28,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "widget-oled-2x2",
    label: "OLED 2x2",
    glyph: "2x2",
    bgHex: "#191817",
    fgHex: "#f5f1e8",
    accentHex: "#2d7a4f",
    subtitle: "Compact square dark OLED iOS metric widget",
    patch: {
      kind: "ios-widget",
      widgetSize: "2x2",
      theme: "dark-oled",
      accentHex: "#2d7a4f",
      cornerRadius: 30,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "thread-editorial",
    label: "Thread Paper",
    glyph: "@",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#2b7cd3",
    subtitle: "Clean verified social thread quote card on warm paper",
    patch: {
      kind: "thread-post",
      theme: "warm-paper",
      accentHex: "#2b7cd3",
      cornerRadius: 24,
      motionStyle: "slide-up",
    },
  },
  {
    id: "thread-dark",
    label: "Thread Dark",
    glyph: "TX",
    bgHex: "#191817",
    fgHex: "#f5f1e8",
    accentHex: "#d65530",
    subtitle: "High-contrast dark thread post card for video b-roll overlays",
    patch: {
      kind: "thread-post",
      theme: "dark-oled",
      accentHex: "#d65530",
      cornerRadius: 24,
      motionStyle: "slide-up",
    },
  },
  {
    id: "imessage-blue",
    label: "iMessage",
    glyph: "MSG",
    bgHex: "#2b7cd3",
    fgHex: "#ffffff",
    accentHex: "#2b7cd3",
    subtitle: "Outgoing blue speech bubble with crisp tail and Delivered receipt",
    patch: {
      kind: "message-bubble",
      bubblePlatform: "imessage",
      bubbleIncoming: false,
      theme: "light-glass",
      accentHex: "#2b7cd3",
      cornerRadius: 28,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "whatsapp-green",
    label: "WhatsApp",
    glyph: "WA",
    bgHex: "#1c6b48",
    fgHex: "#f7f2ea",
    accentHex: "#2d7a4f",
    subtitle: "Outgoing forest green bubble with read double-checks",
    patch: {
      kind: "message-bubble",
      bubblePlatform: "whatsapp",
      bubbleIncoming: false,
      theme: "dark-oled",
      accentHex: "#2d7a4f",
      cornerRadius: 22,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "follow-vermillion",
    label: "Follow Pill",
    glyph: "+F",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Floating creator follow CTA badge for YouTube and Reels intros",
    patch: {
      kind: "follow-pill",
      theme: "warm-paper",
      accentHex: "#d65530",
      cornerRadius: 36,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "follow-cobalt",
    label: "Cobalt Follow",
    glyph: "PRO",
    bgHex: "#122238",
    fgHex: "#f0f6ff",
    accentHex: "#2b7cd3",
    subtitle: "Deep cobalt glass follow pill with verified creator badge",
    patch: {
      kind: "follow-pill",
      theme: "cobalt-frost",
      accentHex: "#2b7cd3",
      cornerRadius: 36,
      motionStyle: "float-tilt",
    },
  },
  {
    id: "rating-gold",
    label: "5-Star Quote",
    glyph: "5.0",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#c98a18",
    subtitle: "Five-star testimonial card with verified creator attribution",
    patch: {
      kind: "rating-card",
      theme: "warm-paper",
      accentHex: "#c98a18",
      ratingScore: 5,
      cornerRadius: 26,
      motionStyle: "slide-up",
    },
  },
  {
    id: "rating-dark",
    label: "Dark Review",
    glyph: "REV",
    bgHex: "#191817",
    fgHex: "#f5f1e8",
    accentHex: "#d65530",
    subtitle: "Dark OLED customer review card with gold vector stars",
    patch: {
      kind: "rating-card",
      theme: "dark-oled",
      accentHex: "#d65530",
      ratingScore: 5,
      cornerRadius: 26,
      motionStyle: "spring-pop",
    },
  },
  {
    id: "location-pin",
    label: "Location Pill",
    glyph: "PIN",
    bgHex: "#fbf8f3",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Travel vlog geo-tag capsule with vector map pin and coordinates",
    patch: {
      kind: "location-pill",
      theme: "warm-paper",
      accentHex: "#d65530",
      cornerRadius: 36,
      motionStyle: "float-tilt",
    },
  },
  {
    id: "macos-toast",
    label: "macOS Toast",
    glyph: "OS",
    bgHex: "#ffffff",
    fgHex: "#141414",
    accentHex: "#1f1a14",
    subtitle: "Desktop notification banner for software demo screencasts",
    patch: {
      kind: "macos-toast",
      theme: "light-glass",
      accentHex: "#1f1a14",
      cornerRadius: 24,
      motionStyle: "slide-up",
    },
  },
];

export function getSocialPresetById(
  id: string
): SocialVisualPreset | undefined {
  return SOCIAL_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function applySocialPreset(
  current: SocialMockupConfig,
  preset: SocialVisualPreset
): SocialMockupConfig {
  return sanitizeSocialMockupConfig({
    ...current,
    ...preset.patch,
  });
}

export function toSocialVisualRailItems(): VisualPresetItem[] {
  return SOCIAL_VISUAL_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    glyph: preset.glyph,
    bgHex: preset.bgHex,
    fgHex: preset.fgHex,
    accentHex: preset.accentHex,
    subtitle: preset.subtitle,
    monoGlyph: true,
  }));
}

export function resolveInitialSocialPreset(
  queryPreset: string | null | undefined
): SocialVisualPreset {
  if (queryPreset) {
    const matched = getSocialPresetById(queryPreset.trim().toLowerCase());
    if (matched) {
      return matched;
    }
  }
  return SOCIAL_VISUAL_PRESETS[0]!;
}
