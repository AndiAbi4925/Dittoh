import type { ChatPlatformId } from "@/lib/social/chat-types";

export interface ChatPlatformTheme {
  id: ChatPlatformId;
  label: string;
  shortLabel: string;
  canvasBg: string;
  headerBg: string;
  headerBorder: string;
  headerInk: string;
  headerMuted: string;
  meBubbleBg: string;
  meBubbleInk: string;
  themBubbleBg: string;
  themBubbleInk: string;
  composerBg: string;
  composerBorder: string;
  composerPlaceholder: string;
  accentHex: string;
  layoutMode: "bubbles" | "stacked-channel";
}

export const CHAT_PLATFORM_THEMES: Record<ChatPlatformId, ChatPlatformTheme> = {
  "imessage-dark": {
    id: "imessage-dark",
    label: "iMessage Dark",
    shortLabel: "iMsg Dark",
    canvasBg: "#0e0e10",
    headerBg: "#18181b",
    headerBorder: "#27272a",
    headerInk: "#f8fafc",
    headerMuted: "#94a3b8",
    meBubbleBg: "#2563eb",
    meBubbleInk: "#ffffff",
    themBubbleBg: "#27272a",
    themBubbleInk: "#f4f4f5",
    composerBg: "#18181b",
    composerBorder: "#3f3f46",
    composerPlaceholder: "iMessage",
    accentHex: "#2563eb",
    layoutMode: "bubbles",
  },
  "imessage-light": {
    id: "imessage-light",
    label: "iMessage Warm Light",
    shortLabel: "iMsg Light",
    canvasBg: "#f7f2ea",
    headerBg: "#fbf8f3",
    headerBorder: "#d8cfbf",
    headerInk: "#1f1a14",
    headerMuted: "#665d52",
    meBubbleBg: "#2b7cd3",
    meBubbleInk: "#ffffff",
    themBubbleBg: "#e9e2d6",
    themBubbleInk: "#1f1a14",
    composerBg: "#fbf8f3",
    composerBorder: "#d8cfbf",
    composerPlaceholder: "iMessage",
    accentHex: "#2b7cd3",
    layoutMode: "bubbles",
  },
  "whatsapp-dark": {
    id: "whatsapp-dark",
    label: "WhatsApp Dark",
    shortLabel: "WhatsApp",
    canvasBg: "#0b141a",
    headerBg: "#1f2c34",
    headerBorder: "#2a3942",
    headerInk: "#e9edef",
    headerMuted: "#8696a0",
    meBubbleBg: "#005c4b",
    meBubbleInk: "#e9edef",
    themBubbleBg: "#202c33",
    themBubbleInk: "#e9edef",
    composerBg: "#1f2c34",
    composerBorder: "#2a3942",
    composerPlaceholder: "Message",
    accentHex: "#25d366",
    layoutMode: "bubbles",
  },
  "instagram-dm": {
    id: "instagram-dm",
    label: "Instagram DM",
    shortLabel: "IG DM",
    canvasBg: "#121214",
    headerBg: "#18181c",
    headerBorder: "#2b2b33",
    headerInk: "#fafafa",
    headerMuted: "#a1a1aa",
    meBubbleBg: "#7c3aed",
    meBubbleInk: "#ffffff",
    themBubbleBg: "#26262b",
    themBubbleInk: "#f4f4f5",
    composerBg: "#1d1d22",
    composerBorder: "#32323c",
    composerPlaceholder: "Message...",
    accentHex: "#a855f7",
    layoutMode: "bubbles",
  },
  "discord-dark": {
    id: "discord-dark",
    label: "Discord Channel",
    shortLabel: "Discord",
    canvasBg: "#2b2d31",
    headerBg: "#232428",
    headerBorder: "#1e1f22",
    headerInk: "#f2f3f5",
    headerMuted: "#949ba4",
    meBubbleBg: "#383a40",
    meBubbleInk: "#f2f3f5",
    themBubbleBg: "#313338",
    themBubbleInk: "#dbdee1",
    composerBg: "#383a40",
    composerBorder: "#4e5058",
    composerPlaceholder: "Message #launch-notes",
    accentHex: "#5865f2",
    layoutMode: "stacked-channel",
  },
  "x-direct": {
    id: "x-direct",
    label: "X Direct",
    shortLabel: "X DM",
    canvasBg: "#000000",
    headerBg: "#0a0a0a",
    headerBorder: "#262626",
    headerInk: "#f5f5f5",
    headerMuted: "#737373",
    meBubbleBg: "#1d9bf0",
    meBubbleInk: "#ffffff",
    themBubbleBg: "#202327",
    themBubbleInk: "#f5f5f5",
    composerBg: "#16181c",
    composerBorder: "#2f3336",
    composerPlaceholder: "Start a new message",
    accentHex: "#1d9bf0",
    layoutMode: "bubbles",
  },
};

export const CHAT_PLATFORM_LIST: readonly ChatPlatformTheme[] = Object.values(
  CHAT_PLATFORM_THEMES
);
