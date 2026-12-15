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

describe("Dittoh v4.2 Anodized Aluminum x Free-Style Sticker design tokens", () => {
  it("defines Anodized Aluminum light mode and Dark Matte Field dark mode palettes", () => {
    expect(V4_PALETTE.light.paper).toBe("#ecebe6");
    expect(V4_PALETTE.light.ink).toBe("#18191b");
    expect(V4_PALETTE.light.highlight).toBe("#ff5722");
    expect(V4_PALETTE.dark.paper).toBe("#121214");
    expect(V4_PALETTE.dark.ink).toBe("#f5f4f0");
    expect(V4_PALETTE.dark.highlight).toBe("#ff5722");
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

  it("enforces sharp 0px-4px non-pill radii and unlocked 4K export tiers", () => {
    expect(V4_RADII.stickerPx).toBe(0);
    expect(V4_RADII.controlPx).toBe(2);
    expect(V4_RADII.cardPx).toBe(4);
    expect(V4_RADII.panelPx).toBe(4);
    expect(V4_RADII.artboardPx).toBe(4);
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
