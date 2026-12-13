import {
  boxCorners,
  cylinder,
  fitCamera,
  haloOf,
  insetPlan,
  iso,
  knurl,
  lineOnTop,
  planOutline,
  radialTicks,
  ring,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Projection,
  type SolidPaths,
} from "@/lib/iso";

export const HERO_DECK_W = 360;
export const HERO_DECK_H = 176;

const DECK: Plan = { x: -102, y: -38, w: 204, d: 76, r: 6 };
const SCREEN: Plan = { x: -88, y: -26, w: 68, d: 48, r: 3 };

export const HERO_DECK_CAM: Projection = fitCamera(
  boxCorners(DECK, -6, 28),
  HERO_DECK_W,
  HERO_DECK_H,
  { pad: 12, headroom: 6, azimuth: 45, elevation: 30 }
);

export interface HeroKnobCenter {
  id: "orange" | "blue" | "green" | "ochre";
  cx: number;
  cy: number;
  radius: number;
  topZ: number;
}

export const HERO_KNOB_CENTERS: readonly HeroKnobCenter[] = [
  { id: "orange", cx: -2, cy: -16, radius: 10.5, topZ: 21 },
  { id: "blue", cx: 26, cy: -16, radius: 10.5, topZ: 21 },
  { id: "green", cx: 54, cy: -16, radius: 10.5, topZ: 21 },
  { id: "ochre", cx: 82, cy: -16, radius: 10.5, topZ: 21 },
] as const;

export interface HeroDeckGeometry {
  cam: Projection;
  halo: string;
  deckSlab: SolidPaths;
  deckGroove: string;
  screenWell: SolidPaths;
  screenLabelMatrix: string;
  knobs: {
    spec: HeroKnobCenter;
    body: SolidPaths;
    knurlLines: string;
  }[];
  gaugePuck: SolidPaths;
  gaugeRing: string;
  gaugeTicks: { minor: string; major: string };
  keyBar: SolidPaths;
  leds: Flat[];
}

export function heroKnobPointerAt(
  spec: HeroKnobCenter,
  normalized01: number,
  cam: Projection = HERO_DECK_CAM
): string {
  const ratio = Math.max(0, Math.min(1, normalized01));
  const angle = (-135 + ratio * 270) * (Math.PI / 180);
  const tipR = spec.radius * 0.78;
  const innerR = spec.radius * 0.22;
  const sx = Math.sin(angle);
  const sy = -Math.cos(angle);
  return lineOnTop(
    [spec.cx + sx * innerR, spec.cy + sy * innerR],
    [spec.cx + sx * tipR, spec.cy + sy * tipR],
    spec.topZ + 0.15,
    cam
  );
}

export function heroGaugeNeedleAt(
  qualityRatio01: number,
  cam: Projection = HERO_DECK_CAM
): string {
  const ratio = Math.max(0, Math.min(1, qualityRatio01));
  const angle = -Math.PI * 0.7 + ratio * Math.PI * 1.4;
  const cx = 72;
  const cy = 15;
  const z = 17.2;
  const sx = Math.sin(angle);
  const sy = -Math.cos(angle);
  return lineOnTop(
    [cx - sx * 2.8, cy - sy * 2.8],
    [cx + sx * 9.2, cy + sy * 9.2],
    z,
    cam
  );
}

export function heroScreenBarPaths(
  ratios: readonly [number, number, number, number],
  cam: Projection = HERO_DECK_CAM
): readonly string[] {
  return ratios.map((r, idx) => {
    const clamped = Math.max(0.08, Math.min(1, r));
    const y = -20 + idx * 9;
    const xStart = -81;
    const xEnd = xStart + 52 * clamped;
    return lineOnTop([xStart, y], [xEnd, y], 13.4, cam);
  });
}

export interface HeroDialValues {
  size: number;
  dpi: number;
  fps: number;
  quality: number;
}

export const HERO_DIAL_PROFILES: ReadonlyArray<
  HeroDialValues & { label: string }
> = [
  { label: "4K 60fps", size: 46, dpi: 300, fps: 60, quality: 95 },
  { label: "Print 600", size: 72, dpi: 600, fps: 24, quality: 100 },
  { label: "Fast Draft", size: 28, dpi: 144, fps: 30, quality: 75 },
] as const;

export function normalizeHeroDialValues(
  values: HeroDialValues
): readonly [number, number, number, number] {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  return [
    clamp01((values.size - 16) / (96 - 16)),
    clamp01((values.dpi - 72) / (600 - 72)),
    clamp01((values.fps - 24) / (60 - 24)),
    clamp01((values.quality - 50) / (100 - 50)),
  ];
}

export function buildHeroDeckGeometry(): HeroDeckGeometry {
  const cam = HERO_DECK_CAM;

  const deckSlab = slabOf(DECK, 0, 10, cam, 5, 1);
  const deckGroove = planOutline(insetPlan(DECK, 4), 10, cam, 5);
  const screenWell = slabOf(SCREEN, 10, 3.2, cam, 4, 0.5);
  const screenLabelMatrix = topMatrix([-82, 16], 13.4, cam, "x");

  const knobs = HERO_KNOB_CENTERS.map((spec) => ({
    spec,
    body: cylinder(spec.cx, spec.cy, spec.radius, 10, spec.topZ - 10, cam, 28, 0.5),
    knurlLines: knurl(spec.cx, spec.cy, spec.radius, 11, spec.topZ - 0.6, 22, cam, 0.3),
  }));

  const gaugePuck = cylinder(72, 15, 13.5, 10, 7, cam, 36, 0.5);
  const gaugeRing = ring(72, 15, 11.4, 17, cam, 32);
  const gaugeTicks = radialTicks(
    72,
    15,
    11,
    16,
    4,
    17,
    [1.1, 2.3],
    cam,
    -Math.PI * 0.7,
    Math.PI * 1.4
  );

  const keyBar = slabOf({ x: -10, y: 6, w: 62, d: 18, r: 2.5 }, 10, 4.5, cam, 3, 0.4);
  const leds: Flat[] = [0, 1, 2, 3].map((i) => iso([-4 + i * 14, 15, 14.6], cam));

  return {
    cam,
    halo: haloOf(DECK, -5, 10, cam),
    deckSlab,
    deckGroove,
    screenWell,
    screenLabelMatrix,
    knobs,
    gaugePuck,
    gaugeRing,
    gaugeTicks,
    keyBar,
    leds,
  };
}
