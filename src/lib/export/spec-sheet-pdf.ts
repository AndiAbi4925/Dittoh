import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import {
  computeSpecSheetLayout,
  fitAspectRect,
} from "@/lib/export/spec-sheet-layout";
import {
  parseHexToRgb01,
  resolveSpecSheetPageBox,
  sanitizeSpecSheetMeta,
  sanitizeSpecSheetSwatches,
  SPEC_SHEET_THEMES,
  type SpecSheetOptions,
} from "@/lib/export/spec-sheet-types";

/**
 * Strips non-WinAnsi glyphs so pdf-lib standard fonts never throw encoding errors.
 */
export function sanitizePdfText(raw: string, maxLen = 120): string {
  const normalized = raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2022\u00B7]/g, " | ")
    .replace(/\u2192/g, "->")
    .replace(/\u00D7/g, "x")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return normalized.slice(0, maxLen);
}

export async function buildSpecSheetPdfBytes(
  options: SpecSheetOptions
): Promise<Uint8Array> {
  const pageBox = resolveSpecSheetPageBox(options.paper, options.orientation);
  const palette = SPEC_SHEET_THEMES[options.theme] ?? SPEC_SHEET_THEMES.paper;
  const meta = sanitizeSpecSheetMeta(options.meta);
  const swatches = sanitizeSpecSheetSwatches(options.swatches);
  const layout = computeSpecSheetLayout(pageBox, {
    hasSwatches: swatches.length > 0,
    metaCount: meta.length,
  });

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizePdfText(`${options.title} - Dittoh Spec Sheet`, 96));
  pdfDoc.setAuthor("Dittoh Local Creative Instrument");
  pdfDoc.setSubject(sanitizePdfText(options.studioName, 80));
  pdfDoc.setCreator("Dittoh v4.1 (100% Browser-Local PDF Press)");

  const page = pdfDoc.addPage([pageBox.width, pageBox.height]);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const cBg = rgb(...palette.bg);
  const cFrameBg = rgb(...palette.frameBg);
  const cInk = rgb(...palette.ink);
  const cMuted = rgb(...palette.muted);
  const cRule = rgb(...palette.rule);
  const cAccent = rgb(...palette.accent);

  // Sheet background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageBox.width,
    height: pageBox.height,
    color: cBg,
  });

  // Outer editorial frame
  page.drawRectangle({
    x: layout.outerFrame.x,
    y: layout.outerFrame.y,
    width: layout.outerFrame.width,
    height: layout.outerFrame.height,
    color: cFrameBg,
    borderColor: cRule,
    borderWidth: 0.9,
  });

  // 4-corner registration crop marks
  for (const mark of layout.cropMarks) {
    page.drawLine({
      start: { x: mark.x1, y: mark.y1 },
      end: { x: mark.x2, y: mark.y2 },
      color: cMuted,
      thickness: 0.65,
    });
  }

  // Header band
  const headerTopY = layout.headerBand.y + layout.headerBand.height;
  const plateCode = sanitizePdfText(options.plateCode.toUpperCase(), 28);
  const studioName = sanitizePdfText(options.studioName.toUpperCase(), 42);
  const issued = sanitizePdfText(
    options.issuedDate ?? new Date().toISOString().slice(0, 10),
    20
  );

  // Accent index dot + plate code
  page.drawCircle({
    x: layout.headerBand.x + 3.5,
    y: headerTopY - 7.5,
    size: 3.2,
    color: cAccent,
  });
  page.drawText(`${plateCode}  |  ${studioName}`, {
    x: layout.headerBand.x + 12,
    y: headerTopY - 10.5,
    size: 8.2,
    font: fontMonoBold,
    color: cMuted,
  });

  const rightStamp = `${options.paper.toUpperCase()} ${options.orientation.toUpperCase()}  |  ${issued}`;
  const rightStampW = fontMono.widthOfTextAtSize(rightStamp, 8);
  page.drawText(rightStamp, {
    x: layout.headerBand.x + layout.headerBand.width - rightStampW,
    y: headerTopY - 10.5,
    size: 8,
    font: fontMono,
    color: cMuted,
  });

  // Editorial title
  const cleanTitle = sanitizePdfText(options.title || "Untitled Plate", 68);
  page.drawText(cleanTitle, {
    x: layout.headerBand.x,
    y: headerTopY - 35,
    size: 20,
    font: fontSerif,
    color: cInk,
  });

  if (options.subtitle) {
    page.drawText(sanitizePdfText(options.subtitle, 96), {
      x: layout.headerBand.x,
      y: headerTopY - 50,
      size: 8.5,
      font: fontMono,
      color: cMuted,
    });
  }

  // Header bottom hairline
  page.drawLine({
    start: { x: layout.headerBand.x, y: layout.headerBand.y },
    end: {
      x: layout.headerBand.x + layout.headerBand.width,
      y: layout.headerBand.y,
    },
    color: cRule,
    thickness: 0.75,
  });

  // Main artwork plate box
  page.drawRectangle({
    x: layout.plateBox.x,
    y: layout.plateBox.y,
    width: layout.plateBox.width,
    height: layout.plateBox.height,
    color: cBg,
    borderColor: cRule,
    borderWidth: 0.7,
  });

  if (options.pngBytes && options.pngBytes.byteLength > 0) {
    const embedded = await pdfDoc.embedPng(options.pngBytes);
    const drawRect = fitAspectRect(
      embedded.width,
      embedded.height,
      layout.plateBox,
      14
    );
    page.drawImage(embedded, {
      x: drawRect.x,
      y: drawRect.y,
      width: drawRect.width,
      height: drawRect.height,
    });
  } else {
    const emptyLabel = "NO RASTER PLATE ATTACHED";
    const emptyW = fontMono.widthOfTextAtSize(emptyLabel, 9);
    page.drawText(emptyLabel, {
      x: layout.plateBox.x + (layout.plateBox.width - emptyW) / 2,
      y: layout.plateBox.y + layout.plateBox.height / 2,
      size: 9,
      font: fontMono,
      color: cMuted,
    });
  }

  // Optional Swatch Strip
  if (layout.swatchBand && swatches.length > 0) {
    const band = layout.swatchBand;
    page.drawText("COLOUR & CHANNEL SPECIMENS", {
      x: band.x,
      y: band.y + band.height - 9,
      size: 7.5,
      font: fontMonoBold,
      color: cMuted,
    });

    const gap = 6;
    const count = swatches.length;
    const cellW = (band.width - gap * (count - 1)) / count;
    const chipH = 22;
    const chipY = band.y + 18;

    swatches.forEach((swatch, idx) => {
      const rgbTuple = parseHexToRgb01(swatch.hex);
      const cellX = band.x + idx * (cellW + gap);
      if (rgbTuple) {
        page.drawRectangle({
          x: cellX,
          y: chipY,
          width: cellW,
          height: chipH,
          color: rgb(...rgbTuple),
          borderColor: cRule,
          borderWidth: 0.5,
        });
      }
      page.drawText(sanitizePdfText(swatch.label, 12), {
        x: cellX,
        y: band.y + 8,
        size: 6.5,
        font: fontMonoBold,
        color: cInk,
      });
      page.drawText(sanitizePdfText(swatch.hex, 10), {
        x: cellX,
        y: band.y,
        size: 6.2,
        font: fontMono,
        color: cMuted,
      });
    });
  }

  // Technical Metadata Grid (2 columns)
  const metaTop = layout.metaBand.y + layout.metaBand.height;
  page.drawLine({
    start: { x: layout.metaBand.x, y: metaTop },
    end: { x: layout.metaBand.x + layout.metaBand.width, y: metaTop },
    color: cRule,
    thickness: 0.75,
  });

  page.drawText("TECHNICAL SPECIFICATIONS", {
    x: layout.metaBand.x,
    y: metaTop - 13,
    size: 7.5,
    font: fontMonoBold,
    color: cMuted,
  });

  const colGap = 20;
  const colW = (layout.metaBand.width - colGap) / 2;
  meta.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cellX = layout.metaBand.x + col * (colW + colGap);
    const rowY = metaTop - 30 - row * 21;

    page.drawText(sanitizePdfText(item.label.toUpperCase(), 22), {
      x: cellX,
      y: rowY,
      size: 7,
      font: fontMono,
      color: cMuted,
    });
    const valStr = sanitizePdfText(item.value, 36);
    const valW = fontMonoBold.widthOfTextAtSize(valStr, 8);
    page.drawText(valStr, {
      x: cellX + colW - Math.min(colW * 0.65, valW),
      y: rowY,
      size: 8,
      font: fontMonoBold,
      color: cInk,
    });
    page.drawLine({
      start: { x: cellX, y: rowY - 5 },
      end: { x: cellX + colW, y: rowY - 5 },
      color: cRule,
      thickness: 0.4,
    });
  });

  // Footer colophon
  page.drawLine({
    start: {
      x: layout.footerBand.x,
      y: layout.footerBand.y + layout.footerBand.height,
    },
    end: {
      x: layout.footerBand.x + layout.footerBand.width,
      y: layout.footerBand.y + layout.footerBand.height,
    },
    color: cRule,
    thickness: 0.75,
  });

  const footerLeft = sanitizePdfText(
    options.notes || "DITTOH LOCAL CREATIVE INSTRUMENT  |  0 KB UPLOADED  |  OFFLINE PRESS",
    84
  );
  page.drawText(footerLeft, {
    x: layout.footerBand.x,
    y: layout.footerBand.y + 8,
    size: 7,
    font: fontMono,
    color: cMuted,
  });

  const footerRight = "dittoh.vercel.app";
  const footerRightW = fontMonoBold.widthOfTextAtSize(footerRight, 7.2);
  page.drawText(footerRight, {
    x: layout.footerBand.x + layout.footerBand.width - footerRightW,
    y: layout.footerBand.y + 8,
    size: 7.2,
    font: fontMonoBold,
    color: cAccent,
  });

  return pdfDoc.save();
}
