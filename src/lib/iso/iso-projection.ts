/**
 * Isometric camera & projection math adapted from wheresryan22/anatomy (MIT License).
 * Pure zero-dependency TypeScript for crisp 2.5D technical figures at 60fps.
 */

export type Flat = [number, number];
export type Point3 = [number, number, number];
export type Plane = [number, number];

export interface Projection {
  origin: Flat;
  scale: number;
  azimuth?: number;
  elevation?: number;
}

export interface Plan {
  x: number;
  y: number;
  w: number;
  d: number;
  r: number;
}

export type Tone = "hi" | "mid" | "lo" | "faint";
export type LineTone = Tone | "lit" | "red" | "green" | "blue" | "ochre";
export type KeyMark =
  | "raised"
  | "flat"
  | "lit"
  | "dim"
  | "dotted"
  | "dashed"
  | "red"
  | "green"
  | "blue"
  | "ochre";

export interface LegendKey {
  mark: KeyMark;
  label: string;
}

export const AZIMUTH = 45;
export const ELEVATION = 30;
export const SHADES = 4;

const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);

interface Camera {
  sinA: number;
  cosA: number;
  sinE: number;
  cosE: number;
  k: number;
}

export function cameraOf({
  scale,
  azimuth = AZIMUTH,
  elevation = ELEVATION,
}: Projection): Camera {
  const a = azimuth * RADIANS;
  const e = elevation * RADIANS;
  return {
    sinA: Math.sin(a),
    cosA: Math.cos(a),
    sinE: Math.sin(e),
    cosE: Math.cos(e),
    k: scale * UNIT,
  };
}

export function iso([x, y, z]: Point3, projection: Projection): Flat {
  const { origin } = projection;
  const { sinA, cosA, sinE, cosE, k } = cameraOf(projection);
  return [
    origin[0] + (x * sinA - y * cosA) * k,
    origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k,
  ];
}

export function towardViewer(projection: Projection): Plane {
  const { sinA, cosA } = cameraOf(projection);
  return [cosA, sinA];
}

export function depthOf([x, y, z]: Point3, projection: Projection): number {
  const { sinA, cosA, sinE, cosE } = cameraOf(projection);
  return (x * cosA + y * sinA) * cosE + z * sinE;
}

export function tenth(value: number): string {
  const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return text === "-0" ? "0" : text;
}

export function pathOf(points: Flat[], closed = false): string {
  if (!points.length) return "";
  return (
    points
      .map(([x, y], at) => `${at ? "L" : "M"}${tenth(x)} ${tenth(y)}`)
      .join("") + (closed ? "Z" : "")
  );
}

export function joinPaths(paths: string[]): string {
  return paths.filter(Boolean).join("");
}

export function axisVector(projection: Projection, [dx, dy, dz]: Point3): Flat {
  const origin = iso([0, 0, 0], projection);
  const moved = iso([dx, dy, dz], projection);
  return [moved[0] - origin[0], moved[1] - origin[1]];
}

const fine = (value: number) => Math.round(value * 100) / 100;
const thousandth = (value: number) => Math.round(value * 1000) / 1000;

export function translateAlong(projection: Projection, by: Point3): string {
  const [x, y] = axisVector(projection, by);
  return `translate(${fine(x)} ${fine(y)})`;
}

function axesAt(at: Plane, z: number, projection: Projection) {
  const origin = iso([at[0], at[1], z], projection);
  const along = (point: Point3): Flat => {
    const [px, py] = iso(point, projection);
    return [px - origin[0], py - origin[1]];
  };
  return {
    origin,
    x: along([at[0] + 1, at[1], z]),
    y: along([at[0], at[1] + 1, z]),
    z: along([at[0], at[1], z + 1]),
  };
}

function matrixOf(u: Flat, v: Flat, origin: Flat): string {
  return `matrix(${thousandth(u[0])} ${thousandth(u[1])} ${thousandth(v[0])} ${thousandth(v[1])} ${thousandth(origin[0])} ${thousandth(origin[1])})`;
}

export function topMatrix(
  at: Plane,
  z: number,
  projection: Projection,
  along: "x" | "y" = "x"
): string {
  const { origin, x, y } = axesAt(at, z, projection);
  return along === "x"
    ? matrixOf(x, y, origin)
    : matrixOf([-y[0], -y[1]], x, origin);
}

export function sideMatrix(
  at: Plane,
  z: number,
  projection: Projection,
  face: "left" | "right"
): string {
  const { origin, x, y, z: up } = axesAt(at, z, projection);
  const down: Flat = [-up[0], -up[1]];
  return face === "left"
    ? matrixOf(x, down, origin)
    : matrixOf([-y[0], -y[1]], down, origin);
}

export function screenRise(height: number, projection: Projection): number {
  const { cosE, k } = cameraOf(projection);
  return height * cosE * k;
}

export interface FitOptions {
  pad?: number;
  headroom?: number;
  azimuth?: number;
  elevation?: number;
}

export function fitCamera(
  points: Point3[],
  width: number,
  height: number,
  options: FitOptions = {}
): Projection {
  const pad = options.pad ?? 28;
  const headroom = options.headroom ?? 0;
  const azimuth = options.azimuth ?? AZIMUTH;
  const elevation = options.elevation ?? ELEVATION;
  const unit: Projection = { origin: [0, 0], scale: 1, azimuth, elevation };
  const flat = points.map((p) => iso(p, unit));
  if (flat.length === 0) {
    return { origin: [width / 2, height / 2], scale: 1, azimuth, elevation };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of flat) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(1e-3, maxX - minX);
  const spanY = Math.max(1e-3, maxY - minY);
  const availW = Math.max(10, width - pad * 2);
  const availH = Math.max(10, height - pad * 2 - headroom);
  const scale = Math.min(availW / spanX, availH / spanY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return {
    origin: [width / 2 - cx * scale, pad + headroom + availH / 2 - cy * scale],
    scale,
    azimuth,
    elevation,
  };
}
