import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildWorkbenchGeometry } from "@/components/guide/figures/workbench-geometry";
import {
  buildRouterGeometry,
  needlePathAtAngle,
  ROUTER_STATIONS,
} from "@/components/guide/figures/router-geometry";
import {
  buildPressGeometry,
  PRESS_TIERS,
  pressCoilPaths,
  pressGaugeNeedle,
} from "@/components/guide/figures/press-geometry";

describe("Dittoh v4.1 /guide interactive Anatomy isometric plates", () => {
  it("builds Fig 01 Air-Gapped Workbench with 4 local engine chips and clean SVG paths", () => {
    const g = buildWorkbenchGeometry();
    expect(g.feet).toHaveLength(4);
    expect(g.chips).toHaveLength(4);
    expect(g.baseSlab.fill).toMatch(/^M/);
    expect(g.baseSlab.fill).not.toContain("NaN");
    expect(g.switchKnurl.length).toBeGreaterThan(20);
  });

  it("builds Fig 02 OP-1 Four-Channel Omni-Router with 4 channel stations and live dial needle", () => {
    const g = buildRouterGeometry();
    expect(ROUTER_STATIONS).toHaveLength(4);
    expect(g.stations).toHaveLength(4);
    expect(g.rails).toHaveLength(2);
    const needle = needlePathAtAngle(0.5, g.cam);
    expect(needle).toMatch(/^M/);
    expect(needle).not.toContain("NaN");
  });

  it("builds Fig 03 Local Export Press across HD, 2K, 4K, and Vector SVG with dynamic coil spring", () => {
    const g = buildPressGeometry();
    expect(PRESS_TIERS).toHaveLength(4);
    expect(g.sheets).toHaveLength(4);
    const coilOpen = pressCoilPaths(0, g.cam);
    const coilCompressed = pressCoilPaths(16, g.cam);
    expect(coilOpen.back).not.toBe(coilCompressed.back);
    expect(coilCompressed.front).not.toContain("NaN");
    expect(pressGaugeNeedle(1.2, g.cam)).toMatch(/^M/);
  });

  it("migrates /guide and GuideFaq completely off v1 hardcoded hex colors onto Dittoh v4 tokens", () => {
    const guidePage = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/app/guide/page.tsx"),
      "utf8"
    );
    const guideFaq = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/components/GuideFaq.tsx"),
      "utf8"
    );
    for (const src of [guidePage, guideFaq]) {
      expect(src).not.toContain("#d71921");
      expect(src).not.toContain("#ffffff");
      expect(src).not.toContain("#000000");
      expect(src).not.toContain("#525252");
    }
    expect(guidePage).toContain("AnatomyGuidePlates");
    expect(guidePage).toContain("dittoh-hang-quote");
  });
});
