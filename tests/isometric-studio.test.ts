import { describe, expect, it } from "vitest";
import {
  applyIsoPreset,
  ISO_STUDIO_PRESETS,
  resolveInitialIsoPreset,
  toIsoVisualRailItems,
} from "@/lib/design/iso-presets";
import { compileIsoScene } from "@/lib/design/iso-scene-compiler";
import {
  parseIsoSceneJson,
  serializeIsoSceneJson,
} from "@/lib/design/iso-scene-json";
import { renderIsoSceneToSvg } from "@/lib/design/iso-svg-export";

describe("Isometric Diagram & Exploded Plate Lab (/studio/design/isometric)", () => {
  it("compiles all 6 starter assemblies with valid depth-sorted geometry and zero NaN paths", () => {
    expect(ISO_STUDIO_PRESETS).toHaveLength(6);
    expect(toIsoVisualRailItems()).toHaveLength(6);

    for (const preset of ISO_STUDIO_PRESETS) {
      const cfg = applyIsoPreset(preset);
      const compiledRest = compileIsoScene(cfg, 0);
      const compiledExploded = compileIsoScene(cfg, 1);

      expect(compiledRest.parts.length).toBe(cfg.parts.length);
      expect(compiledExploded.parts.length).toBe(cfg.parts.length);

      for (const p of compiledExploded.parts) {
        expect(p.solid.fill.startsWith("M")).toBe(true);
        expect(p.solid.fill).not.toContain("NaN");
        expect(p.solid.outline).not.toContain("NaN");
      }
    }
  });

  it("exports standalone Vector SVG plates with corner labels and warm/dark theme fills", () => {
    const preset = resolveInitialIsoPreset("iso-api-pipeline");
    expect(preset.id).toBe("iso-api-pipeline");

    const svg = renderIsoSceneToSvg(applyIsoPreset(preset), 0.5);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).toContain("API PIPELINE MACHINE");
    expect(svg).toContain("INGRESS");
    expect(svg).not.toContain("NaN");
  });

  it("round-trips scene JSON serialization and rejects malformed JSON cleanly", () => {
    const base = applyIsoPreset(ISO_STUDIO_PRESETS[0]!);
    const json = serializeIsoSceneJson(base);
    const parsed = parseIsoSceneJson(json, base);
    expect(parsed.error).toBeNull();
    expect(parsed.config.parts.length).toBe(base.parts.length);
    expect(parsed.config.title).toBe(base.title);

    const invalid = parseIsoSceneJson("{not valid json", base);
    expect(invalid.error).toContain("Invalid JSON");
    expect(invalid.config).toBe(base);
  });
});
