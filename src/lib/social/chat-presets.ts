import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import { DEFAULT_CHAT_STORY_CONFIG } from "@/lib/social/chat-scripts";
import {
  sanitizeChatStoryConfig,
  type ChatStoryConfig,
} from "@/lib/social/chat-types";

export interface ChatVisualPreset {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle: string;
  patch: Partial<ChatStoryConfig>;
}

export const CHAT_VISUAL_PRESETS: readonly ChatVisualPreset[] = [
  {
    id: "imsg-dark-reel",
    label: "iMsg Dark 9:16",
    glyph: "9:16",
    bgHex: "#0e0e10",
    fgHex: "#f8fafc",
    accentHex: "#2563eb",
    subtitle: "Vertical dark-mode iMessage thread built for Reels and TikTok",
    patch: {
      platform: "imessage-dark",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 22,
    },
  },
  {
    id: "imsg-paper-light",
    label: "Warm iMsg",
    glyph: "WARM",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#2b7cd3",
    subtitle: "Warm paper light iMessage conversation for editorial tutorials",
    patch: {
      platform: "imessage-light",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 24,
    },
  },
  {
    id: "whatsapp-story",
    label: "WhatsApp 9:16",
    glyph: "WA",
    bgHex: "#0b141a",
    fgHex: "#e9edef",
    accentHex: "#25d366",
    subtitle: "WhatsApp dark-mode vertical chat replay with typing dots",
    patch: {
      platform: "whatsapp-dark",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 18,
    },
  },
  {
    id: "ig-dm-reel",
    label: "Instagram DM",
    glyph: "IG",
    bgHex: "#121214",
    fgHex: "#fafafa",
    accentHex: "#a855f7",
    subtitle: "Violet accent Instagram DM thread with rounded bubbles",
    patch: {
      platform: "instagram-dm",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 26,
    },
  },
  {
    id: "discord-dev-log",
    label: "Discord Log",
    glyph: "#DEV",
    bgHex: "#2b2d31",
    fgHex: "#f2f3f5",
    accentHex: "#5865f2",
    subtitle: "Stacked Discord channel thread with sender avatars and badges",
    patch: {
      platform: "discord-dark",
      aspect: "4:5",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 12,
    },
  },
  {
    id: "x-dm-minimal",
    label: "X Direct",
    glyph: "XDM",
    bgHex: "#000000",
    fgHex: "#f5f5f5",
    accentHex: "#1d9bf0",
    subtitle: "High-contrast pitch black X Direct message thread",
    patch: {
      platform: "x-direct",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      bubbleRadiusPx: 22,
    },
  },
  {
    id: "transparent-broll",
    label: "Alpha Overlay",
    glyph: "PNG",
    bgHex: "#27231e",
    fgHex: "#fbf8f3",
    accentHex: "#d65530",
    subtitle: "Chromeless transparent bubble stack to layer over video footage",
    patch: {
      platform: "imessage-dark",
      aspect: "9:16",
      showHeader: false,
      showComposer: false,
      transparentStage: true,
      bubbleRadiusPx: 24,
    },
  },
  {
    id: "square-carousel",
    label: "Square 1:1",
    glyph: "1:1",
    bgHex: "#f7f2ea",
    fgHex: "#1f1a14",
    accentHex: "#d65530",
    subtitle: "Square warm-paper thread formatted for LinkedIn and X carousels",
    patch: {
      platform: "imessage-light",
      aspect: "1:1",
      showHeader: true,
      showComposer: false,
      transparentStage: false,
      bubbleRadiusPx: 22,
    },
  },
  {
    id: "fast-hook-4x5",
    label: "Fast 4:5 Cut",
    glyph: "1.4x",
    bgHex: "#141210",
    fgHex: "#f5f1e8",
    accentHex: "#25d366",
    subtitle: "Snappy 140% pacing WhatsApp cut sized for Instagram feed",
    patch: {
      platform: "whatsapp-dark",
      aspect: "4:5",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      pacingPct: 140,
      typingDurationMs: 450,
    },
  },
  {
    id: "slow-storytelling",
    label: "Slow Drama",
    glyph: "0.8x",
    bgHex: "#121214",
    fgHex: "#fafafa",
    accentHex: "#a855f7",
    subtitle: "Deliberate typing suspense with larger typography for narration",
    patch: {
      platform: "instagram-dm",
      aspect: "9:16",
      showHeader: true,
      showComposer: true,
      transparentStage: false,
      pacingPct: 80,
      typingDurationMs: 1200,
      fontScalePct: 112,
    },
  },
];

export function getChatPresetById(id: string): ChatVisualPreset | undefined {
  return CHAT_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function applyChatPreset(
  current: ChatStoryConfig,
  preset: ChatVisualPreset
): ChatStoryConfig {
  return sanitizeChatStoryConfig(
    {
      ...current,
      ...preset.patch,
    },
    DEFAULT_CHAT_STORY_CONFIG
  );
}

export function toChatVisualRailItems(): VisualPresetItem[] {
  return CHAT_VISUAL_PRESETS.map((preset) => ({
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

export function resolveInitialChatPreset(
  queryPreset: string | null | undefined
): ChatVisualPreset {
  if (queryPreset) {
    const matched = getChatPresetById(queryPreset.trim().toLowerCase());
    if (matched) {
      return matched;
    }
  }
  return CHAT_VISUAL_PRESETS[0]!;
}
