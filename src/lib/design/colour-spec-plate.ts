import type { ColourAtlasReport } from "@/lib/design/colour-engine";

export interface ColourScaleStep {
  step: number;
  hex: string;
  oklch: string;
}

/**
 * Renders a crisp 1600x920 editorial colour specimen card onto an offscreen canvas
 * for embedding into A4/Letter Brand Colour Spec Sheet PDFs.
 */
export function renderColourSpecimenCanvas(
  canvas: HTMLCanvasElement,
  report: ColourAtlasReport,
  scale: readonly ColourScaleStep[],
  harmony: readonly string[]
): void {
  const w = 1600;
  const h = 920;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#fbf8f3";
  ctx.fillRect(0, 0, w, h);

  // Primary swatch hero block
  const heroX = 56;
  const heroY = 56;
  const heroW = 940;
  const heroH = 440;
  ctx.fillStyle = report.hex;
  ctx.fillRect(heroX, heroY, heroW, heroH);
  ctx.strokeStyle = "#cfc6b8";
  ctx.lineWidth = 2;
  ctx.strokeRect(heroX, heroY, heroW, heroH);

  // Right column WCAG contrast specimens
  const rightX = 1032;
  const rightW = w - rightX - 56;

  // On white card
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(rightX, heroY, rightW, 206);
  ctx.strokeStyle = "#cfc6b8";
  ctx.strokeRect(rightX, heroY, rightW, 206);
  ctx.fillStyle = report.hex;
  ctx.font = "600 44px Georgia, serif";
  ctx.fillText("Aa Specimen", rightX + 28, heroY + 86);
  ctx.font = "600 22px monospace";
  ctx.fillText(
    `ON WHITE  ${report.contrastWhite}:1  (${report.aaaWhite ? "AAA" : report.aaWhite ? "AA" : "LOW"})`,
    rightX + 28,
    heroY + 156
  );

  // On dark ink card
  const darkY = heroY + 234;
  ctx.fillStyle = "#1f1a14";
  ctx.fillRect(rightX, darkY, rightW, 206);
  ctx.fillStyle = report.hex;
  ctx.font = "600 44px Georgia, serif";
  ctx.fillText("Aa Specimen", rightX + 28, darkY + 86);
  ctx.font = "600 22px monospace";
  ctx.fillText(
    `ON INK  ${report.contrastBlack}:1  (${report.aaaBlack ? "AAA" : report.aaBlack ? "AA" : "LOW"})`,
    rightX + 28,
    darkY + 156
  );

  // Harmony row
  const harmY = 540;
  ctx.fillStyle = "#655c4f";
  ctx.font = "600 20px monospace";
  ctx.fillText("OKLCH HARMONY PALETTE", heroX, harmY);
  const harmCount = Math.max(1, harmony.length);
  const harmGap = 16;
  const harmW = (w - heroX * 2 - harmGap * (harmCount - 1)) / harmCount;
  harmony.forEach((swatch, idx) => {
    const sx = heroX + idx * (harmW + harmGap);
    ctx.fillStyle = swatch;
    ctx.fillRect(sx, harmY + 18, harmW, 92);
    ctx.strokeStyle = "#cfc6b8";
    ctx.strokeRect(sx, harmY + 18, harmW, 92);
    ctx.fillStyle = "#1f1a14";
    ctx.font = "600 18px monospace";
    ctx.fillText(swatch.toUpperCase(), sx, harmY + 136);
  });

  // Tailwind 50-950 scale strip
  const scaleY = 720;
  ctx.fillStyle = "#655c4f";
  ctx.font = "600 20px monospace";
  ctx.fillText("TAILWIND OKLCH SCALE (50 - 950)", heroX, scaleY);
  const stepCount = Math.max(1, scale.length);
  const stepGap = 10;
  const stepW = (w - heroX * 2 - stepGap * (stepCount - 1)) / stepCount;
  scale.forEach((entry, idx) => {
    const sx = heroX + idx * (stepW + stepGap);
    ctx.fillStyle = entry.hex;
    ctx.fillRect(sx, scaleY + 18, stepW, 92);
    ctx.strokeStyle = "#cfc6b8";
    ctx.strokeRect(sx, scaleY + 18, stepW, 92);
    ctx.fillStyle = "#1f1a14";
    ctx.font = "600 16px monospace";
    ctx.fillText(String(entry.step), sx, scaleY + 132);
    ctx.fillStyle = "#655c4f";
    ctx.font = "500 14px monospace";
    ctx.fillText(entry.hex.toUpperCase(), sx, scaleY + 152);
  });
}
