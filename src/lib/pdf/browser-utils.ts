"use client";

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerPdfBytesDownload(
  bytes: Uint8Array,
  fileName: string
): File {
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy], { type: "application/pdf" });
  triggerBlobDownload(blob, fileName);
  return new File([blob], fileName, { type: "application/pdf" });
}

export function pdfBytesToFile(bytes: Uint8Array, fileName: string): File {
  const copy = new Uint8Array(bytes);
  return new File([copy], fileName, { type: "application/pdf" });
}

/**
 * Normalizes any browser-decodable image (PNG, JPEG, WebP, AVIF, BMP) into
 * clean PNG or JPEG bytes accepted by @cantoo/pdf-lib.
 */
export async function normalizeBrowserImageForPdf(
  file: File
): Promise<{ bytes: Uint8Array; mime: "image/png" | "image/jpeg"; name: string }> {
  const lower = file.name.toLowerCase();
  const rawBytes = new Uint8Array(await file.arrayBuffer());

  if (file.type === "image/png" || lower.endsWith(".png")) {
    return { bytes: rawBytes, mime: "image/png", name: file.name };
  }
  if (
    file.type === "image/jpeg" ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg")
  ) {
    return { bytes: rawBytes, mime: "image/jpeg", name: file.name };
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error(`Could not decode image ${file.name}.`);
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(`Failed to convert ${file.name} to PNG.`));
    }, "image/png");
  });
  canvas.width = 0;
  canvas.height = 0;

  return {
    bytes: new Uint8Array(await pngBlob.arrayBuffer()),
    mime: "image/png",
    name: file.name,
  };
}
