import {
  boxCorners,
  byDepth,
  coil,
  corners,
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

export const PRESS_WIDTH = 760;
export const PRESS_HEIGHT = 380;

const BASE: Plan = { x: -118, y: -54, w: 236, d: 108, r: 8 };
const BED: Plan = { x: -64, y: -36, w: 128, d: 72, r: 4 };

export const PRESS_CAM: Projection = fitCamera(
  boxCorners(BASE, -16, 78),
  PRESS_WIDTH,
  PRESS_HEIGHT,
  { pad: 24, headroom: 12, azimuth: 42, elevation: 28 }
);

export interface PressTierSpec {
  id: string;
  label: string;
  resolution: string;
  readout: string;
  platenDrop: number;
  needleAngle: number;
  sheetCount: number;
}

export const PRESS_TIERS: readonly PressTierSpec[] = [
  {
    id: "hd",
    label: "HD 1080p",
    resolution: "1920 x 1080",
    readout: "HD · 1920 x 1080 · 2.1 MP · $0",
    platenDrop: 0,
    needleAngle: -1.25,
    sheetCount: 1,
  },
  {
    id: "2k",
    label: "2K QHD",
    resolution: "2560 x 1440",
    readout: "2K · 2560 x 1440 · 3.7 MP · $0",
    platenDrop: 6,
    needleAngle: -0.4,
    sheetCount: 2,
  },
  {
    id: "4k",
    label: "4K UHD",
    resolution: "3840 x 2160",
    readout: "4K · 3840 x 2160 · 8.3 MP · $0",
    platenDrop: 12,
    needleAngle: 0.45,
    sheetCount: 3,
  },
  {
    id: "svg",
    label: "Vector SVG",
    resolution: "Infinite DPI",
    readout: "SVG · infinite vector paths · 0 KB uploaded",
    platenDrop: 16,
    needleAngle: 1.25,
    sheetCount: 4,
  },
] as const;

export interface PressGeometry {
  cam: Projection;
  halo: string;
  feet: { flange: SolidPaths; foot: SolidPaths }[];
  baseSlab: SolidPaths;
  baseGroove: string;
  baseScrews: { ring: string; dot: Flat }[];
  bedSlab: SolidPaths;
  bedGroove: string;
  bedLabelMatrix: string;
  pillarsBack: SolidPaths[];
  pillarsFront: SolidPaths[];
  crownBeam: SolidPaths;
  handwheel: SolidPaths;
  handwheelKnurl: string;
  platen: SolidPaths;
  platenLabelMatrix: string;
  sheets: SolidPaths[];
  gaugeBase: SolidPaths;
  gaugeDial: SolidPaths;
  gaugeRing: string;
  gaugeTicks: { minor: string; major: string };
  gaugeHub: string;
}

export function pressCoilPaths(drop: number, cam: Projection): {
  back: string;
  front: string;
} {
  const zTop = 58;
  const zBottom = Math.max(24, 44 - drop);
  return coil(zBottom, zTop, [0, 0], 6.4, 5.5, "z", cam, 14);
}

export function pressGaugeNeedle(angleRad: number, cam: Projection): string {
  const cx = 86;
  const cy = -8;
  const z = 25.4;
  const tipX = cx + Math.sin(angleRad) * 10;
  const tipY = cy - Math.cos(angleRad) * 10;
  const tailX = cx - Math.sin(angleRad) * 3.2;
  const tailY = cy + Math.cos(angleRad) * 3.2;
  return lineOnTop([tailX, tailY], [tipX, tipY], z, cam);
}

export function buildPressGeometry(): PressGeometry {
  const cam = PRESS_CAM;

  const feet = byDepth(corners(BASE, 20), cam, -12).map(([x, y]) => ({
    flange: cylinder(x, y, 6.4, -16, 1.8, cam, 24),
    foot: cylinder(x, y, 4.8, -14.2, 3.2, cam, 24),
  }));

  const baseSlab = slabOf(BASE, -11, 11, cam, 6, 1.4);
  const baseGroove = planOutline(insetPlan(BASE, 5), 0, cam, 6);
  const baseScrews = corners(BASE, 10).map(([x, y]) => ({
    ring: ring(x, y, 2, 0, cam, 16),
    dot: iso([x, y, 0], cam),
  }));

  const bedSlab = slabOf(BED, 0, 8, cam, 4, 0.7);
  const bedGroove = planOutline(insetPlan(BED, 4), 8, cam, 4);
  const bedLabelMatrix = topMatrix([-52, 26], 8.1, cam, "x");

  const pillarsBack = [
    cylinder(-52, -26, 4, 8, 52, cam, 24),
    cylinder(52, -26, 4, 8, 52, cam, 24),
  ];
  const pillarsFront = [
    cylinder(-52, 26, 4, 8, 52, cam, 24),
    cylinder(52, 26, 4, 8, 52, cam, 24),
  ];

  const crownBeam = slabOf(
    { x: -62, y: -34, w: 124, d: 68, r: 4 },
    58,
    9,
    cam,
    4,
    0.8
  );
  const handwheel = cylinder(0, 0, 17, 67, 7, cam, 40, 0.7);
  const handwheelKnurl = knurl(0, 0, 17, 67.5, 73.5, 44, cam, 0.3);

  const platen = slabOf(
    { x: -46, y: -24, w: 92, d: 48, r: 3 },
    34,
    10,
    cam,
    4,
    0.7
  );
  const platenLabelMatrix = topMatrix([-34, 8], 44.1, cam, "x");

  const sheets = [0, 1, 2, 3].map((idx) =>
    slabOf(
      { x: -38 + idx * 1.2, y: -18 - idx * 0.8, w: 76, d: 36, r: 1.5 },
      8 + idx * 2.2,
      1.8,
      cam,
      3
    )
  );

  const gaugeBase = slabOf(
    { x: 68, y: -24, w: 36, d: 32, r: 4 },
    0,
    14,
    cam,
    4,
    0.6
  );
  const gaugeDial = cylinder(86, -8, 14, 14, 11.2, cam, 44, 0.6);
  const gaugeRing = ring(86, -8, 12, 25.2, cam, 44);
  const gaugeTicks = radialTicks(
    86,
    -8,
    11.5,
    24,
    4,
    25.2,
    [1.1, 2.4],
    cam,
    -Math.PI * 0.7,
    Math.PI * 1.4
  );
  const gaugeHub = ring(86, -8, 1.8, 25.3, cam, 16);

  return {
    cam,
    halo: haloOf(BASE, -16, 11, cam),
    feet,
    baseSlab,
    baseGroove,
    baseScrews,
    bedSlab,
    bedGroove,
    bedLabelMatrix,
    pillarsBack,
    pillarsFront,
    crownBeam,
    handwheel,
    handwheelKnurl,
    platen,
    platenLabelMatrix,
    sheets,
    gaugeBase,
    gaugeDial,
    gaugeRing,
    gaugeTicks,
    gaugeHub,
  };
}
