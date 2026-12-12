import type { StickerFinishId } from "@/lib/image/sticker-types";

export const STICKER_FINISH_OPTIONS: ReadonlyArray<{
  id: StickerFinishId;
  label: string;
  tagline: string;
}> = [
  { id: "matte", label: "Matte Vinyl", tagline: "Low-glare satin vinyl coat" },
  { id: "glossy", label: "Glossy Coat", tagline: "Crisp specular highlight streak" },
  {
    id: "holographic",
    label: "Holo Foil",
    tagline: "Prismatic rainbow foil shimmer",
  },
  { id: "paper", label: "Kraft Paper", tagline: "Warm tactile paper fiber grain" },
];

export function applyStickerFinishOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  finish: StickerFinishId,
  phase01 = 0
): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";

  if (finish === "matte") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(255, 252, 245, 0.1)");
    grad.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    grad.addColorStop(1, "rgba(31, 26, 20, 0.08)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (finish === "glossy") {
    const shift = (phase01 - 0.5) * width * 0.25;
    const grad = ctx.createLinearGradient(
      shift,
      0,
      width + shift,
      height * 0.85
    );
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.28, "rgba(255,255,255,0.06)");
    grad.addColorStop(0.38, "rgba(255,255,255,0.44)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.08)");
    grad.addColorStop(0.58, "rgba(255,255,255,0.22)");
    grad.addColorStop(0.66, "rgba(255,255,255,0)");
    grad.addColorStop(1, "rgba(15,12,10,0.09)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (finish === "holographic") {
    const shift = Math.sin(phase01 * Math.PI * 2) * width * 0.16;
    const holo = ctx.createLinearGradient(
      shift - width * 0.1,
      0,
      width * 1.1 + shift,
      height
    );
    holo.addColorStop(0, "rgba(255, 110, 199, 0.26)");
    holo.addColorStop(0.2, "rgba(255, 224, 102, 0.24)");
    holo.addColorStop(0.4, "rgba(102, 240, 178, 0.24)");
    holo.addColorStop(0.6, "rgba(86, 196, 255, 0.26)");
    holo.addColorStop(0.8, "rgba(190, 132, 255, 0.26)");
    holo.addColorStop(1, "rgba(255, 130, 170, 0.22)");
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, width, height);

    // Metallic diagonal sheen streak
    const sheen = ctx.createLinearGradient(0, height, width, 0);
    sheen.addColorStop(0.32, "rgba(255,255,255,0)");
    sheen.addColorStop(0.48, "rgba(255,255,255,0.34)");
    sheen.addColorStop(0.62, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  // Uncoated warm paper speckle grain
  ctx.fillStyle = "rgba(130, 104, 72, 0.07)";
  ctx.fillRect(0, 0, width, height);
  let seed = 48271;
  const count = Math.min(2800, Math.round((width * height) / 180));
  for (let i = 0; i < count; i += 1) {
    seed = (seed * 16807) % 2147483647;
    const px = seed % width;
    seed = (seed * 16807) % 2147483647;
    const py = seed % height;
    const light = (seed & 1) === 0;
    ctx.fillStyle = light
      ? "rgba(255, 250, 240, 0.14)"
      : "rgba(31, 26, 20, 0.1)";
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}
