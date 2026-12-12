import type { StickerPreviewBackdrop } from "@/lib/image/sticker-types";

export function drawStickerPreviewBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  backdrop: StickerPreviewBackdrop
): void {
  if (backdrop === "checker") {
    const cell = 20;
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

  if (backdrop === "paper") {
    ctx.fillStyle = "#f7f2ea";
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (backdrop === "dark") {
    ctx.fillStyle = "#1b1815";
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Warm cork desk mat
  ctx.fillStyle = "#c9a678";
  ctx.fillRect(0, 0, width, height);
  let seed = 9187;
  const specks = Math.min(2400, Math.round((width * height) / 260));
  for (let i = 0; i < specks; i += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % width;
    seed = (seed * 16807) % 2147483647;
    const y = seed % height;
    ctx.fillStyle =
      (seed & 1) === 0 ? "rgba(84, 54, 28, 0.14)" : "rgba(255, 240, 212, 0.16)";
    ctx.fillRect(x, y, 2, 2);
  }
}

/**
 * Simulates a tactile vinyl corner peel lift in the bottom-right corner
 * masked onto the sticker's existing alpha channel.
 */
export function applyStickerPeelHighlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  peelAmount: number,
  borderHex: string
): void {
  const pct = Math.max(0, Math.min(100, peelAmount));
  if (pct <= 0) {
    return;
  }

  const ratio = pct / 100;
  const foldSize = Math.min(width, height) * (0.08 + ratio * 0.16);
  const rx = width - foldSize;
  const by = height - foldSize;

  ctx.save();
  ctx.globalCompositeOperation = "source-atop";

  // Soft fold shadow band just above the diagonal crease
  const crease = ctx.createLinearGradient(
    rx - foldSize * 0.35,
    by - foldSize * 0.35,
    width,
    height
  );
  crease.addColorStop(0, "rgba(31, 26, 20, 0)");
  crease.addColorStop(0.45, `rgba(31, 26, 20, ${(0.22 * ratio).toFixed(2)})`);
  crease.addColorStop(0.54, "rgba(255, 255, 255, 0.38)");
  crease.addColorStop(0.64, borderHex);
  crease.addColorStop(1, "rgba(255, 255, 255, 0.7)");

  ctx.fillStyle = crease;
  ctx.beginPath();
  ctx.moveTo(rx - foldSize * 0.4, height);
  ctx.lineTo(width, by - foldSize * 0.4);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
