import { buildSpecSheetPdfBytes } from "@/lib/export/spec-sheet-pdf";
import type { SpecSheetOptions } from "@/lib/export/spec-sheet-types";
import { triggerPdfBytesDownload } from "@/lib/pdf/browser-utils";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";

export async function canvasToSpecSheetPngBytes(
  canvas: HTMLCanvasElement
): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) {
    throw new Error("Could not capture studio canvas for spec sheet.");
  }
  return new Uint8Array(await blob.arrayBuffer());
}

export async function svgStringToSpecSheetPngBytes(
  svgMarkup: string,
  width = 2200,
  height = 1400
): Promise<Uint8Array> {
  const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not rasterize SVG for spec sheet."));
      el.src = url;
    });
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return await canvasToSpecSheetPngBytes(canvas);
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function downloadSpecSheetPdf(
  options: SpecSheetOptions,
  fileStem: string
): Promise<number> {
  const bytes = await buildSpecSheetPdfBytes(options);
  const stem = sanitizePdfStem(fileStem || options.title || "dittoh-spec");
  const filename = `${stem}-${options.paper}-${options.orientation}-spec.pdf`;
  triggerPdfBytesDownload(bytes, filename);
  return bytes.byteLength;
}
