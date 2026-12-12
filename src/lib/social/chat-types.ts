export type ChatPlatformId =
  | "imessage-dark"
  | "imessage-light"
  | "whatsapp-dark"
  | "instagram-dm"
  | "discord-dark"
  | "x-direct";

export type ChatSenderRole = "them" | "me";

export type ChatReactionId = "none" | "heart" | "like" | "fire" | "100" | "haha";

export type ChatAspectId = "9:16" | "4:5" | "1:1";

export interface ChatTurn {
  id: string;
  sender: ChatSenderRole;
  text: string;
  reaction: ChatReactionId;
  delaySec: number;
  timestamp?: string;
}

export interface ChatStoryConfig {
  platform: ChatPlatformId;
  aspect: ChatAspectId;
  contactName: string;
  contactSubtitle: string;
  showHeader: boolean;
  showComposer: boolean;
  showTypingIndicator: boolean;
  transparentStage: boolean;
  pacingPct: number;
  typingDurationMs: number;
  fontScalePct: number;
  bubbleRadiusPx: number;
  turns: ChatTurn[];
}

export const CHAT_REACTION_OPTIONS: ReadonlyArray<{
  id: ChatReactionId;
  label: string;
  badgeText: string;
  accentHex: string;
}> = [
  { id: "none", label: "None", badgeText: "", accentHex: "#665d52" },
  { id: "heart", label: "Heart", badgeText: "LOVE", accentHex: "#d65530" },
  { id: "like", label: "Up", badgeText: "+1", accentHex: "#2b7cd3" },
  { id: "fire", label: "Hot", badgeText: "HOT", accentHex: "#c98a18" },
  { id: "100", label: "100", badgeText: "100", accentHex: "#2d7a4f" },
  { id: "haha", label: "Haha", badgeText: "HA", accentHex: "#7a4cc2" },
];

export function computeChatCanvasSize(aspect: ChatAspectId): {
  width: number;
  height: number;
} {
  if (aspect === "4:5") {
    return { width: 864, height: 1080 };
  }
  if (aspect === "1:1") {
    return { width: 960, height: 960 };
  }
  return { width: 720, height: 1280 };
}

export function sanitizeChatStoryConfig(
  input: Partial<ChatStoryConfig>,
  fallback: ChatStoryConfig
): ChatStoryConfig {
  const clamp = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;

  const rawTurns = input.turns ?? fallback.turns;
  const turns: ChatTurn[] = rawTurns.slice(0, 16).map((t, idx) => ({
    id: t.id || `turn-${idx + 1}`,
    sender: t.sender === "me" ? "me" : "them",
    text: String(t.text ?? "").slice(0, 200),
    reaction: t.reaction ?? "none",
    delaySec: Number(clamp(t.delaySec ?? 1.1, 0.3, 4.0).toFixed(1)),
    timestamp: t.timestamp ? String(t.timestamp).slice(0, 12) : undefined,
  }));

  return {
    ...fallback,
    ...input,
    contactName: (input.contactName ?? fallback.contactName).slice(0, 28),
    contactSubtitle: (input.contactSubtitle ?? fallback.contactSubtitle).slice(
      0,
      36
    ),
    pacingPct: Math.round(clamp(input.pacingPct ?? fallback.pacingPct, 60, 180)),
    typingDurationMs: Math.round(
      clamp(input.typingDurationMs ?? fallback.typingDurationMs, 250, 1800)
    ),
    fontScalePct: Math.round(
      clamp(input.fontScalePct ?? fallback.fontScalePct, 85, 130)
    ),
    bubbleRadiusPx: Math.round(
      clamp(input.bubbleRadiusPx ?? fallback.bubbleRadiusPx, 10, 32)
    ),
    turns: turns.length > 0 ? turns : fallback.turns,
  };
}
