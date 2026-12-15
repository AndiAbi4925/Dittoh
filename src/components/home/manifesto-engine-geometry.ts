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
  planOutline,
  ring,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Projection,
  type SolidPaths,
} from "@/lib/iso";

export const MANIFESTO_PLATE_W = 720;
export const MANIFESTO_PLATE_H = 400;

export interface ManifestoLayerSpec {
  index: number;
  code: string;
  label: string;
  readout: string;
  plan: Plan;
  baseZ: number;
  height: number;
  explodeLiftZ: number;
}

export const MANIFESTO_LAYERS: readonly ManifestoLayerSpec[] = [
  {
    index: 0,
    code: "01",
    label: "0 KB NETWORK GATE",
    readout: "layer 01 / zero uploads / browser sandbox",
    plan: { x: -72, y: -42, w: 144, d: 84, r: 5 },
    baseZ: 0,
    height: 10,
    explodeLiftZ: 0,
  },
  {
    index: 1,
    code: "02",
    label: "4K CANVAS + WASM",
    readout: "layer 02 / 3840x2160 unlocked / $0/mo",
    plan: { x: -64, y: -36, w: 128, d: 72, r: 4.5 },
    baseZ: 11,
    height: 10,
    explodeLiftZ: 24,
  },
  {
    index: 2,
    code: "03",
    label: "32 STARTER RECIPES",
    readout: "layer 03 / zero blank canvas / instant load",
    plan: { x: -56, y: -30, w: 112, d: 60, r: 4 },
    baseZ: 22,
    height: 9,
    explodeLiftZ: 48,
  },
  {
    index: 3,
    code: "04",
    label: "LOCAL RUNTIME CACHE",
    readout: "layer 04 / zero server round-trips / SW cached",
    plan: { x: -48, y: -24, w: 96, d: 48, r: 3.5 },
    baseZ: 32,
    height: 8,
    explodeLiftZ: 72,
  },
] as const;

const PLINTH: Plan = { x: -96, y: -54, w: 192, d: 108, r: 8 };

export const MANIFESTO_CAM: Projection = fitCamera(
  boxCorners(PLINTH, -16, 114),
  MANIFESTO_PLATE_W,
  MANIFESTO_PLATE_H,
  { pad: 24, headroom: 10, azimuth: 44, elevation: 28 }
);

export interface CompiledManifestoChassis {
  cam: Projection;
  halo: string;
  feet: { flange: SolidPaths; foot: SolidPaths }[];
  plinth: SolidPaths;
  plinthGroove: string;
  screws: { ring: string; dot: Flat }[];
  guidePosts: SolidPaths[];
  busWires: { from: Flat; to: Flat }[];
  layers: {
    spec: ManifestoLayerSpec;
    slab: SolidPaths;
    labelMatrix: string;
    dots: Flat[];
  }[];
}

export function manifestoLayerOffset(
  layerIndex: number,
  explode01: number,
  cam: Projection = MANIFESTO_CAM
): Flat {
  const layer = MANIFESTO_LAYERS[layerIndex];
  if (!layer) return [0, 0];
  const clamped = Math.max(0, Math.min(1, explode01));
  const lift = layer.explodeLiftZ * clamped;
  const origin = iso([0, 0, 0], cam);
  const moved = iso([0, 0, lift], cam);
  return [moved[0] - origin[0], moved[1] - origin[1]];
}

export function buildManifestoChassis(): CompiledManifestoChassis {
  const cam = MANIFESTO_CAM;

  const feet = byDepth(corners(PLINTH, 18), cam, -12).map(([x, y]) => ({
    flange: cylinder(x, y, 6.2, -16, 1.8, cam, 22),
    foot: cylinder(x, y, 4.6, -14.2, 3.2, cam, 22),
  }));

  const plinth = slabOf(PLINTH, -11, 11, cam, 6, 1.4);
  const plinthGroove = planOutline(insetPlan(PLINTH, 5), 0, cam, 6);
  const screws = corners(PLINTH, 10).map(([x, y]) => ({
    ring: ring(x, y, 2, 0, cam, 14),
    dot: iso([x, y, 0], cam),
  }));

  const guidePosts = [
    cylinder(-82, -40, 2.8, 0, 88, cam, 18),
    cylinder(82, -40, 2.8, 0, 88, cam, 18),
  ];

  const busWires = [
    { from: iso([-76, 36, 0], cam), to: iso([-76, 36, 108], cam) },
    { from: iso([76, 36, 0], cam), to: iso([76, 36, 108], cam) },
  ];

  const layers = MANIFESTO_LAYERS.map((spec) => ({
    spec,
    slab: slabOf(spec.plan, spec.baseZ, spec.height, cam, 5, 0.7),
    labelMatrix: topMatrix(
      [spec.plan.x + 8, spec.plan.y + spec.plan.d - 10],
      spec.baseZ + spec.height + 0.15,
      cam,
      "x"
    ),
    dots: dotGrid(
      spec.plan.x + 8,
      spec.plan.y + 8,
      4,
      1,
      10,
      spec.baseZ + spec.height + 0.15,
      cam
    ),
  }));

  return {
    cam,
    halo: haloOf(PLINTH, -16, 11, cam),
    feet,
    plinth,
    plinthGroove,
    screws,
    guidePosts,
    busWires,
    layers,
  };
}
