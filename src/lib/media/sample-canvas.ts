import { addEasedColorStops } from "@/lib/design/eased-gradients";

/**
 * Zero-blank-canvas procedural starter artwork generators for Dittoh v4.1 studios.
 * Everything renders 100% deterministically in pure Canvas 2D with zero network assets.
 */

export function createEditorialStillLifePixels(
  width = 720,
  height = 540
): { rgba: Uint8ClampedArray; width: number; height: number } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      rgba: new Uint8ClampedArray(width * height * 4),
      width,
      height,
    };
  }

  // Warm studio cubic-eased gradient backdrop (zero linear banding)
  const bg = addEasedColorStops(
    ctx.createLinearGradient(0, 0, width, height),
    "#f5eee2",
    "#a6957e"
  );
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Studio horizon plinth
  const plinthY = Math.round(height * 0.68);
  const floorGrad = addEasedColorStops(
    ctx.createLinearGradient(0, plinthY, 0, height),
    "#5e5347",
    "#1e1914"
  );
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, plinthY, width, height - plinthY);

  // Soft cast ellipse shadow
  ctx.save();
  ctx.fillStyle = "rgba(22, 16, 12, 0.45)";
  ctx.beginPath();
  ctx.ellipse(width * 0.48, plinthY + 26, width * 0.24, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Architectural monolith block on the right
  const monoX = Math.round(width * 0.54);
  const monoY = Math.round(height * 0.16);
  const monoW = Math.round(width * 0.22);
  const monoH = Math.round(plinthY - monoY + 12);
  const monoGrad = ctx.createLinearGradient(monoX, monoY, monoX + monoW, monoY);
  monoGrad.addColorStop(0, "#29221c");
  monoGrad.addColorStop(0.65, "#4e4338");
  monoGrad.addColorStop(1, "#877664");
  ctx.fillStyle = monoGrad;
  ctx.fillRect(monoX, monoY, monoW, monoH);

  // Highlighted architectural arch window inside monolith
  ctx.fillStyle = "#f7f2ea";
  ctx.beginPath();
  ctx.arc(monoX + monoW * 0.5, monoY + monoW * 0.55, monoW * 0.24, Math.PI, 0);
  ctx.lineTo(monoX + monoW * 0.74, monoY + monoH * 0.75);
  ctx.lineTo(monoX + monoW * 0.26, monoY + monoH * 0.75);
  ctx.closePath();
  ctx.fill();

  // Shaded primary sphere on the left-center for rich halftone tonal range
  const sx = width * 0.37;
  const sy = height * 0.46;
  const sr = Math.min(width, height) * 0.25;
  const sphereGrad = ctx.createRadialGradient(
    sx - sr * 0.36,
    sy - sr * 0.36,
    sr * 0.08,
    sx,
    sy,
    sr
  );
  sphereGrad.addColorStop(0, "#fffdf9");
  sphereGrad.addColorStop(0.35, "#e5895e");
  sphereGrad.addColorStop(0.72, "#7f3622");
  sphereGrad.addColorStop(1, "#1b1410");
  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();

  // Crisp Swiss index mark
  ctx.fillStyle = "#1f1a14";
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText("DITTOH // EDITION 04", 36, 48);
  ctx.fillStyle = "#d65530";
  ctx.fillRect(36, 58, 48, 4);

  const imgData = ctx.getImageData(0, 0, width, height);
  canvas.width = 0;
  canvas.height = 0;

  return {
    rgba: new Uint8ClampedArray(imgData.data),
    width,
    height,
  };
}

export function createDemoScreenshotCanvas(
  width = 1200,
  height = 760
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }

  // Warm paper interface mockup
  ctx.fillStyle = "#f7f2ea";
  ctx.fillRect(0, 0, width, height);

  // Subtle top bar
  ctx.fillStyle = "#f2ece2";
  ctx.fillRect(0, 0, width, 64);
  ctx.fillStyle = "#d8cfbf";
  ctx.fillRect(0, 64, width, 1);

  // Brand mark + pill nav
  ctx.fillStyle = "#1f1a14";
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText("DITTOH", 36, 38);
  ctx.fillStyle = "#d65530";
  ctx.beginPath();
  ctx.arc(118, 32, 4, 0, Math.PI * 2);
  ctx.fill();

  const pills = ["Studios", "Templates", "Guide"];
  pills.forEach((label, idx) => {
    ctx.fillStyle = idx === 0 ? "#1f1a14" : "#665c50";
    ctx.font = '500 14px "Inter Tight", system-ui, sans-serif';
    ctx.fillText(label, 180 + idx * 96, 37);
  });

  // 4 OP-1 encoder circles top-right
  const opColors = ["#d65530", "#2b7cd3", "#2d7a4f", "#c98a18"];
  opColors.forEach((hex, idx) => {
    const cx = width - 190 + idx * 38;
    ctx.fillStyle = "#fbf8f3";
    ctx.strokeStyle = "#d8cfbf";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, 32, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(cx, 32, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hero split inside screenshot
  ctx.fillStyle = "#1f1a14";
  ctx.font = '300 62px Georgia, serif';
  ctx.fillText("Create locally.", 56, 176);
  ctx.fillStyle = "#d65530";
  ctx.font = 'italic 300 62px Georgia, serif';
  ctx.fillText("Ship at 4K.", 56, 246);

  ctx.fillStyle = "#665c50";
  ctx.font = '400 18px "Inter Tight", system-ui, sans-serif';
  ctx.fillText("28 browser-native creative studios. Zero cloud queues.", 56, 294);

  // 3 hairline architectural cards
  const cardTop = 348;
  const cardH = 344;
  const cardW = Math.floor((width - 112 - 24) / 3);
  const cards = [
    { ch: "CH 01", title: "Print & Halftone", accent: "#d65530", stat: "18 presets" },
    { ch: "CH 02", title: "Motion & Video", accent: "#2b7cd3", stat: "60fps local" },
    { ch: "CH 03", title: "Vector & Charts", accent: "#2d7a4f", stat: "4K export" },
  ];

  cards.forEach((card, idx) => {
    const cx = 56 + idx * (cardW + 12);
    ctx.fillStyle = "#fbf8f3";
    ctx.fillRect(cx, cardTop, cardW, cardH);
    ctx.strokeStyle = "#d8cfbf";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 0.5, cardTop + 0.5, cardW - 1, cardH - 1);

    ctx.fillStyle = card.accent;
    ctx.fillRect(cx + 22, cardTop + 26, 28, 4);

    ctx.fillStyle = "#8a7f71";
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(card.ch, cx + 22, cardTop + 56);

    ctx.fillStyle = "#1f1a14";
    ctx.font = '600 22px "Inter Tight", system-ui, sans-serif';
    ctx.fillText(card.title, cx + 22, cardTop + 92);

    // Visual preview block
    ctx.fillStyle = "#ece4d7";
    ctx.fillRect(cx + 22, cardTop + 120, cardW - 44, 150);

    // Graphic bars inside card
    for (let b = 0; b < 5; b++) {
      const bh = 38 + ((b * 23 + idx * 31) % 86);
      ctx.fillStyle = b === 3 ? card.accent : "#1f1a14";
      ctx.fillRect(
        cx + 40 + b * 44,
        cardTop + 252 - bh,
        24,
        bh
      );
    }

    ctx.fillStyle = "#665c50";
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(card.stat, cx + 22, cardTop + 312);
  });

  return canvas;
}

export function createDemoStickerCanvas(size = 640): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Compact tactile OP-1 synthesizer badge with transparent outer area
  const bodyW = size * 0.72;
  const bodyH = size * 0.44;
  const bx = cx - bodyW / 2;
  const by = cy - bodyH / 2 + size * 0.04;
  const r = size * 0.055;

  // Chassis body
  ctx.fillStyle = "#f2ece2";
  ctx.strokeStyle = "#1f1a14";
  ctx.lineWidth = Math.max(4, size * 0.012);
  ctx.beginPath();
  ctx.roundRect(bx, by, bodyW, bodyH, r);
  ctx.fill();
  ctx.stroke();

  // OLED screen
  const scrW = bodyW * 0.34;
  const scrH = bodyH * 0.36;
  ctx.fillStyle = "#1f1a14";
  ctx.beginPath();
  ctx.roundRect(bx + bodyW * 0.07, by + bodyH * 0.14, scrW, scrH, 10);
  ctx.fill();

  // Waveform on OLED screen
  ctx.strokeStyle = "#e86b42";
  ctx.lineWidth = Math.max(3, size * 0.008);
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const px = bx + bodyW * 0.1 + (scrW * 0.82 * i) / 16;
    const py =
      by +
      bodyH * 0.32 +
      Math.sin((i / 16) * Math.PI * 3.5) * (scrH * 0.24);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 4 signature rotary encoders
  const encColors = ["#d65530", "#2b7cd3", "#2d7a4f", "#c98a18"];
  encColors.forEach((hex, i) => {
    const ex = bx + bodyW * (0.5 + i * 0.115);
    const ey = by + bodyH * 0.32;
    const er = bodyH * 0.14;
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbf8f3";
    ctx.beginPath();
    ctx.arc(ex, ey, er * 0.44, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mini keybed row
  const keyCount = 10;
  const kbX = bx + bodyW * 0.07;
  const kbY = by + bodyH * 0.62;
  const kbW = bodyW * 0.86;
  const kbH = bodyH * 0.26;
  const kw = kbW / keyCount - 6;
  for (let k = 0; k < keyCount; k++) {
    ctx.fillStyle = k % 3 === 1 ? "#1f1a14" : "#fbf8f3";
    ctx.strokeStyle = "#1f1a14";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(kbX + k * (kw + 6), kbY, kw, kbH, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Top floating vermillion tag
  const tagW = size * 0.34;
  const tagH = size * 0.11;
  ctx.fillStyle = "#d65530";
  ctx.beginPath();
  ctx.roundRect(cx - tagW / 2, by - tagH * 0.62, tagW, tagH, tagH / 2);
  ctx.fill();
  ctx.fillStyle = "#fbf8f3";
  ctx.font = `700 ${Math.round(size * 0.045)}px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DITTOH", cx, by - tagH * 0.12);

  return canvas;
}
