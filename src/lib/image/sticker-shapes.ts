import type { StickerShapeId } from "@/lib/image/sticker-types";

export interface Point2D {
  x: number;
  y: number;
}

export interface StickerShapeMeta {
  id: StickerShapeId;
  label: string;
  aspectRatio: number;
  glyph: string;
}

export const STICKER_SHAPES: readonly StickerShapeMeta[] = [
  { id: "circle", label: "Circle", aspectRatio: 1, glyph: "O" },
  { id: "square", label: "Square", aspectRatio: 1, glyph: "[]" },
  { id: "vertical", label: "Vertical Card", aspectRatio: 0.78, glyph: "[]" },
  { id: "star", label: "Starburst", aspectRatio: 1, glyph: "*" },
  { id: "hexagon", label: "Hexagon", aspectRatio: 1.08, glyph: "<>" },
  { id: "scalloped", label: "Scallop Seal", aspectRatio: 1, glyph: "@" },
  { id: "pill", label: "Pill Badge", aspectRatio: 1.55, glyph: "()" },
];

export function computePolygonVertices(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  startAngleRad = -Math.PI / 2
): Point2D[] {
  const count = Math.max(3, Math.round(sides));
  const points: Point2D[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = startAngleRad + (i * Math.PI * 2) / count;
    points.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }
  return points;
}

export function computeStarVertices(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  pointsCount = 8
): Point2D[] {
  const count = Math.max(4, Math.round(pointsCount));
  const pts: Point2D[] = [];
  for (let i = 0; i < count * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / count;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return pts;
}

export function computeShapeBounds(
  shape: StickerShapeId,
  boxWidth: number,
  boxHeight: number
): { width: number; height: number } {
  const meta = STICKER_SHAPES.find((s) => s.id === shape);
  const ratio = meta?.aspectRatio ?? 1;
  if (ratio >= 1) {
    const w = Math.min(boxWidth, boxHeight * ratio);
    return { width: w, height: w / ratio };
  }
  const h = Math.min(boxHeight, boxWidth / ratio);
  return { width: h * ratio, height: h };
}

export function traceStickerShapePath(
  ctx: CanvasRenderingContext2D,
  shape: StickerShapeId,
  cx: number,
  cy: number,
  width: number,
  height: number
): void {
  const rx = width / 2;
  const ry = height / 2;
  const minR = Math.min(rx, ry);

  ctx.beginPath();

  if (shape === "circle") {
    ctx.arc(cx, cy, minR, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === "square" || shape === "vertical") {
    const radius = Math.min(width, height) * 0.14;
    ctx.roundRect(cx - rx, cy - ry, width, height, radius);
    ctx.closePath();
    return;
  }

  if (shape === "pill") {
    const radius = Math.min(rx, ry);
    ctx.roundRect(cx - rx, cy - ry, width, height, radius);
    ctx.closePath();
    return;
  }

  if (shape === "hexagon") {
    const verts = computePolygonVertices(cx, cy, minR, 6, -Math.PI / 6);
    verts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    return;
  }

  if (shape === "star") {
    const verts = computeStarVertices(cx, cy, minR, minR * 0.68, 10);
    verts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    return;
  }

  // Scalloped seal with 18 smooth circular lobes
  const lobes = 18;
  const baseR = minR * 0.89;
  const amp = minR * 0.11;
  const steps = lobes * 10;
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const r = baseR + Math.abs(Math.sin((theta * lobes) / 2)) * amp;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
