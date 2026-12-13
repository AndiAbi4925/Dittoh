import {
  boxCorners,
  byDepth,
  corners,
  cylinder,
  dotGrid,
  fitCamera,
  haloOf,
  insetPlan,
  iso,
  knurl,
  lineOnTop,
  planOutline,
  ring,
  sideSeam,
  slabOf,
  topMatrix,
  topTicks,
  type Flat,
  type Plan,
  type Projection,
  type SolidPaths,
} from "@/lib/iso";

export const WORKBENCH_WIDTH = 760;
export const WORKBENCH_HEIGHT = 380;

const BASE: Plan = { x: -124, y: -58, w: 248, d: 116, r: 8 };
const DEVICE_CHASSIS: Plan = { x: -102, y: -42, w: 132, d: 84, r: 5 };
const SWITCH_HOUSING: Plan = { x: 46, y: -22, w: 28, d: 44, r: 4 };
const GATE_BRIDGE: Plan = { x: 84, y: -24, w: 28, d: 48, r: 4 };
const RULER_STRIP: Plan = { x: -108, y: 44, w: 216, d: 7, r: 1 };

export const WORKBENCH_CAM: Projection = fitCamera(
  boxCorners(BASE, -16, 48),
  WORKBENCH_WIDTH,
  WORKBENCH_HEIGHT,
  { pad: 24, headroom: 12, azimuth: 43, elevation: 29 }
);

export interface WorkbenchGeometry {
  cam: Projection;
  halo: string;
  feet: { flange: SolidPaths; foot: SolidPaths }[];
  baseSlab: SolidPaths;
  baseGroove: string;
  baseScrews: { ring: string; dot: Flat }[];
  rulerSlab: SolidPaths;
  rulerTicks: { minor: string; major: string };
  chassis: SolidPaths;
  chassisSeam: string;
  chassisGroove: string;
  chassisLabelMatrix: string;
  chips: {
    id: string;
    label: string;
    slab: SolidPaths;
    labelMatrix: string;
    pins: Flat[];
  }[];
  fileTray: SolidPaths;
  fileSheet: SolidPaths;
  switchHousing: SolidPaths;
  switchTrack: string;
  switchPuckBase: SolidPaths;
  switchKnurl: string;
  switchLabelMatrix: string;
  gateBlock: SolidPaths;
  gateJack: SolidPaths;
  gateLabelMatrix: string;
  localBusWire: { from: Flat; via: Flat[]; to: Flat };
  externalWire: { from: Flat; via: Flat[]; to: Flat };
  cloudTerminal: Flat;
  localLeds: Flat[];
}

export function buildWorkbenchGeometry(): WorkbenchGeometry {
  const cam = WORKBENCH_CAM;

  const feet = byDepth(corners(BASE, 20), cam, -12).map(([x, y]) => ({
    flange: cylinder(x, y, 6.8, -16, 1.8, cam, 24),
    foot: cylinder(x, y, 5.1, -14.2, 3.2, cam, 24),
  }));

  const baseSlab = slabOf(BASE, -11, 11, cam, 6, 1.4);
  const baseGroove = planOutline(insetPlan(BASE, 5), 0, cam, 6);
  const baseScrews = corners(BASE, 10).map(([x, y]) => ({
    ring: ring(x, y, 2.1, 0, cam, 16),
    dot: iso([x, y, 0], cam),
  }));

  const rulerSlab = slabOf(RULER_STRIP, 0, 0.8, cam, 3);
  const rulerTicks = topTicks(
    RULER_STRIP.x + 6,
    RULER_STRIP.x + RULER_STRIP.w - 6,
    6,
    5,
    RULER_STRIP.y + 0.8,
    0.8,
    [1.8, 3.6],
    cam
  );

  const chassis = slabOf(DEVICE_CHASSIS, 0, 12, cam, 5, 1);
  const chassisSeam = sideSeam(DEVICE_CHASSIS, 5.5, cam, 5);
  const chassisGroove = planOutline(insetPlan(DEVICE_CHASSIS, 4.5), 12, cam, 5);
  const chassisLabelMatrix = topMatrix([-94, 30], 12.1, cam, "x");

  const chipSpecs: ReadonlyArray<{
    id: string;
    label: string;
    plan: Plan;
    h: number;
  }> = [
    {
      id: "whisper",
      label: "WHISPER",
      plan: { x: -91, y: -32, w: 34, d: 24, r: 2.5 },
      h: 9,
    },
    {
      id: "wasm",
      label: "WASM 4K",
      plan: { x: -49, y: -32, w: 34, d: 24, r: 2.5 },
      h: 11,
    },
    {
      id: "onnx",
      label: "U-2-NET",
      plan: { x: -91, y: -1, w: 34, d: 24, r: 2.5 },
      h: 8,
    },
    {
      id: "pdf",
      label: "PDF/MD",
      plan: { x: -49, y: -1, w: 34, d: 24, r: 2.5 },
      h: 8,
    },
  ];

  const chips = chipSpecs.map((spec) => ({
    id: spec.id,
    label: spec.label,
    slab: slabOf(spec.plan, 12, spec.h, cam, 4, 0.7),
    labelMatrix: topMatrix(
      [spec.plan.x + 4, spec.plan.y + spec.plan.d * 0.6],
      12 + spec.h + 0.1,
      cam,
      "x"
    ),
    pins: dotGrid(spec.plan.x + 4, spec.plan.y + 4, 4, 1, 7, 12 + spec.h + 0.1, cam),
  }));

  const fileTray = slabOf({ x: -8, y: -28, w: 30, d: 52, r: 3 }, 12, 4.5, cam, 4, 0.5);
  const fileSheet = slabOf({ x: -3, y: -22, w: 20, d: 40, r: 1.5 }, 16.5, 2.2, cam, 3);

  const switchHousing = slabOf(SWITCH_HOUSING, 0, 10, cam, 4, 0.8);
  const switchTrack = lineOnTop([60, -14], [60, 14], 10.1, cam);
  const switchPuckBase = cylinder(60, -9, 7.6, 10, 9.5, cam, 28, 0.6);
  const switchKnurl = knurl(60, -9, 7.6, 11, 19, 28, cam, 0.3);
  const switchLabelMatrix = topMatrix([48, 28], 0.2, cam, "x");

  const gateBlock = slabOf(GATE_BRIDGE, 0, 11, cam, 4, 0.8);
  const gateJack = cylinder(98, 0, 6.5, 11, 5, cam, 24, 0.5);
  const gateLabelMatrix = topMatrix([84, 30], 0.2, cam, "x");

  const localBusWire = {
    from: iso([22, -2, 14.2], cam),
    via: [iso([35, -2, 10], cam)],
    to: iso([46, -2, 10], cam),
  };

  const externalWire = {
    from: iso([74, 0, 10], cam),
    via: [iso([80, 0, 10], cam)],
    to: iso([84, 0, 10], cam),
  };

  const cloudTerminal = iso([118, 0, 11], cam);
  const localLeds = dotGrid(-6, 18, 4, 1, 6, 16.6, cam);

  return {
    cam,
    halo: haloOf(BASE, -16, 11, cam),
    feet,
    baseSlab,
    baseGroove,
    baseScrews,
    rulerSlab,
    rulerTicks,
    chassis,
    chassisSeam,
    chassisGroove,
    chassisLabelMatrix,
    chips,
    fileTray,
    fileSheet,
    switchHousing,
    switchTrack,
    switchPuckBase,
    switchKnurl,
    switchLabelMatrix,
    gateBlock,
    gateJack,
    gateLabelMatrix,
    localBusWire,
    externalWire,
    cloudTerminal,
    localLeds,
  };
}
