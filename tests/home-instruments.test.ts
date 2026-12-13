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

describe("Home Hero Isometric Instrument Deck geometry", () => {
  it("compiles base deck slab, OLED well, 4 knurled encoders, gauge puck, and LEDs without NaN", () => {
    const geom = buildHeroDeckGeometry();
    expect(geom.knobs).toHaveLength(4);
    expect(geom.leds).toHaveLength(4);
    expect(geom.halo).toMatch(/^M/);
    expect(geom.deckSlab.silhouette).toMatch(/^M/);
    expect(geom.screenWell.silhouette).toMatch(/^M/);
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
