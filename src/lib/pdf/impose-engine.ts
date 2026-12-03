import { degrees, PDFDocument, rgb } from "@cantoo/pdf-lib";

export type ImposePaperSize = "a4" | "letter";

const PAPER_LANDSCAPE_PT: Record<ImposePaperSize, { width: number; height: number }> = {
  a4: { width: 841.89, height: 595.28 },
  letter: { width: 792, height: 612 },
};

/**
 * Computes classic 2-up saddle-stitch booklet spreads (padded to a multiple of 4).
 * Each spread entry holds 0-based page indices (or null for blank pad pages).
 */
export function computeSaddleStitchSpreads(
  totalPages: number
): Array<{ left: number | null; right: number | null; side: "front" | "back"; sheet: number }> {
  const padded = Math.max(4, Math.ceil(totalPages / 4) * 4);
  const spreads: Array<{
    left: number | null;
    right: number | null;
    side: "front" | "back";
    sheet: number;
  }> = [];

  const getPage = (oneBased: number): number | null =>
    oneBased >= 1 && oneBased <= totalPages ? oneBased - 1 : null;

  const sheetCount = padded / 4;
  for (let s = 0; s < sheetCount; s++) {
    const frontLeft = padded - s * 2;
    const frontRight = 1 + s * 2;
    const backLeft = 2 + s * 2;
    const backRight = padded - 1 - s * 2;

    spreads.push({
      left: getPage(frontLeft),
      right: getPage(frontRight),
      side: "front",
      sheet: s + 1,
    });
    spreads.push({
      left: getPage(backLeft),
      right: getPage(backRight),
      side: "back",
      sheet: s + 1,
    });
  }

  return spreads;
}

/**
 * Imposes an existing PDF into 2-up saddle-stitch landscape sheets ready for duplex printing.
 */
export async function imposeBookletPdf(
  sourceBytes: Uint8Array,
  options: { paper: ImposePaperSize; drawFoldMarks: boolean }
): Promise<{ bytes: Uint8Array; sheetCount: number; spreadCount: number }> {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const totalPages = srcDoc.getPageCount();
  const spreads = computeSaddleStitchSpreads(totalPages);
  const { width: sheetW, height: sheetH } = PAPER_LANDSCAPE_PT[options.paper];
  const halfW = sheetW / 2;

  const outDoc = await PDFDocument.create();
  outDoc.setCreator("Dittoh Print Imposer");

  const embeddedPages: Array<Awaited<ReturnType<typeof outDoc.embedPage>> | null> = [];
  for (let i = 0; i < totalPages; i++) {
    const srcPage = srcDoc.getPage(i);
    // pdf-lib defers embed validation until save() and throws if a page has no Contents stream.
    if (!srcPage.node.Contents()) {
      embeddedPages.push(null);
      continue;
    }
    const emb = await outDoc.embedPage(srcPage);
    embeddedPages.push(emb);
  }

  for (const spread of spreads) {
    const sheet = outDoc.addPage([sheetW, sheetH]);
    const margin = 18;
    const slotW = halfW - margin * 2;
    const slotH = sheetH - margin * 2;

    const placeSlot = (pageIndex: number | null, slotOffsetX: number) => {
      if (pageIndex === null) return;
      const emb = embeddedPages[pageIndex];
      if (!emb) return;
      const scale = Math.min(slotW / Math.max(1, emb.width), slotH / Math.max(1, emb.height));
      const drawW = emb.width * scale;
      const drawH = emb.height * scale;
      sheet.drawPage(emb, {
        x: slotOffsetX + (halfW - drawW) / 2,
        y: (sheetH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    };

    placeSlot(spread.left, 0);
    placeSlot(spread.right, halfW);

    if (options.drawFoldMarks) {
      sheet.drawLine({
        start: { x: halfW, y: 0 },
        end: { x: halfW, y: 14 },
        thickness: 0.75,
        color: rgb(0.5, 0.5, 0.5),
      });
      sheet.drawLine({
        start: { x: halfW, y: sheetH - 14 },
        end: { x: halfW, y: sheetH },
        thickness: 0.75,
        color: rgb(0.5, 0.5, 0.5),
      });
    }
  }

  return {
    bytes: await outDoc.save({ useObjectStreams: true }),
    sheetCount: spreads.length / 2,
    spreadCount: spreads.length,
  };
}

/**
 * Classic single-sheet 8-page mini-zine layout on 1 landscape sheet:
 * Top row (upside down / 180 deg): [Page 5] [Page 4] [Page 3] [Page 2]
 * Bottom row (upright / 0 deg):    [Page 6] [Page 7] [Page 8 (Back)] [Page 1 (Cover)]
 */
export const MINI_ZINE_SLOTS: ReadonlyArray<{
  pageNumber: number;
  label: string;
  col: number;
  row: 0 | 1;
  upsideDown: boolean;
}> = [
  { pageNumber: 5, label: "Page 5", col: 0, row: 0, upsideDown: true },
  { pageNumber: 4, label: "Page 4", col: 1, row: 0, upsideDown: true },
  { pageNumber: 3, label: "Page 3", col: 2, row: 0, upsideDown: true },
  { pageNumber: 2, label: "Page 2", col: 3, row: 0, upsideDown: true },
  { pageNumber: 6, label: "Page 6", col: 0, row: 1, upsideDown: false },
  { pageNumber: 7, label: "Page 7", col: 1, row: 1, upsideDown: false },
  { pageNumber: 8, label: "Back Cover (8)", col: 2, row: 1, upsideDown: false },
  { pageNumber: 1, label: "Front Cover (1)", col: 3, row: 1, upsideDown: false },
] as const;

export async function createMiniZinePdf(
  slots: Array<{
    bytes: Uint8Array;
    mime: "image/png" | "image/jpeg";
  } | null>,
  options: { paper: ImposePaperSize; drawFoldGuides: boolean }
): Promise<Uint8Array> {
  const { width: sheetW, height: sheetH } = PAPER_LANDSCAPE_PT[options.paper];
  const cellW = sheetW / 4;
  const cellH = sheetH / 2;

  const doc = await PDFDocument.create();
  doc.setCreator("Dittoh 8-Page Zine Imposer");
  const page = doc.addPage([sheetW, sheetH]);

  for (const slotDef of MINI_ZINE_SLOTS) {
    const imgItem = slots[slotDef.pageNumber - 1];
    if (!imgItem) continue;

    const embedded =
      imgItem.mime === "image/png"
        ? await doc.embedPng(imgItem.bytes)
        : await doc.embedJpg(imgItem.bytes);

    const pad = 8;
    const availW = cellW - pad * 2;
    const availH = cellH - pad * 2;
    const scale = Math.min(availW / embedded.width, availH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;

    const cellLeft = slotDef.col * cellW;
    // PDF origin is bottom-left: row 0 is top half (y = cellH), row 1 is bottom half (y = 0)
    const cellBottom = slotDef.row === 0 ? cellH : 0;
    const offsetX = (cellW - drawW) / 2;
    const offsetY = (cellH - drawH) / 2;

    if (slotDef.upsideDown) {
      // Rotating 180 deg around origin moves the box left/down by drawW/drawH
      page.drawImage(embedded, {
        x: cellLeft + offsetX + drawW,
        y: cellBottom + offsetY + drawH,
        width: drawW,
        height: drawH,
        rotate: degrees(180),
      });
    } else {
      page.drawImage(embedded, {
        x: cellLeft + offsetX,
        y: cellBottom + offsetY,
        width: drawW,
        height: drawH,
      });
    }
  }

  if (options.drawFoldGuides) {
    // Light fold lines
    for (let c = 1; c < 4; c++) {
      page.drawLine({
        start: { x: c * cellW, y: 0 },
        end: { x: c * cellW, y: sheetH },
        thickness: 0.5,
        color: rgb(0.75, 0.75, 0.75),
        dashArray: [4, 4],
      });
    }
    page.drawLine({
      start: { x: 0, y: cellH },
      end: { x: sheetW, y: cellH },
      thickness: 0.5,
      color: rgb(0.75, 0.75, 0.75),
      dashArray: [4, 4],
    });
    // Crimson center slit cut line between cols 1 and 3 along the horizontal centerline
    page.drawLine({
      start: { x: cellW, y: cellH },
      end: { x: cellW * 3, y: cellH },
      thickness: 1.25,
      color: rgb(0.84, 0.1, 0.13),
    });
  }

  return doc.save({ useObjectStreams: true });
}
