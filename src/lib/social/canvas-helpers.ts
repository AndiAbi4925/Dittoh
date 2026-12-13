import { addEasedColorStops } from "@/lib/design/eased-gradients";
import type {
  SocialBackdropMode,
  SocialSurfacePalette,
} from "@/lib/social/mockup-types";

/**
 * Pure word-wrapping helper (also unit-testable without a Canvas DOM).
 */
export function wrapTextByMeasure(
  text: string,
  maxWidth: number,
  measure: (segment: string) => number,
  maxLines = 6
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }
  const lines: string[] = [];
  let current = words[0]!;

  for (let i = 1; i < words.length; i += 1) {
    const word = words[i]!;
    const candidate = `${current} ${word}`;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(" ");
        lines.push(rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

export function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 6
): string[] {
  return wrapTextByMeasure(
    text,
    maxWidth,
    (seg) => ctx.measureText(seg).width,
    maxLines
  );
}

export function extractInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "DT";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function drawAvatarCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  displayName: string,
  accentHex: string,
  avatarCanvas?: HTMLCanvasElement | null
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarCanvas) {
    const s = Math.min(avatarCanvas.width, avatarCanvas.height);
    const sx = (avatarCanvas.width - s) / 2;
    const sy = (avatarCanvas.height - s) / 2;
    ctx.drawImage(
      avatarCanvas,
      sx,
      sy,
      s,
      s,
      cx - radius,
      cy - radius,
      radius * 2,
      radius * 2
    );
  } else {
    ctx.fillStyle = accentHex;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#fbf8f3";
    ctx.font = `700 ${Math.round(radius * 0.78)}px "Inter Tight", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(extractInitials(displayName), cx, cy + 1);
  }
  ctx.restore();
}

export function drawVerifiedCheckBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  accentHex: string
): void {
  ctx.save();
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#fbf8f3";
  ctx.lineWidth = Math.max(2, radius * 0.24);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy + radius * 0.02);
  ctx.lineTo(cx - radius * 0.1, cy + radius * 0.34);
  ctx.lineTo(cx + radius * 0.44, cy - radius * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function drawStarVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  filled: boolean,
  fillHex: string,
  emptyHex: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? fillHex : emptyHex;
  ctx.fill();
  ctx.restore();
}

export function drawLocationPinVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  accentHex: string
): void {
  ctx.save();
  const r = size * 0.38;
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.35, r, Math.PI * 0.85, Math.PI * 2.15, false);
  ctx.lineTo(cx, cy + size * 0.48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fbf8f3";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.35, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSurfacePanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  palette: SocialSurfacePalette,
  shadowDepth: number
): void {
  ctx.save();
  if (shadowDepth > 0) {
    ctx.shadowColor = "rgba(22, 18, 14, 0.24)";
    ctx.shadowBlur = shadowDepth * 1.4;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(shadowDepth * 0.45);
  }
  ctx.fillStyle = palette.cardBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

export function drawSocialBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: SocialBackdropMode,
  accentHex: string
): void {
  if (mode === "checker") {
    const cell = 22;
    ctx.fillStyle = "#f2ece2";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#e6dfd2";
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        if (((x / cell + y / cell) & 1) === 0) {
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
    return;
  }

  if (mode === "paper") {
    ctx.fillStyle = "#f7f2ea";
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (mode === "dark") {
    ctx.fillStyle = "#161412";
    ctx.fillRect(0, 0, width, height);
    return;
  }

  ctx.fillStyle = "#f7f2ea";
  ctx.fillRect(0, 0, width, height);

  const grad = addEasedColorStops(
    ctx.createLinearGradient(0, 0, width, height),
    accentHex,
    "#f7f2ea",
    0.34,
    0
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}
