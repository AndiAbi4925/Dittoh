import { buildDieCutStickerRgba } from "@/lib/image/diecut-outline";
import {
  computeStampGeometry,
  drawStampTypographyAndPostmark,
  punchStampPerforations,
} from "@/lib/image/stamp-mask";
import { applyStickerFinishOverlay } from "@/lib/image/sticker-finishes";
import {
  applyStickerPeelHighlight,
  drawStickerPreviewBackdrop,
} from "@/lib/image/sticker-peel";
import {
  computeShapeBounds,
  traceStickerShapePath,
} from "@/lib/image/sticker-shapes";
import {
  sanitizeStickerConfig,
  type StickerConfig,
} from "@/lib/image/sticker-types";

export interface StickerRenderOptions {
  includeBackdrop?: boolean;
  outputSizePx?: number;
  animationPhase01?: number;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const srcRatio = source.width / Math.max(1, source.height);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = source.width;
  let sh = source.height;

  if (srcRatio > dstRatio) {
    sw = source.height * dstRatio;
    sx = (source.width - sw) / 2;
  } else {
    sh = source.width / dstRatio;
    sy = (source.height - sh) / 2;
  }

  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

function buildDieCutLayer(
  source: HTMLCanvasElement,
  workSize: number,
  cfg: StickerConfig
): HTMLCanvasElement {
  const layer = document.createElement("canvas");
  layer.width = workSize;
  layer.height = workSize;
  const ctx = layer.getContext("2d");
  if (!ctx) return layer;

  const innerPad = Math.max(24, cfg.borderWidthPx + 14);
  const maxDraw = Math.max(64, workSize - innerPad * 2);
  const scale = Math.min(
    maxDraw / Math.max(1, source.width),
    maxDraw / Math.max(1, source.height)
  );
  const dw = Math.round(source.width * scale);
  const dh = Math.round(source.height * scale);
  const dx = Math.round((workSize - dw) / 2);
  const dy = Math.round((workSize - dh) / 2);

  ctx.drawImage(source, dx, dy, dw, dh);
  const imgData = ctx.getImageData(0, 0, workSize, workSize);
  const dilated = buildDieCutStickerRgba(imgData.data, workSize, workSize, {
    borderWidthPx: cfg.borderWidthPx,
    borderHex: cfg.borderHex,
    edgeStrokeHex: cfg.innerBorderHex,
  });
  ctx.putImageData(new ImageData(new Uint8ClampedArray(dilated), workSize, workSize), 0, 0);
  return layer;
}

function buildStampLayer(
  source: HTMLCanvasElement,
  workSize: number,
  cfg: StickerConfig
): HTMLCanvasElement {
  const layer = document.createElement("canvas");
  layer.width = workSize;
  layer.height = workSize;
  const ctx = layer.getContext("2d");
  if (!ctx) return layer;

  const stampW = Math.round(workSize * 0.78);
  const stampH = Math.round(workSize * 0.9);
  const sx = Math.round((workSize - stampW) / 2);
  const sy = Math.round((workSize - stampH) / 2);
  const geo = computeStampGeometry(
    sx,
    sy,
    stampW,
    stampH,
    cfg.stampToothSizePx,
    cfg.borderWidthPx
  );

  // Outer postage stock
  ctx.fillStyle = cfg.borderHex;
  ctx.fillRect(geo.outerX, geo.outerY, geo.outerW, geo.outerH);

  // Inner artwork window
  ctx.save();
  ctx.beginPath();
  ctx.rect(geo.innerX, geo.innerY, geo.innerW, geo.innerH);
  ctx.clip();
  ctx.fillStyle = "#ece4d7";
  ctx.fillRect(geo.innerX, geo.innerY, geo.innerW, geo.innerH);
  drawCoverImage(ctx, source, geo.innerX, geo.innerY, geo.innerW, geo.innerH);
  ctx.restore();

  drawStampTypographyAndPostmark(ctx, geo, {
    title: cfg.stampTitle,
    value: cfg.stampValue,
    inkHex: cfg.innerBorderHex,
    showPostmark: cfg.stampPostmark,
  });

  punchStampPerforations(ctx, geo);
  return layer;
}

function buildShapedLayer(
  source: HTMLCanvasElement,
  workSize: number,
  cfg: StickerConfig
): HTMLCanvasElement {
  const layer = document.createElement("canvas");
  layer.width = workSize;
  layer.height = workSize;
  const ctx = layer.getContext("2d");
  if (!ctx) return layer;

  const cx = workSize / 2;
  const cy = workSize / 2;
  const outerBox = workSize * 0.86;
  const bounds = computeShapeBounds(cfg.shape, outerBox, outerBox);

  // Outer solid sticker vinyl shape
  ctx.save();
  traceStickerShapePath(ctx, cfg.shape, cx, cy, bounds.width, bounds.height);
  ctx.fillStyle = cfg.borderHex;
  ctx.fill();
  ctx.restore();

  // Inset artwork clipped inside inner scaled shape
  const insetW = Math.max(32, bounds.width - cfg.borderWidthPx * 2);
  const insetH = Math.max(32, bounds.height - cfg.borderWidthPx * 2);

  ctx.save();
  traceStickerShapePath(ctx, cfg.shape, cx, cy, insetW, insetH);
  ctx.clip();
  ctx.fillStyle = "#f2ece2";
  ctx.fillRect(cx - insetW / 2, cy - insetH / 2, insetW, insetH);
  drawCoverImage(
    ctx,
    source,
    cx - insetW / 2,
    cy - insetH / 2,
    insetW,
    insetH
  );
  ctx.restore();

  // Crisp inner rule hairline
  ctx.save();
  traceStickerShapePath(ctx, cfg.shape, cx, cy, insetW, insetH);
  ctx.strokeStyle = cfg.innerBorderHex;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  return layer;
}

export function renderStickerToCanvas(
  target: HTMLCanvasElement,
  source: HTMLCanvasElement,
  rawConfig: StickerConfig,
  options: StickerRenderOptions = {}
): void {
  const cfg = sanitizeStickerConfig(rawConfig);
  const size = Math.max(320, Math.min(2048, options.outputSizePx ?? 960));
  target.width = size;
  target.height = size;
  const ctx = target.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);

  if (options.includeBackdrop) {
    drawStickerPreviewBackdrop(ctx, size, size, cfg.previewBackdrop);
  }

  const workSize = Math.max(256, size - cfg.paddingPx * 2);
  let stickerLayer: HTMLCanvasElement;
  if (cfg.mode === "stamp") {
    stickerLayer = buildStampLayer(source, workSize, cfg);
  } else if (cfg.mode === "shaped") {
    stickerLayer = buildShapedLayer(source, workSize, cfg);
  } else {
    stickerLayer = buildDieCutLayer(source, workSize, cfg);
  }

  const layerCtx = stickerLayer.getContext("2d");
  if (layerCtx) {
    applyStickerFinishOverlay(
      layerCtx,
      workSize,
      workSize,
      cfg.finish,
      options.animationPhase01 ?? 0
    );
    applyStickerPeelHighlight(
      layerCtx,
      workSize,
      workSize,
      cfg.peelAmount,
      cfg.borderHex
    );
  }

  // Tactile spring drop + wobble when animating
  const phase = options.animationPhase01 ?? 0;
  let animScale = 1;
  let animAngleOffset = 0;
  let animYOffset = 0;
  if (phase > 0 && phase < 1) {
    const settle = Math.exp(-phase * 5.2) * Math.cos(phase * Math.PI * 4.5);
    animScale = 1 + settle * 0.14;
    animAngleOffset = settle * 9;
    animYOffset = -Math.abs(settle) * 26;
  }

  ctx.save();
  ctx.translate(size / 2, size / 2 + animYOffset);
  ctx.rotate(((cfg.rotationDeg + animAngleOffset) * Math.PI) / 180);
  ctx.scale(animScale, animScale);

  if (cfg.shadowBlur > 0) {
    ctx.shadowColor = "rgba(31, 26, 20, 0.28)";
    ctx.shadowBlur = cfg.shadowBlur;
    ctx.shadowOffsetX = Math.round(cfg.shadowBlur * 0.22);
    ctx.shadowOffsetY = Math.round(cfg.shadowBlur * 0.42);
  }

  ctx.drawImage(stickerLayer, -workSize / 2, -workSize / 2);
  ctx.restore();

  stickerLayer.width = 0;
  stickerLayer.height = 0;
}
