import type { SpecSheetPageBox } from "@/lib/export/spec-sheet-types";

export interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropMarkSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SpecSheetLayout {
  margin: number;
  outerFrame: PdfRect;
  headerBand: PdfRect;
  plateBox: PdfRect;
  swatchBand: PdfRect | null;
  metaBand: PdfRect;
  footerBand: PdfRect;
  cropMarks: CropMarkSegment[];
}

export function computeSpecSheetLayout(
  page: SpecSheetPageBox,
  options: { hasSwatches: boolean; metaCount: number }
): SpecSheetLayout {
  const margin = 36;
  const innerPad = 16;
  const outerFrame: PdfRect = {
    x: margin,
    y: margin,
    width: page.width - margin * 2,
    height: page.height - margin * 2,
  };

  const headerH = 62;
  const footerH = 26;
  const metaRows = Math.max(1, Math.min(4, Math.ceil(Math.max(1, options.metaCount) / 2)));
  const metaH = 26 + metaRows * 22;
  const swatchH = options.hasSwatches ? 58 : 0;

  const contentX = outerFrame.x + innerPad;
  const contentW = outerFrame.width - innerPad * 2;

  const footerBand: PdfRect = {
    x: contentX,
    y: outerFrame.y + 10,
    width: contentW,
    height: footerH,
  };

  const metaBand: PdfRect = {
    x: contentX,
    y: footerBand.y + footerBand.height + 10,
    width: contentW,
    height: metaH,
  };

  const swatchBand: PdfRect | null = options.hasSwatches
    ? {
        x: contentX,
        y: metaBand.y + metaBand.height + 12,
        width: contentW,
        height: swatchH,
      }
    : null;

  const headerBand: PdfRect = {
    x: contentX,
    y: outerFrame.y + outerFrame.height - headerH - 12,
    width: contentW,
    height: headerH,
  };

  const plateBottom = swatchBand
    ? swatchBand.y + swatchBand.height + 14
    : metaBand.y + metaBand.height + 14;
  const plateTop = headerBand.y - 12;
  const plateBox: PdfRect = {
    x: contentX,
    y: plateBottom,
    width: contentW,
    height: Math.max(120, plateTop - plateBottom),
  };

  const tick = 10;
  const gap = 5;
  const xL = outerFrame.x;
  const xR = outerFrame.x + outerFrame.width;
  const yB = outerFrame.y;
  const yT = outerFrame.y + outerFrame.height;

  const cropMarks: CropMarkSegment[] = [
    // Bottom-left
    { x1: xL - gap - tick, y1: yB, x2: xL - gap, y2: yB },
    { x1: xL, y1: yB - gap - tick, x2: xL, y2: yB - gap },
    // Bottom-right
    { x1: xR + gap, y1: yB, x2: xR + gap + tick, y2: yB },
    { x1: xR, y1: yB - gap - tick, x2: xR, y2: yB - gap },
    // Top-left
    { x1: xL - gap - tick, y1: yT, x2: xL - gap, y2: yT },
    { x1: xL, y1: yT + gap, x2: xL, y2: yT + gap + tick },
    // Top-right
    { x1: xR + gap, y1: yT, x2: xR + gap + tick, y2: yT },
    { x1: xR, y1: yT + gap, x2: xR, y2: yT + gap + tick },
  ];

  return {
    margin,
    outerFrame,
    headerBand,
    plateBox,
    swatchBand,
    metaBand,
    footerBand,
    cropMarks,
  };
}

export function fitAspectRect(
  sourceW: number,
  sourceH: number,
  bounds: PdfRect,
  pad = 12
): PdfRect {
  const safeW = Math.max(1, sourceW);
  const safeH = Math.max(1, sourceH);
  const availW = Math.max(10, bounds.width - pad * 2);
  const availH = Math.max(10, bounds.height - pad * 2);

  const scale = Math.min(availW / safeW, availH / safeH);
  const drawW = safeW * scale;
  const drawH = safeH * scale;
  return {
    x: bounds.x + (bounds.width - drawW) / 2,
    y: bounds.y + (bounds.height - drawH) / 2,
    width: drawW,
    height: drawH,
  };
}
