import { describe, expect, it } from "vitest";
import {
  clampEncoderValue,
  getChannelSpecForCategory,
  OP1_CHANNELS,
  V4_EXPORT_QUALITIES,
  V4_PALETTE,
  V4_RADII,
  valueToDialAngle,
} from "@/lib/design/tokens-v4";

describe("Dittoh v4.1 OP-1 x Warm Javii x no-slop.ai design tokens", () => {
  it("defines warm paper light mode and espresso dark mode palettes", () => {
    expect(V4_PALETTE.light.paper).toBe("#f7f2ea");
    expect(V4_PALETTE.light.ink).toBe("#1f1a14");
    expect(V4_PALETTE.light.highlight).toBe("#d65530");
    expect(V4_PALETTE.dark.paper).toBe("#1b1815");
    expect(V4_PALETTE.dark.ink).toBe("#f5f1e8");
    expect(V4_PALETTE.dark.highlight).toBe("#e86b42");
  });

  it("exposes all four OP-1 hardware encoder channels with unique codes", () => {
    const channels = Object.values(OP1_CHANNELS);
    expect(channels).toHaveLength(4);
    expect(new Set(channels.map((c) => c.code)).size).toBe(4);
    expect(getChannelSpecForCategory("pdf").id).toBe("blue");
    expect(getChannelSpecForCategory("video").id).toBe("ochre");
    expect(getChannelSpecForCategory("design").id).toBe("green");
    expect(getChannelSpecForCategory("image").id).toBe("orange");
  });

  it("uses restrained Braun/OP-1 radii and unlocked 4K export tiers", () => {
    expect(V4_RADII.controlPx).toBe(6);
    expect(V4_RADII.cardPx).toBe(8);
    expect(V4_RADII.panelPx).toBe(12);
    expect(V4_RADII.artboardPx).toBe(16);
    expect(V4_EXPORT_QUALITIES).toEqual(["HD", "2K", "4K"]);
  });

  it("clamps encoder values and maps them cleanly to -135..+135 deg", () => {
    expect(clampEncoderValue(500, 0, 100, 5)).toBe(100);
    expect(clampEncoderValue(-12, 0, 100, 5)).toBe(0);
    expect(clampEncoderValue(23, 0, 100, 5)).toBe(25);
    expect(valueToDialAngle(0, 0, 100)).toBe(-135);
    expect(valueToDialAngle(50, 0, 100)).toBe(0);
    expect(valueToDialAngle(100, 0, 100)).toBe(135);
  });
});
