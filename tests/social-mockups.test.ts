import { describe, expect, it } from "vitest";
import {
  extractInitials,
  wrapTextByMeasure,
} from "@/lib/social/canvas-helpers";
import {
  DEFAULT_SOCIAL_MOCKUP_CONFIG,
  SOCIAL_THEME_PALETTES,
  sanitizeSocialMockupConfig,
} from "@/lib/social/mockup-types";
import { computeSocialMotionTransform } from "@/lib/social/social-renderer";
import {
  SOCIAL_VISUAL_PRESETS,
  applySocialPreset,
  getSocialPresetById,
  resolveInitialSocialPreset,
  toSocialVisualRailItems,
} from "@/lib/social/social-presets";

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

  it("wraps text predictably, builds monograms, and settles spring-pop motion cleanly", () => {
    const lines = wrapTextByMeasure(
      "one two three four five six",
      10,
      (s) => s.length,
      4
    );
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(4);

    expect(extractInitials("Nadia Hartono")).toBe("NH");
    expect(extractInitials("Dittoh")).toBe("DI");
    expect(extractInitials("  ")).toBe("DT");

    const start = computeSocialMotionTransform(0.05, "spring-pop");
    const settled = computeSocialMotionTransform(1, "spring-pop");
    expect(start.scale).toBeLessThan(1);
    expect(settled.scale).toBe(1);
    expect(settled.translateY).toBe(0);
    expect(settled.opacity).toBe(1);

    const floatMid = computeSocialMotionTransform(0.25, "float-tilt");
    expect(floatMid.rotateDeg).toBeGreaterThan(0);
  });

  it("exposes 12 unique presets spanning all 7 overlay card kinds and resolves deep links", () => {
    expect(SOCIAL_VISUAL_PRESETS.length).toBe(12);
    expect(new Set(SOCIAL_VISUAL_PRESETS.map((p) => p.id)).size).toBe(12);
    expect(toSocialVisualRailItems().length).toBe(12);

    const kinds = new Set(SOCIAL_VISUAL_PRESETS.map((p) => p.patch.kind));
    expect(kinds.size).toBe(7);

    const toast = getSocialPresetById("macos-toast");
    expect(toast).toBeDefined();
    const applied = applySocialPreset(DEFAULT_SOCIAL_MOCKUP_CONFIG, toast!);
    expect(applied.kind).toBe("macos-toast");

    expect(resolveInitialSocialPreset("location-pin").id).toBe("location-pin");
    expect(resolveInitialSocialPreset("unknown").id).toBe(
      SOCIAL_VISUAL_PRESETS[0]!.id
    );
  });
});
