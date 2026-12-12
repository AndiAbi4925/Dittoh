import {
  computeMockupOutputDimensions,
  type MockupBackdropMode,
  type MockupRenderConfig,
} from "@/lib/design/mockup-presets";

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  backdrop: MockupBackdropMode,
  w: number,
  h: number
) {
  if (backdrop === "obsidian") {
    ctx.fillStyle = "#12100e";
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (backdrop === "vermillion") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#1c1714");
    grad.addColorStop(0.62, "#592214");
    grad.addColorStop(1, "#d65530");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (backdrop === "blueprint") {
    ctx.fillStyle = "#0b223e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }
    return;
  }
  if (backdrop === "sage") {
    ctx.fillStyle = "#e8f0ed";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  ctx.fillStyle = "#f7f2ea";
  ctx.fillRect(0, 0, w, h);

  if (backdrop === "grid") {
    ctx.fillStyle = "#cfc5b4";
    for (let y = 24; y < h; y += 26) {
      for (let x = 24; x < w; x += 26) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
}

export function renderMockupToCanvas(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement | ImageBitmap,
  config: MockupRenderConfig
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { frame, backdrop, aspect, paddingPx, shadowDepth, captionText, folderLabel } =
    config;

  const chromeTop =
    frame === "browser"
      ? 38
      : frame === "macbook"
        ? 24
        : frame === "mspaint"
          ? 34
          : 0;
  const chromeBottom =
    frame === "polaroid" ? 96 : frame === "crt" ? 42 : frame === "gameboy" ? 46 : 0;

  const { width: outW, height: outH } = computeMockupOutputDimensions(
    source.width,
    source.height,
    aspect,
    paddingPx,
    chromeTop + chromeBottom
  );

  canvas.width = outW;
  canvas.height = outH;
  drawBackdrop(ctx, backdrop, outW, outH);

  // Special FolderLab peeking photo inside macOS desktop folder
  if (frame === "folder") {
    const folderW = Math.min(outW - paddingPx * 2, Math.round(outH * 0.78));
    const folderH = Math.round(folderW * 0.74);
    const fx = Math.round((outW - folderW) / 2);
    const fy = Math.round((outH - folderH) / 2 + folderH * 0.08);
    const tabW = Math.round(folderW * 0.36);
    const tabH = Math.round(folderH * 0.14);

    // Back folder plate
    ctx.save();
    if (shadowDepth > 0) {
      ctx.shadowColor = "rgba(18, 16, 14, 0.28)";
      ctx.shadowBlur = shadowDepth * 1.4;
      ctx.shadowOffsetY = Math.round(shadowDepth * 0.45);
    }
    ctx.fillStyle = "#1d5fbf";
    ctx.beginPath();
    ctx.roundRect(fx, fy - tabH + 10, tabW, tabH + 18, [18, 18, 0, 0]);
    ctx.roundRect(fx, fy, folderW, folderH, 22);
    ctx.fill();
    ctx.restore();

    // Peeking angled photo card emerging out of folder
    const photoW = Math.round(folderW * 0.76);
    const photoH = Math.round(photoW * (source.height / source.width));
    const clampedPhotoH = Math.min(Math.round(folderH * 0.85), photoH);
    const px = Math.round(fx + (folderW - photoW) / 2);
    const py = Math.round(fy - clampedPhotoH * 0.28);

    ctx.save();
    ctx.translate(px + photoW / 2, py + clampedPhotoH / 2);
    ctx.rotate(-0.045);
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-photoW / 2 - 10, -clampedPhotoH / 2 - 10, photoW + 20, clampedPhotoH + 20, 12);
    ctx.fill();
    ctx.drawImage(source, -photoW / 2, -clampedPhotoH / 2, photoW, clampedPhotoH);
    ctx.restore();

    // Front folder lip
    const lipY = Math.round(fy + folderH * 0.28);
    const lipH = folderH - (lipY - fy);
    const frontGrad = ctx.createLinearGradient(fx, lipY, fx, lipY + lipH);
    frontGrad.addColorStop(0, "#4f9cf9");
    frontGrad.addColorStop(1, "#2b7cd3");
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = -4;
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.roundRect(fx, lipY, folderW, lipH, [16, 16, 22, 22]);
    ctx.fill();
    ctx.restore();

    // Subtle specular top lip line & label
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(fx + 18, lipY + 2, folderW - 36, 2);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = '600 22px "Inter Tight", system-ui, sans-serif';
    ctx.textBaseline = "bottom";
    ctx.fillText(folderLabel.trim() || "Exports 4K", fx + 28, fy + folderH - 24);

    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("LOCAL FOLDER", fx + 28, fy + folderH - 52);
    return;
  }

  const leftChrome = frame === "mspaint" ? 44 : 0;
  const availW = Math.max(140, outW - paddingPx * 2 - leftChrome);
  const availH = Math.max(140, outH - paddingPx * 2 - chromeTop - chromeBottom);
  const scale = Math.min(availW / source.width, availH / source.height);
  const imgW = Math.round(source.width * scale);
  const imgH = Math.round(source.height * scale);
  const boxW = imgW + leftChrome;
  const boxH = imgH + chromeTop + chromeBottom;
  const boxX = Math.round((outW - boxW) / 2);
  const boxY = Math.round((outH - boxH) / 2);

  const bezel =
    frame === "phone"
      ? 16
      : frame === "macbook"
        ? 12
        : frame === "polaroid"
          ? 24
          : frame === "crt"
            ? 28
            : frame === "gameboy"
              ? 24
              : frame === "matte"
                ? 22
                : frame === "digicam"
                  ? 12
                  : 0;

  const cornerR =
    frame === "phone"
      ? 30
      : frame === "crt"
        ? 24
        : frame === "gameboy"
          ? 18
          : frame === "browser" || frame === "macbook"
            ? 12
            : frame === "polaroid"
              ? 4
              : 6;

  // Outer shell shadow + body
  ctx.save();
  if (shadowDepth > 0) {
    ctx.shadowColor = "rgba(18, 16, 14, 0.30)";
    ctx.shadowBlur = shadowDepth * 1.6;
    ctx.shadowOffsetY = Math.round(shadowDepth * 0.55);
  }
  ctx.fillStyle =
    frame === "phone" || frame === "macbook" || frame === "digicam"
      ? "#18191b"
      : frame === "crt"
        ? "#2a2724"
        : frame === "gameboy"
          ? "#55585f"
          : frame === "mspaint"
            ? "#dcdce0"
            : "#ffffff";
  ctx.beginPath();
  ctx.roundRect(boxX - bezel, boxY - bezel, boxW + bezel * 2, boxH + bezel * 2, cornerR);
  ctx.fill();
  ctx.restore();

  // Frame-specific chrome
  if (frame === "browser") {
    ctx.fillStyle = "#1f1a14";
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, chromeTop, [10, 10, 0, 0]);
    ctx.fill();
    const dots = ["#d65530", "#c98a18", "#2d7a4f"];
    dots.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(boxX + 18 + i * 16, boxY + chromeTop / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#a39887";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.fillText(captionText || "dittoh.vercel.app", boxX + 74, boxY + chromeTop / 2);
  } else if (frame === "macbook") {
    ctx.fillStyle = "#18191b";
    ctx.fillRect(boxX, boxY, boxW, chromeTop);
    ctx.fillStyle = "#3f3f46";
    ctx.beginPath();
    ctx.arc(outW / 2, boxY + chromeTop / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a3937";
    ctx.beginPath();
    ctx.roundRect(boxX - 48, boxY + boxH + bezel, boxW + 96, 16, [0, 0, 10, 10]);
    ctx.fill();
  } else if (frame === "mspaint") {
    ctx.fillStyle = "#0055ff";
    ctx.fillRect(boxX, boxY, boxW, chromeTop);
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.fillText(captionText || "untitled.bmp - Paint", boxX + 12, boxY + chromeTop / 2);
    // Left tool column
    ctx.fillStyle = "#cfcfd6";
    ctx.fillRect(boxX, boxY + chromeTop, leftChrome, imgH);
    for (let t = 0; t < 7; t++) {
      ctx.fillStyle = "#f2f2f4";
      ctx.fillRect(boxX + 8, boxY + chromeTop + 10 + t * 32, 28, 24);
      ctx.strokeStyle = "#5a5a64";
      ctx.strokeRect(boxX + 8.5, boxY + chromeTop + 10.5 + t * 32, 27, 23);
    }
  }

  // Draw the source artwork cleanly
  const imgX = boxX + leftChrome;
  const imgY = boxY + chromeTop;
  ctx.save();
  if (frame === "phone") {
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgW, imgH, 16);
    ctx.clip();
  } else if (frame === "crt") {
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgW, imgH, 14);
    ctx.clip();
  }
  ctx.drawImage(source, imgX, imgY, imgW, imgH);

  // Retro Cam overlays
  if (frame === "digicam") {
    // Viewfinder corner brackets
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2.5;
    const m = 24;
    const arm = 22;
    const corners: Array<[number, number, number, number]> = [
      [imgX + m, imgY + m, 1, 1],
      [imgX + imgW - m, imgY + m, -1, 1],
      [imgX + m, imgY + imgH - m, 1, -1],
      [imgX + imgW - m, imgY + imgH - m, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * arm, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * arm);
      ctx.stroke();
    }
    // REC pill top-left
    ctx.fillStyle = "#ff5722";
    ctx.beginPath();
    ctx.arc(imgX + 38, imgY + 42, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.fillText("REC  SP  1080P", imgX + 52, imgY + 42);

    // Classic amber digicam date stamp bottom-right
    ctx.fillStyle = "#ff9f1c";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    ctx.fillText(captionText || "'26 12 13", imgX + imgW - 28, imgY + imgH - 30);
    ctx.textAlign = "left";
  } else if (frame === "crt") {
    // Subtle CRT phosphor scanlines
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    for (let y = imgY; y < imgY + imgH; y += 4) {
      ctx.fillRect(imgX, y, imgW, 1.5);
    }
    ctx.fillStyle = "#4ade80";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(captionText || "CH 03 VIDEO", imgX + 18, imgY + 28);
  } else if (frame === "gameboy") {
    // 4-shade olive tint wash
    ctx.fillStyle = "rgba(139, 172, 15, 0.34)";
    ctx.globalCompositeOperation = "multiply";
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(15, 56, 15, 0.12)";
    for (let y = imgY; y < imgY + imgH; y += 5) {
      ctx.fillRect(imgX, y, imgW, 1);
    }
  }
  ctx.restore();

  // Bottom chin details
  if (frame === "polaroid") {
    ctx.fillStyle = "#1f1a14";
    ctx.font = 'italic 300 26px Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      captionText || "Studio Proof 04",
      boxX + boxW / 2,
      imgY + imgH + chromeBottom / 2 + 4
    );
    ctx.textAlign = "left";
  } else if (frame === "crt") {
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(boxX + boxW - 14, imgY + imgH + 22, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a39887";
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText("DITTOH TRINITRON · 60HZ", boxX + 8, imgY + imgH + 26);
  } else if (frame === "gameboy") {
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(boxX + 10, imgY + imgH + 22, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e4e4e7";
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(captionText || "DOT MATRIX STEREO", boxX + 26, imgY + imgH + 26);
  }
}
