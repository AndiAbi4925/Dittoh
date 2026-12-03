import { degrees, PDFDocument, rgb, StandardFonts } from "@cantoo/pdf-lib";
import JSZip from "jszip";
import type {
  ImageToPdfOptions,
  OrganizePageItem,
  PageNumberFormat,
  PdfAnnotateOptions,
  PdfProtectOptions,
  PdfSplitMode,
  SignaturePlacement,
} from "@/lib/pdf/types";

const MM_TO_PT = 72 / 25.4;
const PAGE_DIMENSIONS_PT = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizePdfStem(name: string, fallback = "dittoh-document"): string {
  const withoutExt = name.replace(/\.[^.]+$/, "");
  const clean = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return clean || fallback;
}

function toRoman(num: number): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const pairs: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [val, sym] of pairs) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function toAlpha(num: number): string {
  let n = Math.max(1, Math.floor(num));
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export function formatPageNumberValue(
  value: number,
  format: PageNumberFormat
): string {
  switch (format) {
    case "roman-lower":
      return toRoman(value).toLowerCase();
    case "roman-upper":
      return toRoman(value);
    case "alpha-lower":
      return toAlpha(value).toLowerCase();
    case "alpha-upper":
      return toAlpha(value);
    default:
      return String(Math.max(1, Math.floor(value)));
  }
}

export function formatPageLabel(
  pageNumber: number,
  totalPages: number,
  format: PageNumberFormat,
  template: string
): string {
  const nStr = formatPageNumberValue(pageNumber, format);
  const totalStr = formatPageNumberValue(totalPages, format);
  const safeTemplate = template.trim() || "{n} / {N}";
  return safeTemplate.replace(/\{n\}/g, nStr).replace(/\{N\}/g, totalStr);
}

/**
 * Parses comma-separated 1-based page ranges like "1-3, 5, 7-9" into
 * zero-based page index groups.
 */
export function parsePageRanges(rangeText: string, maxPages: number): number[][] {
  if (maxPages <= 0) return [];
  const segments = rangeText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const groups: number[][] = [];
  for (const seg of segments) {
    const dashMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (dashMatch) {
      const start = Math.max(1, Math.min(maxPages, Number(dashMatch[1])));
      const end = Math.max(1, Math.min(maxPages, Number(dashMatch[2])));
      const low = Math.min(start, end);
      const high = Math.max(start, end);
      const indices: number[] = [];
      for (let p = low; p <= high; p++) {
        indices.push(p - 1);
      }
      if (indices.length > 0) groups.push(indices);
      continue;
    }

    const single = Number(seg);
    if (Number.isInteger(single) && single >= 1 && single <= maxPages) {
      groups.push([single - 1]);
    }
  }
  return groups;
}

function parseHexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return {
    r: Number.isNaN(r) ? 0 : r / 255,
    g: Number.isNaN(g) ? 0 : g / 255,
    b: Number.isNaN(b) ? 0 : b / 255,
  };
}

export async function createPdfFromImageBuffers(
  images: Array<{
    bytes: Uint8Array;
    mime: "image/png" | "image/jpeg";
    name?: string;
  }>,
  options: ImageToPdfOptions
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error("Add at least one image to create a PDF.");
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator("Dittoh Local PDF Studio");
  pdfDoc.setProducer("Dittoh");

  const bleedPt = options.addBleed3mm ? 3 * MM_TO_PT : 0;
  const marginPt = Math.max(0, options.marginMm) * MM_TO_PT;

  for (const item of images) {
    const embedded =
      item.mime === "image/png"
        ? await pdfDoc.embedPng(item.bytes)
        : await pdfDoc.embedJpg(item.bytes);

    const imgW = embedded.width;
    const imgH = embedded.height;

    let pageW: number;
    let pageH: number;

    if (options.pageSize === "fit") {
      pageW = imgW + (marginPt + bleedPt) * 2;
      pageH = imgH + (marginPt + bleedPt) * 2;
    } else {
      const base = PAGE_DIMENSIONS_PT[options.pageSize];
      const useLandscape =
        options.orientation === "landscape" ||
        (options.orientation === "auto" && imgW > imgH);
      pageW = (useLandscape ? base.height : base.width) + bleedPt * 2;
      pageH = (useLandscape ? base.width : base.height) + bleedPt * 2;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const inset = marginPt + bleedPt;
    const availW = Math.max(10, pageW - inset * 2);
    const availH = Math.max(10, pageH - inset * 2);

    const scale =
      options.fit === "cover"
        ? Math.max(availW / imgW, availH / imgH)
        : Math.min(availW / imgW, availH / imgH);

    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    page.drawImage(embedded, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save({ useObjectStreams: true });
}

export async function organizePdfBuffers(
  sources: Uint8Array[],
  plan: OrganizePageItem[]
): Promise<Uint8Array> {
  if (sources.length === 0 || plan.length === 0) {
    throw new Error("Select at least one page to build the PDF.");
  }

  const loadedDocs = await Promise.all(
    sources.map((bytes) => PDFDocument.load(bytes, { ignoreEncryption: false }))
  );
  const outDoc = await PDFDocument.create();
  outDoc.setCreator("Dittoh Local PDF Studio");

  for (const item of plan) {
    const srcDoc = loadedDocs[item.sourceIndex];
    if (!srcDoc) {
      throw new Error(`Invalid source index: ${item.sourceIndex}`);
    }
    const [copied] = await outDoc.copyPages(srcDoc, [item.pageIndex]);
    if (!copied) {
      throw new Error(`Invalid page index: ${item.pageIndex}`);
    }
    if (item.rotation !== 0) {
      const current = copied.getRotation().angle;
      copied.setRotation(degrees((current + item.rotation) % 360));
    }
    outDoc.addPage(copied);
  }

  return outDoc.save({ useObjectStreams: true });
}

export async function splitPdfBuffer(
  source: Uint8Array,
  mode: PdfSplitMode,
  options: { ranges?: string; chunkSize?: number; stem?: string } = {}
): Promise<Array<{ label: string; fileName: string; bytes: Uint8Array }>> {
  const srcDoc = await PDFDocument.load(source);
  const totalPages = srcDoc.getPageCount();
  const stem = sanitizePdfStem(options.stem ?? "dittoh-split");

  let groups: number[][] = [];
  if (mode === "every") {
    groups = Array.from({ length: totalPages }, (_, i) => [i]);
  } else if (mode === "chunks") {
    const size = Math.max(1, Math.floor(options.chunkSize ?? 2));
    for (let i = 0; i < totalPages; i += size) {
      const chunk: number[] = [];
      for (let j = i; j < Math.min(totalPages, i + size); j++) {
        chunk.push(j);
      }
      groups.push(chunk);
    }
  } else {
    groups = parsePageRanges(options.ranges ?? "", totalPages);
    if (groups.length === 0) {
      throw new Error(
        `Enter valid page ranges between 1 and ${totalPages} (for example: 1-2, 3).`
      );
    }
  }

  const outputs: Array<{ label: string; fileName: string; bytes: Uint8Array }> =
    [];
  for (let idx = 0; idx < groups.length; idx++) {
    const indices = groups[idx];
    if (!indices || indices.length === 0) continue;
    const partDoc = await PDFDocument.create();
    const copied = await partDoc.copyPages(srcDoc, indices);
    for (const page of copied) {
      partDoc.addPage(page);
    }
    const firstIndex = indices[0] ?? 0;
    const lastIndex = indices[indices.length - 1] ?? firstIndex;
    const first = firstIndex + 1;
    const last = lastIndex + 1;
    const label = first === last ? `Page ${first}` : `Pages ${first}-${last}`;
    const fileName =
      first === last
        ? `${stem}-p${first}.pdf`
        : `${stem}-p${first}-${last}.pdf`;
    outputs.push({
      label,
      fileName,
      bytes: await partDoc.save({ useObjectStreams: true }),
    });
  }
  return outputs;
}

export async function compressPdfStructureOnly(
  source: Uint8Array
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(source);
  const cleanDoc = await PDFDocument.create();
  const indices = Array.from({ length: srcDoc.getPageCount() }, (_, i) => i);
  const copied = await cleanDoc.copyPages(srcDoc, indices);
  for (const page of copied) {
    cleanDoc.addPage(page);
  }
  return cleanDoc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function annotatePdfBuffer(
  source: Uint8Array,
  options: PdfAnnotateOptions
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(source);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  const startNum = Math.max(1, Math.floor(options.startNumber || 1));
  const wmColor = parseHexToRgbNormalized(options.watermarkColorHex || "#000000");

  for (let i = 0; i < totalPages; i++) {
    const page = pages[i];
    if (!page) continue;
    const { width, height } = page.getSize();

    if (options.enableWatermark && options.watermarkText.trim()) {
      const text = options.watermarkText.trim();
      const fontSize = Math.max(12, Math.min(120, options.watermarkFontSize || 48));
      const textWidth = boldFont.widthOfTextAtSize(text, fontSize);
      const angleRad = ((options.watermarkAngle || 0) * Math.PI) / 180;
      const cx = width / 2;
      const cy = height / 2;
      const x = cx - (textWidth / 2) * Math.cos(angleRad);
      const y = cy - (textWidth / 2) * Math.sin(angleRad);

      page.drawText(text, {
        x,
        y,
        size: fontSize,
        font: boldFont,
        color: rgb(wmColor.r, wmColor.g, wmColor.b),
        opacity: Math.max(0.05, Math.min(1, options.watermarkOpacity)),
        rotate: degrees(options.watermarkAngle || 0),
      });
    }

    if (options.enablePageNumbers) {
      const label = formatPageLabel(
        startNum + i,
        startNum + totalPages - 1,
        options.numberFormat,
        options.numberTemplate
      );
      const fontSize = Math.max(8, Math.min(36, options.numberFontSize || 11));
      const margin = Math.max(10, Math.min(96, options.marginPt || 28));
      const textWidth = font.widthOfTextAtSize(label, fontSize);

      let x = (width - textWidth) / 2;
      if (options.numberPosition.endsWith("left")) {
        x = margin;
      } else if (options.numberPosition.endsWith("right")) {
        x = Math.max(margin, width - margin - textWidth);
      }

      const y = options.numberPosition.startsWith("top")
        ? Math.max(margin, height - margin - fontSize)
        : margin;

      page.drawText(label, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });
    }
  }

  return pdfDoc.save({ useObjectStreams: true });
}

export async function signPdfBuffer(
  source: Uint8Array,
  placements: SignaturePlacement[]
): Promise<Uint8Array> {
  if (placements.length === 0) {
    throw new Error("Place at least one signature before saving.");
  }

  const pdfDoc = await PDFDocument.load(source);
  const pages = pdfDoc.getPages();

  for (const placement of placements) {
    const page = pages[placement.pageIndex];
    if (!page) {
      throw new Error(`Invalid target page index: ${placement.pageIndex}`);
    }
    const embedded = await pdfDoc.embedPng(placement.pngBytes);
    const { width: pageW, height: pageH } = page.getSize();
    const drawW = Math.max(24, pageW * placement.widthRatio);
    const drawH = Math.max(12, drawW * placement.aspectRatio);
    const x = Math.max(0, Math.min(pageW - drawW, pageW * placement.xRatio));
    // PDF origin is bottom-left while UI coordinates are top-left
    const yFromTop = pageH * placement.yRatio;
    const y = Math.max(0, Math.min(pageH - drawH, pageH - yFromTop - drawH));

    page.drawImage(embedded, {
      x,
      y,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save({ useObjectStreams: true });
}

export async function protectPdfBuffer(
  source: Uint8Array,
  options: PdfProtectOptions
): Promise<Uint8Array> {
  const userPassword = options.userPassword.trim();
  const ownerPassword = (options.ownerPassword || userPassword).trim();
  if (!userPassword) {
    throw new Error("Enter a password to protect this PDF.");
  }

  const pdfDoc = await PDFDocument.load(source);
  pdfDoc.encrypt({
    userPassword,
    ownerPassword,
    algorithm: "AES-256",
    permissions: {
      printing: options.allowPrinting ? "highResolution" : false,
      copying: options.allowCopying,
      modifying: options.allowModifying,
      annotating: options.allowModifying,
      fillingForms: options.allowModifying,
      documentAssembly: options.allowModifying,
    },
  });

  return pdfDoc.save({ useObjectStreams: false });
}

export async function unlockPdfBuffer(
  source: Uint8Array,
  password: string
): Promise<Uint8Array> {
  if (!password) {
    throw new Error("Enter the PDF password to unlock it.");
  }

  const srcDoc = await PDFDocument.load(source, { password });
  const unlockedDoc = await PDFDocument.create();
  const indices = Array.from({ length: srcDoc.getPageCount() }, (_, i) => i);
  const copied = await unlockedDoc.copyPages(srcDoc, indices);
  for (const page of copied) {
    unlockedDoc.addPage(page);
  }
  return unlockedDoc.save({ useObjectStreams: true });
}

export async function bundleFilesToZip(
  entries: Array<{ name: string; data: Uint8Array | Blob }>
): Promise<Blob> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.data);
  }
  return zip.generateAsync({ type: "blob" });
}
