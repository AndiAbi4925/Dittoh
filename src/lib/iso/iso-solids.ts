import {
  cameraOf,
  iso,
  pathOf,
  SHADES,
  towardViewer,
  type Flat,
  type Plan,
  type Plane,
  type Projection,
} from "@/lib/iso/iso-projection";

export interface SolidPaths {
  fill: string;
  outline: string;
  crease: string;
  top: string;
  shades: string[];
  bevel?: string;
  seamless?: boolean;
}

export interface ExtrudeOptions {
  convex?: boolean;
  bevel?: number;
}

const RADIANS = Math.PI / 180;

export function roundedPlan({ x, y, w, d, r }: Plan, steps = 8): Plane[] {
  const radius = Math.max(0, Math.min(r, w / 2, d / 2));
  const corners: [number, number, number][] = [
    [x + w - radius, y + radius, -90],
    [x + w - radius, y + d - radius, 0],
    [x + radius, y + d - radius, 90],
    [x + radius, y + radius, 180],
  ];
  const out: Plane[] = [];
  for (const [cx, cy, start] of corners) {
    const count = radius > 0 ? steps : 0;
    for (let step = 0; step <= count; step += 1) {
      const angle = (start + (count ? (90 * step) / count : 45)) * RADIANS;
      out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
    }
  }
  return out;
}

export function signedArea(points: Plane[] | Flat[]): number {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [ax, ay] = points[index]!;
    const [bx, by] = points[(index + 1) % points.length]!;
    area += ax * by - bx * ay;
  }
  return area / 2;
}

function oriented(points: Flat[]): Flat[] {
  return signedArea(points) < 0 ? [...points].reverse() : points;
}

function convexHull(points: Flat[]): Flat[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Flat[] = [];
  for (const point of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper: Flat[] = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index]!;
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function runsOf(flags: boolean[], want: boolean): number[][] {
  const count = flags.length;
  const runs: number[][] = [];
  const start = flags.findIndex(
    (flag, index) => flag !== flags[(index + count - 1) % count]
  );
  if (start < 0) {
    return flags[0] === want
      ? [Array.from({ length: count + 1 }, (_, index) => index % count)]
      : [];
  }
  let run: number[] | null = null;
  for (let step = 0; step < count; step += 1) {
    const index = (start + step) % count;
    if (flags[index] === want) {
      if (!run) run = [index];
      run.push((index + 1) % count);
    } else if (run) {
      runs.push(run);
      run = null;
    }
  }
  if (run) runs.push(run);
  return runs;
}

export function extrude(
  ring: Plane[],
  z: number,
  height: number,
  projection: Projection,
  options: ExtrudeOptions = {}
): SolidPaths {
  const convex = options.convex ?? true;
  const count = ring.length;
  const counter = signedArea(ring) > 0;
  const [vx, vy] = towardViewer(projection);
  const { sinA, cosA } = cameraOf(projection);
  const normals = ring.map(([ax, ay], index) => {
    const [bx, by] = ring[(index + 1) % count]!;
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    return (
      counter ? [dy / length, -dx / length] : [-dy / length, dx / length]
    ) as Plane;
  });
  const facing = normals.map(([nx, ny]) => nx * vx + ny * vy > 1e-9);
  const top = ring.map(([x, y]) => iso([x, y, z + height], projection));
  const bottom = ring.map(([x, y]) => iso([x, y, z], projection));
  const outline: string[] = [];
  const crease: string[] = [];
  for (const run of runsOf(facing, false)) {
    outline.push(pathOf(run.map((index) => top[index]!)));
  }
  for (const run of runsOf(facing, true)) {
    crease.push(pathOf(run.map((index) => top[index]!)));
    if (height > 0) {
      outline.push(pathOf(run.map((index) => bottom[index]!)));
    }
  }
  if (height > 0) {
    for (let index = 0; index < count; index += 1) {
      if (facing[(index + count - 1) % count] !== facing[index]) {
        outline.push(pathOf([top[index]!, bottom[index]!]));
      }
    }
  }

  let fill: string;
  if (convex) {
    fill = pathOf(convexHull([...top, ...bottom]), true);
  } else {
    const parts = [pathOf(oriented(top), true), pathOf(oriented(bottom), true)];
    for (let index = 0; index < count; index += 1) {
      if (!facing[index]) continue;
      const next = (index + 1) % count;
      parts.push(
        pathOf(
          oriented([top[index]!, top[next]!, bottom[next]!, bottom[index]!]),
          true
        )
      );
    }
    fill = parts.join("");
  }

  const buckets: string[][] = Array.from({ length: SHADES }, () => []);
  if (height > 0) {
    const [lx, ly] = [-sinA, cosA];
    for (let index = 0; index < count; index += 1) {
      if (!facing[index]) continue;
      const [nx, ny] = normals[index]!;
      const lit = (nx * lx + ny * ly + 1) / 2;
      const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)));
      const next = (index + 1) % count;
      buckets[shade]!.push(
        pathOf(
          oriented([top[index]!, top[next]!, bottom[next]!, bottom[index]!]),
          true
        )
      );
    }
  }

  let bevel: string | undefined;
  if (options.bevel && options.bevel > 0) {
    const by = options.bevel;
    const inset = ring.map(([x, y], index) => {
      const [ax, ay] = normals[(index + count - 1) % count]!;
      const [bx, by2] = normals[index]!;
      const mx = ax + bx;
      const my = ay + by2;
      const length = Math.hypot(mx, my) || 1;
      return [x - (mx / length) * by, y - (my / length) * by] as Plane;
    });
    const insetTop = inset.map(([x, y]) => iso([x, y, z + height], projection));
    bevel = runsOf(facing, true)
      .map((run) =>
        pathOf([
          top[run[0]!]!,
          ...run.slice(1, -1).map((index) => insetTop[index]!),
          top[run[run.length - 1]!]!,
        ])
      )
      .join("");
  }

  return {
    fill,
    outline: outline.join(""),
    crease: crease.join(""),
    top: pathOf(oriented(top), true),
    shades: buckets.map((paths) => paths.join("")),
    bevel,
  };
}

export function ringOf(plan: Plan, steps = 8): Plane[] {
  return roundedPlan(plan, steps);
}

export function slabOf(
  plan: Plan,
  z: number,
  height: number,
  projection: Projection,
  steps = 8,
  bevel = 0
): SolidPaths {
  return extrude(ringOf(plan, steps), z, height, projection, {
    convex: true,
    bevel,
  });
}

export function circleRing(
  cx: number,
  cy: number,
  radius: number,
  steps = 40
): Plane[] {
  return Array.from({ length: steps }, (_, step) => {
    const angle = (step / steps) * Math.PI * 2;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as Plane;
  });
}

export function cylinder(
  cx: number,
  cy: number,
  radius: number,
  z: number,
  height: number,
  projection: Projection,
  steps = 32,
  bevel = 0
): SolidPaths {
  return extrude(circleRing(cx, cy, radius, steps), z, height, projection, {
    convex: true,
    bevel,
  });
}

export function insetPlan({ x, y, w, d, r }: Plan, by: number): Plan {
  return {
    x: x + by,
    y: y + by,
    w: Math.max(1, w - by * 2),
    d: Math.max(1, d - by * 2),
    r: Math.max(0, r - by),
  };
}

export function haloOf(
  plan: Plan,
  z: number,
  height: number,
  projection: Projection
): string {
  return slabOf(plan, z, height, projection).fill;
}
