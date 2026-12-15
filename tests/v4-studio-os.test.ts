import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getLiveTools } from "@/lib/tools/registry";
import {
  getGlyphForTool,
  getStudioChannelGroups,
} from "@/lib/tools/studio-channels";

describe("Dittoh v4.1 Unified Studio OS and Landing Page architecture", () => {
  it("maps every live tool in TOOL_REGISTRY into one of the four OP-1 channel groups", () => {
    const groups = getStudioChannelGroups();
    expect(groups).toHaveLength(4);
    const groupedIds = groups.flatMap((g) => g.tools.map((t) => t.id));
    const liveIds = getLiveTools().map((t) => t.id);

    expect(new Set(groupedIds).size).toBe(liveIds.length);
    for (const id of liveIds) {
      expect(groupedIds).toContain(id);
    }
  });

  it("assigns concise hardware glyphs (1-3 chars) to every live studio", () => {
    for (const tool of getLiveTools()) {
      const glyph = getGlyphForTool(tool);
      expect(glyph.length).toBeGreaterThanOrEqual(1);
      expect(glyph.length).toBeLessThanOrEqual(3);
    }
  });

  it("registers all Phase C creative labs with dedicated OP-1 hardware glyphs", () => {
    const liveById = new Map(getLiveTools().map((t) => [t.id, t]));
    const phaseCLabs: ReadonlyArray<readonly [string, string, string]> = [
      ["image-sticker", "ST", "/studio/image/sticker"],
      ["image-vectorize", "SV", "/studio/image/vectorize"],
      ["audio-audiogram", "AG", "/studio/audio/audiogram"],
      ["pdf-ocr", "OC", "/studio/pdf/ocr"],
      ["social-mockups", "SM", "/studio/social/mockups"],
      ["social-chat", "CH", "/studio/social/chat"],
      ["design-charts", "MC", "/studio/design/charts"],
      ["design-isometric", "IS", "/studio/design/isometric"],
    ];

    for (const [id, expectedGlyph, expectedHref] of phaseCLabs) {
      const tool = liveById.get(id);
      expect(tool, `${id} should be registered as a live studio`).toBeDefined();
      expect(tool?.href).toBe(expectedHref);
      if (tool) {
        expect(getGlyphForTool(tool)).toBe(expectedGlyph);
      }
    }
  });

  it("ships all Phase A Studio OS, Phase C labs, and Templates Gallery modules", () => {
    const expectedFiles = [
      "../src/lib/design/tokens-v4.ts",
      "../src/components/design/StickerRibbon.tsx",
      "../src/components/studio/Op1EncoderDial.tsx",
      "../src/components/studio/Op1EncoderStrip.tsx",
      "../src/components/studio/AnimateReplayPill.tsx",
      "../src/components/studio/BottomExportDock.tsx",
      "../src/components/studio/VisualPresetRail.tsx",
      "../src/components/studio/SuiteSidebar.tsx",
      "../src/components/studio/StudioPlateFrame.tsx",
      "../src/components/studio/SpecSheetExportControl.tsx",
      "../src/components/studio/RecipeShareControl.tsx",
      "../src/lib/tools/recipe-codec.ts",
      "../src/lib/image/batch-zip-export.ts",
      "../src/lib/pwa/storage-inspector.ts",
      "../src/components/pwa/OfflineStorageManager.tsx",
      "../scripts/qa-capture.mjs",
      "../scripts/qa-showcase.mjs",
      "../scripts/storage-audit.mjs",
      "../scripts/package-extension.mjs",
      "../e2e/run-e2e.mjs",
      "../src/lib/tools/extension-bridge.ts",
      "../src/components/ExtensionBridgeListener.tsx",
      "../extension/manifest.json",
      "../docs/LAUNCH_KIT.md",
      "../src/lib/export/spec-sheet-types.ts",
      "../src/lib/export/spec-sheet-layout.ts",
      "../src/lib/export/spec-sheet-pdf.ts",
      "../src/lib/design/colour-spec-plate.ts",
      "../src/lib/pdf/zine-proof-plate.ts",
      "../src/components/home/NoSlopComparisonSection.tsx",
      "../src/components/home/FlagshipSpotlightsSection.tsx",
      "../src/components/home/ArchitecturalStudioGrid.tsx",
      "../src/components/home/LocalManifestoSection.tsx",
      "../src/components/home/TemplatePreviewStrip.tsx",
      "../src/components/home/HeroInstrumentDeck.tsx",
      "../src/components/home/hero-instrument-geometry.ts",
      "../src/components/home/ManifestoEnginePlate.tsx",
      "../src/components/home/manifesto-engine-geometry.ts",
      "../src/components/image/StickerCutterStudio.tsx",
      "../src/components/image/SvgVectorizerStudio.tsx",
      "../src/lib/image/svg-vectorizer.ts",
      "../src/app/studio/image/vectorize/page.tsx",
      "../src/components/audio/AudiogramStudio.tsx",
      "../src/lib/audio/audiogram-engine.ts",
      "../src/app/studio/audio/audiogram/page.tsx",
      "../src/components/pdf/PdfOcrStudio.tsx",
      "../src/lib/pdf/pdf-ocr-engine.ts",
      "../src/app/studio/pdf/ocr/page.tsx",
      "../src/components/social/SocialMockupsStudio.tsx",
      "../src/components/social/ChatStoryStudio.tsx",
      "../src/components/design/MotionChartsStudio.tsx",
      "../src/components/design/IsometricDiagramStudio.tsx",
      "../src/app/studio/design/isometric/page.tsx",
      "../src/components/templates/TemplatesGalleryClient.tsx",
      "../src/app/templates/page.tsx",
      "../src/lib/iso/index.ts",
      "../src/components/iso/IsoPrimitives.tsx",
      "../src/components/guide/AnatomyGuidePlates.tsx",
    ];
    for (const rel of expectedFiles) {
      const fullPath = path.resolve(import.meta.dirname, rel);
      expect(fs.existsSync(fullPath), `${rel} should exist`).toBe(true);
    }
  });

  it("wires Space Grotesk, Sriracha, Suez One, Tac One, and Inter locally in layout.tsx without external font CDNs", () => {
    const layoutSource = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/app/layout.tsx"),
      "utf8"
    );
    expect(layoutSource).toContain("@fontsource/space-grotesk/400.css");
    expect(layoutSource).toContain("@fontsource/space-grotesk/700.css");
    expect(layoutSource).toContain("@fontsource/sriracha/400.css");
    expect(layoutSource).toContain("@fontsource/suez-one/400.css");
    expect(layoutSource).toContain("@fontsource/tac-one/400.css");
    expect(layoutSource).toContain("@fontsource/inter/400.css");
    expect(layoutSource).not.toContain("fonts.googleapis.com");
  });
});
