export interface StampGeometry {
  outerX: number;
  outerY: number;
  outerW: number;
  outerH: number;
  toothRadius: number;
  horizontalTeeth: number;
  verticalTeeth: number;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
}

export function computeStampGeometry(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  toothSizePx: number,
  borderPx: number
): StampGeometry {
  const clampedTooth = Math.max(8, Math.min(28, Math.round(toothSizePx)));
  const pitch = clampedTooth * 2.15;
  const horizontalTeeth = Math.max(4, Math.floor((boxW - clampedTooth * 2) / pitch));
  const verticalTeeth = Math.max(4, Math.floor((boxH - clampedTooth * 2) / pitch));
  const inset = Math.max(clampedTooth + 10, borderPx + clampedTooth * 0.7);

  return {
    outerX: boxX,
    outerY: boxY,
    outerW: boxW,
    outerH: boxH,
    toothRadius: clampedTooth * 0.52,
    horizontalTeeth,
    verticalTeeth,
    innerX: boxX + inset,
    innerY: boxY + inset,
    innerW: Math.max(32, boxW - inset * 2),
    innerH: Math.max(32, boxH - inset * 2),
  };
}

export function computeStampPerforationCenters(
  geo: StampGeometry
): ReadonlyArray<{ x: number; y: number }> {
  const holes: Array<{ x: number; y: number }> = [];
  const stepX = geo.outerW / (geo.horizontalTeeth + 1);
  const stepY = geo.outerH / (geo.verticalTeeth + 1);

  for (let i = 1; i <= geo.horizontalTeeth; i += 1) {
    const x = geo.outerX + stepX * i;
    holes.push({ x, y: geo.outerY });
    holes.push({ x, y: geo.outerY + geo.outerH });
  }
  for (let j = 1; j <= geo.verticalTeeth; j += 1) {
    const y = geo.outerY + stepY * j;
    holes.push({ x: geo.outerX, y });
    holes.push({ x: geo.outerX + geo.outerW, y });
  }
  return holes;
}

export function punchStampPerforations(
  ctx: CanvasRenderingContext2D,
  geo: StampGeometry
): void {
  const centers = computeStampPerforationCenters(geo);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000000";
  for (const pt of centers) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, geo.toothRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Punch small corner notches so corners look freshly torn
  const cornerR = geo.toothRadius * 0.62;
  const corners = [
    { x: geo.outerX, y: geo.outerY },
    { x: geo.outerX + geo.outerW, y: geo.outerY },
    { x: geo.outerX, y: geo.outerY + geo.outerH },
    { x: geo.outerX + geo.outerW, y: geo.outerY + geo.outerH },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, cornerR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStampTypographyAndPostmark(
  ctx: CanvasRenderingContext2D,
  geo: StampGeometry,
  options: {
    title: string;
    value: string;
    inkHex: string;
    showPostmark: boolean;
  }
): void {
  const ink = options.inkHex || "#1f1a14";
  const topBandH = Math.max(18, geo.innerY - geo.outerY - geo.toothRadius);

  ctx.save();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;

  // Inner thin engraved hairline around artwork window
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.72;
  ctx.strokeRect(
    geo.innerX - 4,
    geo.innerY - 4,
    geo.innerW + 8,
    geo.innerH + 8
  );

  // Header caption inside top paper margin
  const fontSize = Math.max(10, Math.min(18, Math.round(topBandH * 0.45)));
  ctx.globalAlpha = 0.88;
  ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.textBaseline = "middle";
  const textY = geo.outerY + geo.toothRadius + topBandH * 0.5;

  if (options.title.trim()) {
    ctx.textAlign = "left";
    ctx.fillText(options.title.trim().toUpperCase(), geo.innerX, textY);
  }
  if (options.value.trim()) {
    ctx.textAlign = "right";
    ctx.fillText(
      options.value.trim().toUpperCase(),
      geo.innerX + geo.innerW,
      textY
    );
  }

  // Optional circular postmark ink cancellation in top-right corner
  if (options.showPostmark) {
    const px = geo.innerX + geo.innerW - Math.min(54, geo.innerW * 0.14);
    const py = geo.innerY + Math.min(54, geo.innerH * 0.16);
    const pr = Math.max(24, Math.min(46, geo.innerW * 0.1));

    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(px, py, pr * 0.74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `600 ${Math.max(8, Math.round(pr * 0.24))}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText("LOCAL", px, py - pr * 0.14);
    ctx.fillText("POST", px, py + pr * 0.2);

    // Three wavy cancellation lines extending left of postmark circle
    for (let w = -1; w <= 1; w += 1) {
      ctx.beginPath();
      const wy = py + w * (pr * 0.36);
      for (let s = 0; s <= 18; s += 1) {
        const sx = px - pr - s * (pr * 0.16);
        const sy = wy + Math.sin(s * 0.9) * 3.5;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}
