import { describe, expect, it } from "vitest";
import { getAudiogramPresetById } from "@/lib/audio/audiogram-types";
import { getChartPresetById } from "@/lib/design/chart-presets";
import { getIsoPresetById } from "@/lib/design/iso-presets";
import { getMockupPresetById } from "@/lib/design/mockup-presets";
import { getQrPresetById } from "@/lib/design/qr-presets";
import { getStickerPresetById } from "@/lib/image/sticker-presets";
import { getVectorizerPresetById } from "@/lib/image/svg-vectorizer-types";
import { getPrintFxPresetById } from "@/lib/media/halftone-presets";
import { getChatPresetById } from "@/lib/social/chat-presets";
import { getSocialPresetById } from "@/lib/social/social-presets";
import {
  TEMPLATE_CATALOG,
  getFeaturedTemplates,
  getTemplateById,
} from "@/lib/templates/catalog";
import {
  buildTemplateLaunchHref,
  countRecipesByCategory,
  filterTemplateRecipes,
} from "@/lib/templates/template-types";
import { getBannerVisualPresetById } from "@/lib/text/banner-visual-presets";
import { getToolById } from "@/lib/tools/registry";

describe("Creator Templates Gallery catalog integrity", () => {
  it("resolves every single one of the 32 recipes to a live studio and valid target preset", () => {
    expect(TEMPLATE_CATALOG.length).toBe(32);
    const ids = new Set(TEMPLATE_CATALOG.map((r) => r.id));
    expect(ids.size).toBe(32);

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
        case "design-isometric":
          foundPreset = getIsoPresetById(recipe.presetId);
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
        case "image-vectorize":
          foundPreset = getVectorizerPresetById(recipe.presetId);
          break;
        case "audio-audiogram":
          foundPreset = getAudiogramPresetById(recipe.presetId);
          break;
      }
      expect(
        foundPreset,
        `Recipe ${recipe.id} points to missing preset "${recipe.presetId}" in ${recipe.studioId}`
      ).toBeDefined();
    }
  });

  it("counts categories, filters by keyword and animation, and builds clean deep-link URLs", () => {
    const counts = countRecipesByCategory(TEMPLATE_CATALOG);
    expect(counts.all).toBe(32);
    expect(counts.social).toBe(8);
    expect(counts.stickers).toBe(4);
    expect(counts.charts).toBe(4);
    expect(counts.mockups).toBe(8);
    expect(counts.print).toBe(8);

    const postage = filterTemplateRecipes(TEMPLATE_CATALOG, {
      category: "stickers",
      query: "postage",
    });
    expect(postage.length).toBe(1);
    expect(buildTemplateLaunchHref(postage[0]!)).toBe(
      "/studio/image/sticker?preset=vintage-postage"
    );

    const animated = filterTemplateRecipes(TEMPLATE_CATALOG, {
      category: "all",
      query: "",
      onlyAnimated: true,
    });
    expect(animated.length).toBeGreaterThanOrEqual(10);

    expect(getFeaturedTemplates(6).length).toBe(6);
    expect(getTemplateById("tmpl-peak-bar")?.presetId).toBe("paper-highlight");
  });
});
