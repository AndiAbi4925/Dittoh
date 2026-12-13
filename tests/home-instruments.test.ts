import { describe, expect, it } from "vitest";
import {
  buildHeroDeckGeometry,
  HERO_DECK_CAM,
  HERO_DIAL_PROFILES,
  HERO_KNOB_CENTERS,
  heroGaugeNeedleAt,
  heroKnobPointerAt,
  heroScreenBarPaths,
  normalizeHeroDialValues,
} from "@/components/home/hero-instrument-geometry";

import {
  buildManifestoChassis,
  MANIFESTO_CAM,
  MANIFESTO_LAYERS,
  manifestoLayerOffset,
} from "@/components/home/manifesto-engine-geometry";

describe("Home Hero Isometric Instrument Deck geometry", () => {
  it("compiles base deck slab, OLED well, 4 knurled encoders, gauge puck, and LEDs without NaN", () => {
    const geom = buildHeroDeckGeometry();
    expect(geom.knobs).toHaveLength(4);
    expect(geom.leds).toHaveLength(4);
    expect(geom.halo).toMatch(/^M/);
    expect(geom.deckSlab.outline).toMatch(/^M/);
    expect(geom.screenWell.outline).toMatch(/^M/);
    expect(geom.gaugeRing).toMatch(/^M/);

    const serialized = JSON.stringify(geom);
    expect(serialized).not.toContain("NaN");
    expect(serialized).not.toContain("Infinity");
  });

  it("normalizes all 3 starter profiles cleanly and renders distinct finite pointers, needles, and OLED bars", () => {
    expect(HERO_DIAL_PROFILES).toHaveLength(3);

    const needles = new Set<string>();
    for (const profile of HERO_DIAL_PROFILES) {
      const ratios = normalizeHeroDialValues(profile);
      expect(ratios).toHaveLength(4);
      for (const r of ratios) {
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThanOrEqual(1);
      }

      const bars = heroScreenBarPaths(ratios, HERO_DECK_CAM);
      expect(bars).toHaveLength(4);
      for (const bar of bars) {
        expect(bar).toMatch(/^M/);
        expect(bar).not.toContain("NaN");
      }

      HERO_KNOB_CENTERS.forEach((knob, idx) => {
        const ptr = heroKnobPointerAt(knob, ratios[idx]!, HERO_DECK_CAM);
        expect(ptr).toMatch(/^M/);
        expect(ptr).not.toContain("NaN");
      });

      const needle = heroGaugeNeedleAt(ratios[3]!, HERO_DECK_CAM);
      expect(needle).toMatch(/^M/);
      expect(needle).not.toContain("NaN");
      needles.add(needle);
    }

    expect(needles.size).toBe(3);
  });
});

describe("Local Manifesto 4-Layer Engine Chassis geometry", () => {
  it("compiles plinth, 4 feet, 4 screws, 2 guide posts, 2 vertical bus wires, and 4 local layers without NaN", () => {
    const chassis = buildManifestoChassis();
    expect(chassis.feet).toHaveLength(4);
    expect(chassis.screws).toHaveLength(4);
    expect(chassis.guidePosts).toHaveLength(2);
    expect(chassis.busWires).toHaveLength(2);
    expect(chassis.layers).toHaveLength(4);
    expect(MANIFESTO_LAYERS.map((l) => l.code)).toEqual(["01", "02", "03", "04"]);

    const serialized = JSON.stringify(chassis);
    expect(serialized).not.toContain("NaN");
    expect(serialized).not.toContain("Infinity");
  });

  it("lifts layers monotonically upward along projected z when exploded and returns [0, 0] when assembled", () => {
    const offsetsClosed = MANIFESTO_LAYERS.map((_, idx) =>
      manifestoLayerOffset(idx, 0, MANIFESTO_CAM)
    );
    for (const [ox, oy] of offsetsClosed) {
      expect(ox).toBeCloseTo(0, 5);
      expect(oy).toBeCloseTo(0, 5);
    }

    const offsetsOpen = MANIFESTO_LAYERS.map((_, idx) =>
      manifestoLayerOffset(idx, 1, MANIFESTO_CAM)
    );
    // Layer 0 stays grounded; each higher layer lifts strictly higher (more negative screen Y)
    expect(offsetsOpen[0]![1]).toBeCloseTo(0, 5);
    expect(offsetsOpen[1]![1]).toBeLessThan(offsetsOpen[0]![1]);
    expect(offsetsOpen[2]![1]).toBeLessThan(offsetsOpen[1]![1]);
    expect(offsetsOpen[3]![1]).toBeLessThan(offsetsOpen[2]![1]);
    expect(manifestoLayerOffset(99, 1, MANIFESTO_CAM)).toEqual([0, 0]);
  });
});
