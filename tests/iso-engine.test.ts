import { describe, expect, it } from "vitest";
import {
  boxCorners,
  coil,
  cylinder,
  fitCamera,
  ISO_THEMES,
  iso,
  knurl,
  radialTicks,
  slabOf,
  solidToSvg,
  translateAlong,
} from "@/lib/iso";

describe("Dittoh isometric Anatomy engine (src/lib/iso)", () => {
  it("fits a 3D bounding box cleanly inside the target SVG viewport without NaN coordinates", () => {
    const plan = { x: -100, y: -60, w: 200, d: 120, r: 8 };
    const cam = fitCamera(boxCorners(plan, -10, 48), 720, 420, { pad: 24 });
    expect(cam.scale).toBeGreaterThan(0);
    expect(Number.isFinite(cam.origin[0])).toBe(true);
    expect(Number.isFinite(cam.origin[1])).toBe(true);

    const p = iso([0, 0, 20], cam);
    expect(p[0]).toBeGreaterThan(0);
    expect(p[0]).toBeLessThan(720);
    expect(p[1]).toBeGreaterThan(0);
    expect(p[1]).toBeLessThan(420);
  });

  it("extrudes 4-tone shaded isometric slabs, cylinders, knurls, radial ticks, and coils", () => {
    const cam = { origin: [360, 220] as [number, number], scale: 1.4 };
    const slab = slabOf({ x: -60, y: -40, w: 120, d: 80, r: 6 }, 0, 14, cam, 6, 1.2);
    expect(slab.fill.startsWith("M")).toBe(true);
    expect(slab.outline.length).toBeGreaterThan(10);
    expect(slab.top.startsWith("M")).toBe(true);
    expect(slab.shades).toHaveLength(4);
    expect(slab.shades.some((s) => s.length > 0)).toBe(true);
    expect(slab.bevel).toBeDefined();

    const dial = cylinder(0, 0, 24, 14, 10, cam, 32, 0.8);
    expect(dial.fill).toContain("Z");

    const k = knurl(0, 0, 24, 14, 24, 36, cam);
    expect(k.length).toBeGreaterThan(10);

    const ticks = radialTicks(0, 0, 20, 40, 5, 24, [1.2, 2.8], cam);
    expect(ticks.major.length).toBeGreaterThan(0);
    expect(ticks.minor.length).toBeGreaterThan(0);

    const spring = coil(-20, 20, [0, 8], 5, 5, "x", cam);
    expect(spring.back.length).toBeGreaterThan(0);
    expect(spring.front.length).toBeGreaterThan(0);
  });

  it("serializes solids into crisp standalone SVG using warm-hue Dittoh palettes", () => {
    const cam = { origin: [200, 150] as [number, number], scale: 1.2 };
    const slab = slabOf({ x: -40, y: -30, w: 80, d: 60, r: 4 }, 0, 12, cam);
    const svgLight = solidToSvg(slab, ISO_THEMES.light, { lit: true });
    const svgDark = solidToSvg(slab, ISO_THEMES.dark);

    expect(svgLight).toContain("<path");
    expect(svgLight).toContain(ISO_THEMES.light.lit);
    expect(svgDark).toContain(ISO_THEMES.dark.top);
    expect(translateAlong(cam, [10, 0, 0])).toContain("translate(");
  });
});
