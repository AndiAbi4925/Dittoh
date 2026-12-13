import { describe, expect, it } from "vitest";
import { getChartPresetById } from "@/lib/design/chart-presets";
import { getMockupPresetById } from "@/lib/design/mockup-presets";
import { getQrPresetById } from "@/lib/design/qr-presets";
import { getStickerPresetById } from "@/lib/image/sticker-presets";
import { getPrintFxPresetById } from "@/lib/media/halftone-presets";
import { getChatPresetById } from "@/lib/social/chat-presets";
import { getSocialPresetById } from "@/lib/social/social-presets";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";
import { getBannerVisualPresetById } from "@/lib/text/banner-visual-presets";
import { getToolById } from "@/lib/tools/registry";

describe("Creator Templates Gallery catalog integrity", () => {
  it("resolves every single one of the 24 recipes to a live studio and valid target preset", () => {
    expect(TEMPLATE_CATALOG.length).toBe(24);
    const ids = new Set(TEMPLATE_CATALOG.map((r) => r.id));
    expect(ids.size).toBe(24);

    for (const recipe of TEMPLATE_CATALOG) {
      const studio = getToolById(recipe.studioId);
      expect(studio, `Missing studio ${recipe.studioId}`).toBeDefined();
      expect(studio?.status).toBe("live");
      expect(recipe.baseHref).toBe(studio?.href);

      let foundPreset: unknown = undefined;
      switch (recipe.studioId) {
        case "social-mockups":
          foundPreset = getSocialPresetById(recipe.presetId);
          break;
        case "social-chat":
          foundPreset = getChatPresetById(recipe.presetId);
          break;
        case "image-sticker":
          foundPreset = getStickerPresetById(recipe.presetId);
          break;
        case "design-charts":
          foundPreset = getChartPresetById(recipe.presetId);
          break;
        case "design-mockup":
          foundPreset = getMockupPresetById(recipe.presetId);
          break;
        case "image-halftone":
          foundPreset = getPrintFxPresetById(recipe.presetId);
          break;
        case "design-assets":
          foundPreset = getQrPresetById(recipe.presetId);
          break;
        case "ascii-text":
          foundPreset = getBannerVisualPresetById(recipe.presetId);
          break;
      }
      expect(
        foundPreset,
        `Recipe ${recipe.id} points to missing preset "${recipe.presetId}" in ${recipe.studioId}`
      ).toBeDefined();
    }
  });
});
