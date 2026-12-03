"use client";

import { PDFDocument } from "@cantoo/pdf-lib";
import type {
  PdfPageThumbnail,
  PdfToImagesOptions,
  RenderedPdfPageImage,
} from "@/lib/pdf/types";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";

const LOCAL_PDF_WORKER_SRC = "/wasm/pdf/pdf.worker.min.mjs";

type PdfJsModule = typeof import("pdfjs-dist");
let cachedPdfJsPromise: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!cachedPdfJsPromise) {
    cachedPdfJsPromise = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = LOCAL_PDF_WORKER_SRC;
      return mod;
    });
  }
  return cachedPdfJsPromise;
}

export async function inspectPdfDocument(
  bytes: Uint8Array,
  password?: string
): Promise<{ pageCount: number }> {
  const pdfjs = await loadPdfJs();
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({
    data: copy,
    password,
    useWorkerFetch: false,
  });
  try {
    const doc = await loadingTask.promise;
    return { pageCount: doc.numPages };
  } finally {
    await loadingTask.destroy();
  }
}

async function renderPageToCanvas(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page: any,
  scale: number
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not create 2D canvas context for PDF rendering.");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;

  return canvas;
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  options: { maxWidth?: number; password?: string; maxPages?: number } = {}
): Promise<PdfPageThumbnail[]> {
  const pdfjs = await loadPdfJs();
  const maxWidth = options.maxWidth ?? 240;
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({
    data: copy,
    password: options.password,
    useWorkerFetch: false,
  });
  const results: PdfPageThumbnail[] = [];

  try {
    const doc = await loadingTask.promise;
    const limit = options.maxPages
      ? Math.min(doc.numPages, options.maxPages)
      : doc.numPages;

    for (let pageNumber = 1; pageNumber <= limit; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2, maxWidth / Math.max(1, baseViewport.width));
      const canvas = await renderPageToCanvas(page, scale);
      results.push({
        pageNumber,
        dataUrl: canvas.toDataURL("image/jpeg", 0.78),
        width: canvas.width,
        height: canvas.height,
      });
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await loadingTask.destroy();
  }

  return results;
}

export async function renderSinglePdfPagePreview(
  bytes: Uint8Array,
  pageNumber: number,
  targetWidth = 760
): Promise<{ dataUrl: string; width: number; height: number; pageCount: number }> {
  const pdfjs = await loadPdfJs();
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({
    data: copy,
    useWorkerFetch: false,
  });

  try {
    const doc = await loadingTask.promise;
    const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
    const page = await doc.getPage(safePage);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(2.5, targetWidth / Math.max(1, baseViewport.width));
    const canvas = await renderPageToCanvas(page, scale);
    const result = {
      dataUrl: canvas.toDataURL("image/png"),
      width: canvas.width,
      height: canvas.height,
      pageCount: doc.numPages,
    };
    canvas.width = 0;
    canvas.height = 0;
    return result;
  } finally {
    await loadingTask.destroy();
  }
}

export async function renderPdfPagesToImages(
  bytes: Uint8Array,
  sourceFileName: string,
  options: PdfToImagesOptions,
  onProgress?: (done: number, total: number) => void
): Promise<RenderedPdfPageImage[]> {
  const pdfjs = await loadPdfJs();
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({
    data: copy,
    useWorkerFetch: false,
  });

  const mimeMap = {
    png: "image/png",
    jpeg: "image/jpeg",
    webp: "image/webp",
  } as const;
  const extMap = {
    png: "png",
    jpeg: "jpg",
    webp: "webp",
  } as const;

  const scale = options.dpi / 72;
  const stem = sanitizePdfStem(sourceFileName, "dittoh-page");
  const results: RenderedPdfPageImage[] = [];

  try {
    const doc = await loadingTask.promise;
    const targetPages =
      options.pageNumbers && options.pageNumbers.length > 0
        ? options.pageNumbers.filter((n) => n >= 1 && n <= doc.numPages)
        : Array.from({ length: doc.numPages }, (_, i) => i + 1);

    for (let i = 0; i < targetPages.length; i++) {
      const pageNumber = targetPages[i];
      if (pageNumber === undefined) continue;
      const page = await doc.getPage(pageNumber);
      const canvas = await renderPageToCanvas(page, scale);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error(`Failed to encode page ${pageNumber}.`));
          },
          mimeMap[options.format],
          options.format === "png" ? undefined : options.quality
        );
      });

      results.push({
        pageNumber,
        fileName: `${stem}-page-${String(pageNumber).padStart(2, "0")}.${extMap[options.format]}`,
        blob,
        width: canvas.width,
        height: canvas.height,
      });

      canvas.width = 0;
      canvas.height = 0;
      onProgress?.(i + 1, targetPages.length);
    }
  } finally {
    await loadingTask.destroy();
  }

  return results;
}

export async function compressPdfByRasterizing(
  bytes: Uint8Array,
  options: { dpi: number; quality: number },
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjs.getDocument({
    data: copy,
    useWorkerFetch: false,
  });

  const outDoc = await PDFDocument.create();
  outDoc.setCreator("Dittoh Local PDF Compressor");
  const scale = Math.max(72, Math.min(220, options.dpi)) / 72;

  try {
    const doc = await loadingTask.promise;
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(page, scale);
      const jpegBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error(`Compression failed on page ${pageNumber}.`));
          },
          "image/jpeg",
          Math.max(0.35, Math.min(0.92, options.quality))
        );
      });

      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const embedded = await outDoc.embedJpg(jpegBytes);
      const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      canvas.width = 0;
      canvas.height = 0;
      onProgress?.(pageNumber, doc.numPages);
    }
  } finally {
    await loadingTask.destroy();
  }

  return outDoc.save({ useObjectStreams: true });
}
