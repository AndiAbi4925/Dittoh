import {
  boxCorners,
  byDepth,
  corners,
  cylinder,
  depthOf,
  dotGrid,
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
  topTicks,
  type Flat,
  type LineTone,
  type Plan,
  type Point3,
  type Projection,
  type SolidPaths,
  type Tone,
} from "@/lib/iso";
import type { IsoSceneConfig, IsoScenePart } from "@/lib/design/iso-scene-types";

export const ISO_STAGE_WIDTH = 840;
export const ISO_STAGE_HEIGHT = 480;

export interface CompiledIsoPart {
  id: string;
  part: IsoScenePart;
  solid: SolidPaths;
  depth: number;
  tone: Tone;
  lit: boolean;
  innerDetail?: string;
  topRing?: string;
  ticks?: { minor: string; major: string };
  needle?: string;
  dots?: Flat[];
  labelMatrix: string;
  center3: Point3;
}

export interface CompiledIsoWire {
  id: string;
  from: Flat;
  via: Flat[];
  to: Flat;
  tone: LineTone;
  flow: boolean;
  dashed: boolean;
}

export interface CompiledIsoScene {
  width: number;
  height: number;
  cam: Projection;
  basePlate?: {
    halo: string;
    feet: { flange: SolidPaths; foot: SolidPaths }[];
    slab: SolidPaths;
    groove: string;
    screws: { ring: string; dot: Flat }[];
  };
  ruler?: {
    slab: SolidPaths;
    ticks: { minor: string; major: string };
  };
  gridDots: Flat[];
  parts: CompiledIsoPart[];
  wires: CompiledIsoWire[];
}

export function compileIsoScene(
  config: IsoSceneConfig,
  explodeOverride01?: number
): CompiledIsoScene {
  const explode01 =
    explodeOverride01 !== undefined
      ? Math.max(0, Math.min(1, explodeOverride01))
      : config.explodePct / 100;

  // Compute world bounds including maximum explode excursion so camera never jumps during animation
  const boundPts: Point3[] = [];
  for (const p of config.parts) {
    const minX = Math.min(p.x, p.x + (p.explodeX ?? 0));
    const maxX = Math.max(p.x + p.w, p.x + p.w + (p.explodeX ?? 0));
    const minY = Math.min(p.y, p.y + (p.explodeY ?? 0));
    const maxY = Math.max(p.y + p.d, p.y + p.d + (p.explodeY ?? 0));
    const maxZ = p.z + p.h + Math.max(0, p.explodeZ);
    boundPts.push(
      [minX, minY, p.z],
      [maxX, maxY, p.z],
      [minX, maxY, maxZ],
      [maxX, minY, maxZ]
    );
  }

  let basePlan: Plan = { x: -120, y: -56, w: 240, d: 112, r: 8 };
  if (boundPts.length > 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [bx, by] of boundPts) {
      if (bx < minX) minX = bx;
      if (bx > maxX) maxX = bx;
      if (by < minY) minY = by;
      if (by > maxY) maxY = by;
    }
    basePlan = {
      x: Math.min(-96, minX - 24),
      y: Math.min(-48, minY - 22),
      w: Math.max(192, maxX - minX + 48),
      d: Math.max(96, maxY - minY + 48),
      r: 8,
    };
  }

  const cameraPoints = [
    ...boundPts,
    ...(config.showBasePlate ? boxCorners(basePlan, -16, 16) : []),
  ];

  const baseCam = fitCamera(cameraPoints, ISO_STAGE_WIDTH, ISO_STAGE_HEIGHT, {
    pad: 42,
    headroom: 18,
    azimuth: config.azimuth,
    elevation: config.elevation,
  });

  const scaleMult = config.scalePct / 100;
  const cx = ISO_STAGE_WIDTH / 2;
  const cy = ISO_STAGE_HEIGHT / 2;
  const cam: Projection = {
    ...baseCam,
    scale: baseCam.scale * scaleMult,
    origin: [
      cx + (baseCam.origin[0] - cx) * scaleMult,
      cy + (baseCam.origin[1] - cy) * scaleMult,
    ],
  };

  let basePlate: CompiledIsoScene["basePlate"];
  if (config.showBasePlate) {
    const feet = byDepth(corners(basePlan, 18), cam, -12).map(([fx, fy]) => ({
      flange: cylinder(fx, fy, 6.2, -16, 1.8, cam, 22),
      foot: cylinder(fx, fy, 4.6, -14.2, 3.2, cam, 22),
    }));
    basePlate = {
      halo: haloOf(basePlan, -16, 11, cam),
      feet,
      slab: slabOf(basePlan, -11, 11, cam, 6, 1.4),
      groove: planOutline(insetPlan(basePlan, 5), 0, cam, 6),
      screws: corners(basePlan, 10).map(([sx, sy]) => ({
        ring: ring(sx, sy, 2, 0, cam, 14),
        dot: iso([sx, sy, 0], cam),
      })),
    };
  }

  let ruler: CompiledIsoScene["ruler"];
  if (config.showRuler && config.showBasePlate) {
    const strip: Plan = {
      x: basePlan.x + 16,
      y: basePlan.y + basePlan.d - 14,
      w: Math.max(40, basePlan.w - 32),
      d: 7,
      r: 1,
    };
    ruler = {
      slab: slabOf(strip, 0, 0.8, cam, 3),
      ticks: topTicks(
        strip.x + 6,
        strip.x + strip.w - 6,
        6,
        5,
        strip.y + 0.8,
        0.8,
        [1.8, 3.6],
        cam
      ),
    };
  }

  const gridDots: Flat[] = config.showGridDots
    ? dotGrid(
        basePlan.x + 16,
        basePlan.y + 14,
        Math.max(4, Math.min(10, Math.floor((basePlan.w - 32) / 24))),
        Math.max(3, Math.min(6, Math.floor((basePlan.d - 28) / 22))),
        24,
        0.1,
        cam
      )
    : [];

  const partMap = new Map<string, CompiledIsoPart>();
  const compiledParts: CompiledIsoPart[] = config.parts.map((part) => {
    const px = part.x + (part.explodeX ?? 0) * explode01;
    const py = part.y + (part.explodeY ?? 0) * explode01;
    const pz = part.z + part.explodeZ * explode01;
    const cxWorld = px + part.w / 2;
    const cyWorld = py + part.d / 2;
    const radius = Math.max(4, Math.min(part.w, part.d) / 2);

    let solid: SolidPaths;
    let innerDetail: string | undefined;
    let topRing: string | undefined;
    let ticks: { minor: string; major: string } | undefined;
    let needle: string | undefined;

    if (part.kind === "cylinder") {
      solid = cylinder(cxWorld, cyWorld, radius, pz, part.h, cam, 36, 0.6);
      topRing = ring(cxWorld, cyWorld, Math.max(2, radius - 2.4), pz + part.h, cam, 32);
    } else if (part.kind === "knob") {
      solid = cylinder(cxWorld, cyWorld, radius, pz, part.h, cam, 32, 0.6);
      innerDetail = knurl(
        cxWorld,
        cyWorld,
        radius,
        pz + 0.8,
        pz + part.h - 0.6,
        28,
        cam,
        0.3
      );
      needle = lineOnTop(
        [cxWorld, cyWorld],
        [cxWorld + radius * 0.72, cyWorld - radius * 0.35],
        pz + part.h + 0.1,
        cam
      );
    } else if (part.kind === "dial") {
      solid = cylinder(cxWorld, cyWorld, radius, pz, part.h, cam, 44, 0.7);
      topRing = ring(cxWorld, cyWorld, Math.max(2, radius - 2), pz + part.h, cam, 40);
      ticks = radialTicks(
        cxWorld,
        cyWorld,
        Math.max(3, radius - 2.6),
        24,
        4,
        pz + part.h,
        [1.1, 2.5],
        cam,
        -Math.PI * 0.7,
        Math.PI * 1.4
      );
      const ang = -0.8 + explode01 * 1.7;
      needle = lineOnTop(
        [cxWorld - Math.sin(ang) * 2.5, cyWorld + Math.cos(ang) * 2.5],
        [
          cxWorld + Math.sin(ang) * (radius * 0.72),
          cyWorld - Math.cos(ang) * (radius * 0.72),
        ],
        pz + part.h + 0.2,
        cam
      );
    } else {
      solid = slabOf(
        { x: px, y: py, w: part.w, d: part.d, r: part.r },
        pz,
        part.h,
        cam,
        5,
        0.7
      );
    }

    const dots =
      part.showDots && part.kind === "slab"
        ? dotGrid(px + 6, py + 6, 4, 1, Math.max(5, Math.min(9, (part.w - 14) / 3)), pz + part.h + 0.15, cam)
        : undefined;

    const labelPos: [number, number] =
      part.kind === "slab"
        ? [px + 6, py + part.d - 8]
        : [cxWorld - radius * 0.55, cyWorld + radius + 5];

    const labelMatrix = topMatrix(labelPos, pz + part.h + 0.15, cam, "x");
    const center3: Point3 = [cxWorld, cyWorld, pz + part.h / 2];

    const compiled: CompiledIsoPart = {
      id: part.id,
      part,
      solid,
      depth: depthOf(center3, cam) + pz * 0.65,
      tone: part.tone ?? "hi",
      lit: Boolean(part.lit),
      innerDetail,
      topRing,
      ticks,
      needle,
      dots,
      labelMatrix,
      center3,
    };
    partMap.set(part.id, compiled);
    return compiled;
  });

  compiledParts.sort((a, b) => a.depth - b.depth);

  const wires: CompiledIsoWire[] = [];
  for (const w of config.wires) {
    const fromP = partMap.get(w.fromPartId);
    const toP = partMap.get(w.toPartId);
    if (!fromP || !toP) continue;
    const mid: Point3 = [
      (fromP.center3[0] + toP.center3[0]) / 2,
      (fromP.center3[1] + toP.center3[1]) / 2,
      Math.max(fromP.center3[2], toP.center3[2]) + 4,
    ];
    wires.push({
      id: w.id,
      from: iso(fromP.center3, cam),
      via: [iso(mid, cam)],
      to: iso(toP.center3, cam),
      tone: w.tone,
      flow: Boolean(w.flow),
      dashed: Boolean(w.dashed),
    });
  }

  return {
    width: ISO_STAGE_WIDTH,
    height: ISO_STAGE_HEIGHT,
    cam,
    basePlate,
    ruler,
    gridDots,
    parts: compiledParts,
    wires,
  };
}
