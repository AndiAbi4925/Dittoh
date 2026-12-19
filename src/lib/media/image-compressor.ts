"use client";

import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";

export type CompressImageFormat = "webp" | "jpeg" | "png";

export interface ImageCompressOptions {
  format: CompressImageFormat;
  quality: number;
  maxWidth: number;
  targetKb: number | null;
  backgroundHex: string;
}

export interface CompressedImageResult {
  file: File;
  blob: Blob;
  url: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  effectiveQuality: number;
}

const MIME_MAP: Record<CompressImageFormat, string> = {
  webp: "image/webp",
  jpeg: "image/jpeg",
  png: "image/png",
};

const EXT_MAP: Record<CompressImageFormat, string> = {
  webp: "webp",
  jpeg: "jpg",
  png: "png",
};

function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Browser failed to encode ${mime}.`));
      },
      mime,
      quality
    );
  });
}

export async function compressImageInBrowser(
  file: File,
  options: ImageCompressOptions
): Promise<CompressedImageResult> {
  const bitmap = await decodeImageBitmapResilient(file, {
    maxDimension: options.maxWidth > 0 ? Math.max(options.maxWidth, 2048) : 4096,
    fileName: file.name,
  });
  const srcW = bitmap.width;
  const srcH = bitmap.height;

  const scale =
    options.maxWidth > 0 && srcW > options.maxWidth
      ? options.maxWidth / srcW
      : 1;
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not create 2D canvas context.");
  }

  if (options.format === "jpeg") {
    ctx.fillStyle = options.backgroundHex || "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
  }
  ctx.drawImage(bitmap, 0, 0, outW, outH);
  bitmap.close();

  const mime = MIME_MAP[options.format];
  let effectiveQuality = options.quality;
  let blob: Blob;

  if (options.format === "png") {
    blob = await encodeCanvasBlob(canvas, mime);
    effectiveQuality = 1;
  } else if (options.targetKb && options.targetKb > 0) {
    const targetBytes = options.targetKb * 1024;
    let low = 0.12;
    let high = 0.96;
    let bestBlob = await encodeCanvasBlob(canvas, mime, low);
    let bestQ = low;

    for (let iter = 0; iter < 6; iter++) {
      const mid = (low + high) / 2;
      const candidate = await encodeCanvasBlob(canvas, mime, mid);
      if (candidate.size <= targetBytes) {
        bestBlob = candidate;
        bestQ = mid;
        low = mid;
      } else {
        high = mid;
      }
    }
    blob = bestBlob;
    effectiveQuality = Math.round(bestQ * 100) / 100;
  } else {
    blob = await encodeCanvasBlob(
      canvas,
      mime,
      Math.max(0.1, Math.min(1, options.quality))
    );
  }

  canvas.width = 0;
  canvas.height = 0;

  const outName = `${sanitizePdfStem(file.name, "dittoh-image")}.${EXT_MAP[options.format]}`;
  const outFile = new File([blob], outName, { type: mime });

  return {
    file: outFile,
    blob,
    url: URL.createObjectURL(blob),
    originalBytes: file.size,
    compressedBytes: blob.size,
    width: outW,
    height: outH,
    effectiveQuality,
  };
}
