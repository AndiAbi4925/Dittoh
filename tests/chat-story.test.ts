import { describe, expect, it } from "vitest";
import {
  CHAT_VISUAL_PRESETS,
  applyChatPreset,
  getChatPresetById,
  resolveInitialChatPreset,
  toChatVisualRailItems,
} from "@/lib/social/chat-presets";
import {
  DEFAULT_CHAT_STORY_CONFIG,
  parseBulkChatScript,
} from "@/lib/social/chat-scripts";
import { CHAT_PLATFORM_LIST } from "@/lib/social/chat-themes";
import {
  buildChatTimeline,
  evaluateChatTimelineAt,
} from "@/lib/social/chat-timeline";
import {
  computeChatCanvasSize,
  sanitizeChatStoryConfig,
} from "@/lib/social/chat-types";

describe("Animated Chat Story Studio engine", () => {
  it("exposes 6 platform themes, aspect canvas dimensions, and bounded config sanitization", () => {
    expect(CHAT_PLATFORM_LIST.length).toBe(6);

    expect(computeChatCanvasSize("9:16")).toEqual({ width: 720, height: 1280 });
    expect(computeChatCanvasSize("4:5")).toEqual({ width: 864, height: 1080 });
    expect(computeChatCanvasSize("1:1")).toEqual({ width: 960, height: 960 });

    const clean = sanitizeChatStoryConfig(
      {
        pacingPct: 999,
        typingDurationMs: 50,
        fontScalePct: 300,
        bubbleRadiusPx: 2,
        contactName: "X".repeat(60),
      },
      DEFAULT_CHAT_STORY_CONFIG
    );

    expect(clean.pacingPct).toBe(180);
    expect(clean.typingDurationMs).toBe(250);
    expect(clean.fontScalePct).toBe(130);
    expect(clean.bubbleRadiusPx).toBe(10);
    expect(clean.contactName.length).toBe(28);
  });

  it("schedules deterministic typing indicator windows and sequential message arrivals", () => {
    const timeline = buildChatTimeline(DEFAULT_CHAT_STORY_CONFIG);
    expect(timeline.items.length).toBe(DEFAULT_CHAT_STORY_CONFIG.turns.length);
    expect(timeline.totalDurationMs).toBeGreaterThan(2500);

    // First message is incoming ('them'), so typing bubble appears before appearMs
    const first = timeline.items[0]!;
    expect(first.typingEndMs).toBeGreaterThan(first.typingStartMs);

    const duringTyping = evaluateChatTimelineAt(
      timeline,
      first.typingStartMs + 100
    );
    expect(duringTyping.showTypingBubble).toBe(true);
    expect(duringTyping.visibleTurns.length).toBe(0);

    const atEnd = evaluateChatTimelineAt(timeline, timeline.totalDurationMs);
    expect(atEnd.showTypingBubble).toBe(false);
    expect(atEnd.visibleTurns.length).toBe(
      DEFAULT_CHAT_STORY_CONFIG.turns.length
    );
    expect(atEnd.visibleTurns[1]?.showReaction).toBe(true);
  });

  it("parses bulk THEM/ME dialogue scripts and exposes 10 unique visual presets", () => {
    const parsed = parseBulkChatScript(
      "THEM: Ready to ship?\nME: Already pushed to main.\nPlain line alternates"
    );
    expect(parsed.length).toBe(3);
    expect(parsed[0]?.sender).toBe("them");
    expect(parsed[1]?.sender).toBe("me");
    expect(parsed[2]?.sender).toBe("them");

    expect(CHAT_VISUAL_PRESETS.length).toBe(10);
    expect(new Set(CHAT_VISUAL_PRESETS.map((p) => p.id)).size).toBe(10);
    expect(toChatVisualRailItems().length).toBe(10);

    const discord = getChatPresetById("discord-dev-log");
    expect(discord).toBeDefined();
    const applied = applyChatPreset(DEFAULT_CHAT_STORY_CONFIG, discord!);
    expect(applied.platform).toBe("discord-dark");
    expect(applied.aspect).toBe("4:5");

    expect(resolveInitialChatPreset("whatsapp-story").id).toBe("whatsapp-story");
    expect(resolveInitialChatPreset("missing").id).toBe(
      CHAT_VISUAL_PRESETS[0]!.id
    );
  });
});
