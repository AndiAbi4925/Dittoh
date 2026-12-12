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

  it("ships all Phase A Studio OS and no-slop.ai landing modules", () => {
    const expectedFiles = [
      "../src/lib/design/tokens-v4.ts",
      "../src/components/studio/Op1EncoderDial.tsx",
      "../src/components/studio/Op1EncoderStrip.tsx",
      "../src/components/studio/AnimateReplayPill.tsx",
      "../src/components/studio/BottomExportDock.tsx",
      "../src/components/studio/VisualPresetRail.tsx",
      "../src/components/studio/SuiteSidebar.tsx",
      "../src/components/home/NoSlopComparisonSection.tsx",
      "../src/components/home/FlagshipSpotlightsSection.tsx",
      "../src/components/home/ArchitecturalStudioGrid.tsx",
      "../src/components/home/LocalManifestoSection.tsx",
    ];
    for (const rel of expectedFiles) {
      const fullPath = path.resolve(import.meta.dirname, rel);
      expect(fs.existsSync(fullPath), `${rel} should exist`).toBe(true);
    }
  });

  it("wires Fraunces and Inter Tight locally in layout.tsx without external font CDNs", () => {
    const layoutSource = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/app/layout.tsx"),
      "utf8"
    );
    expect(layoutSource).toContain("@fontsource/fraunces/300.css");
    expect(layoutSource).toContain("@fontsource/fraunces/300-italic.css");
    expect(layoutSource).toContain("@fontsource/inter-tight/400.css");
    expect(layoutSource).not.toContain("fonts.googleapis.com");
  });
});
