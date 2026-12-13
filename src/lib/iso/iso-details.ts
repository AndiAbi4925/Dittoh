import {
  depthOf,
  iso,
  pathOf,
  towardViewer,
  type Flat,
  type Plan,
  type Plane,
  type Point3,
  type Projection,
} from "@/lib/iso/iso-projection";
import {
  circleRing,
  ringOf,
  runsOf,
  signedArea,
} from "@/lib/iso/iso-solids";

export interface Ticks {
  minor: string;
  major: string;
}

export function onTop(
  points: Plane[],
  z: number,
  projection: Projection,
  closed = false
): string {
  return pathOf(
    points.map(([x, y]) => iso([x, y, z], projection)),
    closed
  );
}

export function planOutline(
  plan: Plan,
  z: number,
  projection: Projection,
  steps = 8
): string {
  return onTop(ringOf(plan, steps), z, projection, true);
}

export function lineOnTop(
  from: Plane,
  to: Plane,
  z: number,
  projection: Projection
): string {
  return onTop([from, to], z, projection);
}

export function segment(
  from: Point3,
  to: Point3,
  projection: Projection
): string {
  return pathOf([iso(from, projection), iso(to, projection)]);
}

export function rise(
  at: Plane,
  from: number,
  to: number,
  projection: Projection
): string {
  return segment([at[0], at[1], from], [at[0], at[1], to], projection);
}

export function ring(
  cx: number,
  cy: number,
  radius: number,
  z: number,
  projection: Projection,
  steps = 40
): string {
  return onTop(circleRing(cx, cy, radius, steps), z, projection, true);
}

export function pointsAt(points: Point3[], projection: Projection): Flat[] {
  return points.map((point) => iso(point, projection));
}

export function dotGrid(
  x: number,
  y: number,
  columns: number,
  rows: number,
  gap: number,
  z: number,
  projection: Projection
): Flat[] {
  const dots: Flat[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      dots.push(iso([x + column * gap, y + row * gap, z], projection));
    }
  }
  return dots;
}

export function corners({ x, y, w, d }: Plan, inset = 0): Plane[] {
  return [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + d - inset],
    [x + w - inset, y + d - inset],
  ];
}

export function boxCorners({ x, y, w, d }: Plan, z0: number, z1: number): Point3[] {
  const out: Point3[] = [];
  for (const px of [x, x + w]) {
    for (const py of [y, y + d]) {
      for (const z of [z0, z1]) {
        out.push([px, py, z]);
      }
    }
  }
  return out;
}

export function byDepth(
  points: Plane[],
  projection: Projection,
  z = 0
): Plane[] {
  return [...points].sort(
    (a, b) =>
      depthOf([a[0], a[1], z], projection) - depthOf([b[0], b[1], z], projection)
  );
}

export function knurl(
  cx: number,
  cy: number,
  radius: number,
  z0: number,
  z1: number,
  count: number,
  projection: Projection,
  inset = 0.4
): string {
  const [vx, vy] = towardViewer(projection);
  const lines: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    if (nx * vx + ny * vy < 0.15) continue;
    lines.push(
      segment(
        [cx + radius * nx, cy + radius * ny, z0 + inset],
        [cx + radius * nx, cy + radius * ny, z1 - inset],
        projection
      )
    );
  }
  return lines.join("");
}

export function sideArc(
  cx: number,
  cy: number,
  radius: number,
  z: number,
  projection: Projection,
  steps = 24
): string {
  const [vx, vy] = towardViewer(projection);
  const facing = Math.atan2(vy, vx);
  const points: Flat[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const angle = facing - Math.PI / 2 + (step / steps) * Math.PI;
    points.push(
      iso([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z], projection)
    );
  }
  return pathOf(points);
}

export function ringSeam(
  ringPts: Plane[],
  z: number,
  projection: Projection
): string {
  const count = ringPts.length;
  const counter = signedArea(ringPts) > 0;
  const [vx, vy] = towardViewer(projection);
  const facing = ringPts.map(([ax, ay], index) => {
    const [bx, by] = ringPts[(index + 1) % count]!;
    const dx = bx - ax;
    const dy = by - ay;
    const [nx, ny] = counter ? [dy, -dx] : [-dy, dx];
    return nx * vx + ny * vy > 1e-9;
  });
  return runsOf(facing, true)
    .map((run) =>
      pathOf(
        run.map((index) => iso([ringPts[index]![0], ringPts[index]![1], z], projection))
      )
    )
    .join("");
}

export function sideSeam(
  plan: Plan,
  z: number,
  projection: Projection,
  steps = 8
): string {
  return ringSeam(ringOf(plan, steps), z, projection);
}

export function coil(
  from: number,
  to: number,
  center: Plane,
  radius: number,
  turns: number,
  axis: "x" | "y" | "z",
  projection: Projection,
  perTurn = 16
): { back: string; front: string } {
  const count = Math.max(1, Math.round(turns * perTurn));
  const back: string[] = [];
  const front: string[] = [];
  let run: Flat[] = [];
  let near: boolean | null = null;
  for (let index = 0; index <= count; index += 1) {
    const share = index / count;
    const angle = share * turns * Math.PI * 2;
    const u = radius * Math.cos(angle);
    const v = radius * Math.sin(angle);
    const along = from + (to - from) * share;
    const point: Point3 =
      axis === "x"
        ? [along, center[0] + u, center[1] + v]
        : axis === "y"
          ? [center[0] + u, along, center[1] + v]
          : [center[0] + u, center[1] + v, along];
    const normal: Point3 =
      axis === "x"
        ? [0, Math.cos(angle), Math.sin(angle)]
        : axis === "y"
          ? [Math.cos(angle), 0, Math.sin(angle)]
          : [Math.cos(angle), Math.sin(angle), 0];
    const facing = depthOf(normal, projection) > 0;
    const flat = iso(point, projection);
    if (near === null) near = facing;
    if (facing !== near) {
      run.push(flat);
      (near ? front : back).push(pathOf(run));
      run = [flat];
      near = facing;
      continue;
    }
    run.push(flat);
  }
  if (run.length > 1) (near ? front : back).push(pathOf(run));
  return { back: back.join(""), front: front.join("") };
}

export function topTicks(
  from: number,
  to: number,
  step: number,
  every: number,
  edge: number,
  z: number,
  lengths: [number, number],
  projection: Projection,
  axis: "x" | "y" = "x"
): Ticks {
  const minor: string[] = [];
  const major: string[] = [];
  const first = Math.ceil(from / step) * step;
  for (
    let at = first, index = Math.round(first / step);
    at <= to + 1e-9;
    at += step, index += 1
  ) {
    const big = index % every === 0;
    const length = big ? lengths[1] : lengths[0];
    const a: Plane = axis === "x" ? [at, edge] : [edge, at];
    const b: Plane = axis === "x" ? [at, edge + length] : [edge + length, at];
    (big ? major : minor).push(lineOnTop(a, b, z, projection));
  }
  return { minor: minor.join(""), major: major.join("") };
}

export function radialTicks(
  cx: number,
  cy: number,
  radius: number,
  count: number,
  every: number,
  z: number,
  lengths: [number, number],
  projection: Projection,
  from = 0,
  span = Math.PI * 2
): Ticks {
  const minor: string[] = [];
  const major: string[] = [];
  const closed = Math.abs(span - Math.PI * 2) < 1e-9;
  const steps = closed ? count : count + 1;
  for (let index = 0; index < steps; index += 1) {
    const angle = from + (index / count) * span;
    const big = index % every === 0;
    const inner = radius - (big ? lengths[1] : lengths[0]);
    const sx = Math.sin(angle);
    const sy = -Math.cos(angle);
    (big ? major : minor).push(
      lineOnTop(
        [cx + sx * inner, cy + sy * inner],
        [cx + sx * radius, cy + sy * radius],
        z,
        projection
      )
    );
  }
  return { minor: minor.join(""), major: major.join("") };
}
