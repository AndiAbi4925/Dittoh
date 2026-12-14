import { MINI_ZINE_SLOTS, type ImposePaperSize } from "@/lib/pdf/impose-engine";

/**
 * Renders a crisp 1600x1040 architectural folding & imposition diagram
 * onto a canvas for embedding inside Dittoh's A4/Letter Print Spec Sheet PDF.
 */
export function renderZineProofCanvas(
  canvas: HTMLCanvasElement,
  paper: ImposePaperSize,
  filledPages: readonly boolean[],
  drawGuides: boolean
): void {
  const w = 1600;
  const h = 1040;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#fbf8f3";
  ctx.fillRect(0, 0, w, h);

  const sheetX = 88;
  const sheetY = 92;
  const sheetW = w - sheetX * 2;
  const sheetH = h - sheetY * 2 - 44;

  // Outer imposed sheet
  ctx.fillStyle = "#f7f2ea";
  ctx.fillRect(sheetX, sheetY, sheetW, sheetH);
  ctx.strokeStyle = "#1f1a14";
  ctx.lineWidth = 3;
  ctx.strokeRect(sheetX, sheetY, sheetW, sheetH);

  const cellW = sheetW / 4;
  const cellH = sheetH / 2;

  MINI_ZINE_SLOTS.forEach((slotDef, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = sheetX + col * cellW;
    const cy = sheetY + row * cellH;
    const isFilled = Boolean(filledPages[slotDef.pageNumber - 1]);

    ctx.fillStyle = isFilled ? "#f2e5d8" : "#fbf8f3";
    ctx.fillRect(cx + 12, cy + 12, cellW - 24, cellH - 24);
    ctx.strokeStyle = isFilled ? "#d65530" : "#cfc6b8";
    ctx.lineWidth = isFilled ? 2.5 : 1.5;
    ctx.strokeRect(cx + 12, cy + 12, cellW - 24, cellH - 24);

    ctx.save();
    ctx.translate(cx + cellW / 2, cy + cellH / 2);
    if (slotDef.upsideDown) {
      ctx.rotate(Math.PI);
    }
    ctx.fillStyle = "#1f1a14";
    ctx.textAlign = "center";
    ctx.font = "600 32px Georgia, serif";
    ctx.fillText(`Page ${slotDef.pageNumber}`, 0, -10);
    ctx.fillStyle = isFilled ? "#d65530" : "#655c4f";
    ctx.font = "600 18px monospace";
    ctx.fillText(
      isFilled ? "ARTWORK STAGED" : "EMPTY SLOT",
      0,
      28
    );
    ctx.fillStyle = "#867b6a";
    ctx.font = "500 16px monospace";
    ctx.fillText(
      slotDef.upsideDown ? "AUTO-ROTATE 180 DEG" : "UPRIGHT ORIENTATION",
      0,
      58
    );
    ctx.restore();
  });

  if (drawGuides) {
    // Dashed fold lines
    ctx.save();
    ctx.strokeStyle = "#867b6a";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    for (let c = 1; c < 4; c += 1) {
      ctx.beginPath();
      ctx.moveTo(sheetX + c * cellW, sheetY);
      ctx.lineTo(sheetX + c * cellW, sheetY + sheetH);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(sheetX, sheetY + cellH);
    ctx.lineTo(sheetX + sheetW, sheetY + cellH);
    ctx.stroke();
    ctx.restore();

    // Solid signal-orange center slit between columns 1 and 3
    ctx.strokeStyle = "#d65530";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sheetX + cellW, sheetY + cellH);
    ctx.lineTo(sheetX + cellW * 3, sheetY + cellH);
    ctx.stroke();

    ctx.fillStyle = "#d65530";
    ctx.font = "700 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("CENTER CUT SLIT (2 PANELS)", sheetX + sheetW / 2, sheetY + cellH - 12);
  }

  // Footer caption
  ctx.fillStyle = "#655c4f";
  ctx.textAlign = "left";
  ctx.font = "600 19px monospace";
  ctx.fillText(
    `SINGLE-SHEET 8-PAGE IMPOSITION MAP  |  ${paper.toUpperCase()} LANDSCAPE  |  FOLD LENGTHWISE, CUT CENTER SLIT`,
    sheetX,
    h - 36
  );
}
