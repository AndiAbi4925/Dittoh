import { describe, expect, it } from "vitest";
import {
  DEFAULT_SOCIAL_MOCKUP_CONFIG,
  SOCIAL_THEME_PALETTES,
  sanitizeSocialMockupConfig,
} from "@/lib/social/mockup-types";

describe("Social Mockups & iOS Widgets Lab engine", () => {
  it("sanitizes numeric bounds, star scores, and text lengths cleanly", () => {
    expect(Object.keys(SOCIAL_THEME_PALETTES)).toHaveLength(4);

    const clean = sanitizeSocialMockupConfig({
      cornerRadius: 120,
      shadowDepth: -10,
      scalePct: 240,
      tiltDeg: 99,
      ratingScore: 9,
      displayName: "A".repeat(80),
      postBody: "B".repeat(500),
    });

    expect(clean.cornerRadius).toBe(44);
    expect(clean.shadowDepth).toBe(0);
    expect(clean.scalePct).toBe(118);
    expect(clean.tiltDeg).toBe(14);
    expect(clean.ratingScore).toBe(5);
    expect(clean.displayName.length).toBe(36);
    expect(clean.postBody.length).toBe(260);
    expect(clean.kind).toBe(DEFAULT_SOCIAL_MOCKUP_CONFIG.kind);
  });
});
