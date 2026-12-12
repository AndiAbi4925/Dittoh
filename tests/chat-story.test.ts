import { describe, expect, it } from "vitest";
import { DEFAULT_CHAT_STORY_CONFIG } from "@/lib/social/chat-scripts";
import { CHAT_PLATFORM_LIST } from "@/lib/social/chat-themes";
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
});
