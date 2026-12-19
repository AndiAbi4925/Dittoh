import {
  computeWorkingDimensions,
  DEFAULT_MAX_WORKING_DIMENSION,
} from "@/lib/media/pixel-utils";
import { inspectMagicBytes } from "@/lib/media/validation";

export interface ResilientDecodeOptions {
  maxDimension?: number;
  signal?: AbortSignal;
  fileName?: string;
}

const CANONICAL_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/bmp",
  "image/heic",
  "image/heif",
]);

const LIKELY_IMAGE_EXT_RE =
  /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|svg|tiff?)$/i;

/**
 * Returns true if a File has an image MIME type or a recognized image filename
 * extension (handles OS/Finder drops where file.type is empty or
 * application/octet-stream).
 */
export function isLikelyImageFile(file: File): boolean {
  const mime = (file.type || "").trim().toLowerCase();
  if (mime.startsWith("image/")) {
    return true;
  }
  return LIKELY_IMAGE_EXT_RE.test(file.name);
}

/**
 * Resolves a clean canonical MIME type from actual file header bytes so
 * createImageBitmap never receives bogus OS types like application/octet-stream
 * or image/pjpeg.
 */
export function sniffCanonicalImageMime(
  headerBytes: Uint8Array,
  fallbackMime?: string
): string {
  const sig = inspectMagicBytes(headerBytes);
  switch (sig) {
    case "png":
      return "image/png";
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "isobmff-heic":
      return "image/heic";
    default:
      break;
  }

  // Check GIF, BMP, AVIF, and SVG for non-Photo-to-ASCII studios (e.g. QR/Favicon, Sign, Mockup)
  if (headerBytes.length >= 6) {
    const head6 = String.fromCharCode(
      headerBytes[0] ?? 0,
      headerBytes[1] ?? 0,
      headerBytes[2] ?? 0,
      headerBytes[3] ?? 0,
      headerBytes[4] ?? 0,
      headerBytes[5] ?? 0
    );
    if (head6 === "GIF87a" || head6 === "GIF89a") {
      return "image/gif";
    }
  }
  if (headerBytes.length >= 2 && headerBytes[0] === 0x42 && headerBytes[1] === 0x4d) {
    return "image/bmp";
  }
  if (headerBytes.length >= 12) {
    const ftyp = String.fromCharCode(
      headerBytes[4] ?? 0,
      headerBytes[5] ?? 0,
      headerBytes[6] ?? 0,
      headerBytes[7] ?? 0
    );
    const brand = String.fromCharCode(
      headerBytes[8] ?? 0,
      headerBytes[9] ?? 0,
      headerBytes[10] ?? 0,
      headerBytes[11] ?? 0
    ).toLowerCase();
    if (ftyp === "ftyp" && (brand === "avif" || brand === "avis")) {
      return "image/avif";
    }
  }
  if (headerBytes.length >= 4) {
    const textHead = new TextDecoder().decode(headerBytes).trimStart().toLowerCase();
    if (textHead.startsWith("<svg") || textHead.startsWith("<?xml")) {
      return "image/svg+xml";
    }
  }

  const lower = (fallbackMime ?? "").trim().toLowerCase();
  if (lower === "image/jpg" || lower === "image/pjpeg") return "image/jpeg";
  if (lower === "image/x-png") return "image/png";
  if (CANONICAL_IMAGE_MIMES.has(lower)) return lower;
  return "image/png";
}

function formatFriendlyDecodeError(fileName: string, mime: string): string {
  const cleanName = fileName.trim() || "this image";
  if (
    mime === "image/heic" ||
    mime === "image/heif" ||
    /\.hei[cf]$/i.test(cleanName)
  ) {
    return `This browser cannot decode HEIC/HEIF photos (${cleanName}) directly. Open Dittoh in Safari or export the photo to JPG or PNG first.`;
  }
  return `Could not decode ${cleanName}. The image may be corrupted, only partially downloaded (such as an unsynced cloud file), or saved with an unsupported color profile. Re-export it as JPG or PNG and try again.`;
}

function loadHtmlImageFromUrl(
  url: string,
  signal?: AbortSignal
): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    const onAbort = () => {
      el.src = "";
      reject(new Error("Image decoding cancelled."));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    el.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      if ((el.naturalWidth || el.width) <= 0 || (el.naturalHeight || el.height) <= 0) {
        reject(new Error("Decoded image reported zero dimensions."));
        return;
      }
      resolve(el);
    };
    el.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new Error("Browser image element failed to decode file."));
    };
    el.src = url;
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not serialize image as Data URL."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image bytes."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Main-thread HTMLImageElement decoder that handles CMYK/ICC/HDR/SVG/EXIF edge cases
 * where Chromium's createImageBitmap throws "The source image could not be decoded."
 */
export async function decodeBlobViaHtmlImageToRgba(
  blob: Blob,
  maxDim: number,
  options: { signal?: AbortSignal; fileName?: string } = {}
): Promise<{
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  wasDownsampled: boolean;
  rgba: Uint8ClampedArray;
}> {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    throw new Error("Main-thread image decoder is unavailable in this environment.");
  }

  const headerBuf = await blob.slice(0, Math.min(64, blob.size)).arrayBuffer();
  const canonicalMime = sniffCanonicalImageMime(new Uint8Array(headerBuf), blob.type);
  const typedBlob =
    blob.type === canonicalMime ? blob : new Blob([blob], { type: canonicalMime });

  let img: HTMLImageElement;
  const objectUrl = URL.createObjectURL(typedBlob);
  try {
    try {
      img = await loadHtmlImageFromUrl(objectUrl, options.signal);
    } catch (firstErr) {
      if (options.signal?.aborted) {
        throw firstErr;
      }
      // Retry via Data URL in case a strict WebView/COEP context blocked Blob URL image loads
      const dataUrl = await readBlobAsDataUrl(typedBlob);
      img = await loadHtmlImageFromUrl(dataUrl, options.signal);
    }
  } catch (err) {
    if (options.signal?.aborted) {
      throw err;
    }
    throw new Error(
      formatFriendlyDecodeError(options.fileName ?? "this photo", canonicalMime)
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;
  const target = computeWorkingDimensions(originalWidth, originalHeight, maxDim);

  const canvas = document.createElement("canvas");
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error("Could not acquire 2D canvas context for fallback decode.");
  }

  ctx.drawImage(img, 0, 0, target.width, target.height);
  const imageData = ctx.getImageData(0, 0, target.width, target.height);
  canvas.width = 0;
  canvas.height = 0;

  return {
    width: target.width,
    height: target.height,
    originalWidth,
    originalHeight,
    wasDownsampled: target.wasDownsampled,
    rgba: new Uint8ClampedArray(imageData.data),
  };
}

/**
 * Multi-tier resilient createImageBitmap helper safe for all Dittoh image/design/PDF studios.
 * Retries with relaxed color/orientation flags, downscaled decode, and main-thread HTMLImageElement fallback.
 */
export async function decodeImageBitmapResilient(
  input: Blob | File,
  options: ResilientDecodeOptions = {}
): Promise<ImageBitmap> {
  const maxDim = options.maxDimension ?? DEFAULT_MAX_WORKING_DIMENSION;
  const fileName =
    options.fileName ?? (input instanceof File ? input.name : "image");

  if (input.size <= 0) {
    throw new Error("This image file is empty. Please pick another file.");
  }

  const headerBuf = await input.slice(0, Math.min(64, input.size)).arrayBuffer();
  const canonicalMime = sniffCanonicalImageMime(
    new Uint8Array(headerBuf),
    input.type
  );
  const typedBlob =
    input.type === canonicalMime
      ? input
      : new Blob([input], { type: canonicalMime });

  // Tier 1-3: createImageBitmap with progressive fallbacks (skip direct createImageBitmap for SVG)
  if (typeof createImageBitmap === "function" && canonicalMime !== "image/svg+xml") {
    try {
      return await createImageBitmap(typedBlob);
    } catch {
      // Retry without color-profile / EXIF-orientation transforms
    }

    try {
      return await createImageBitmap(typedBlob, {
        colorSpaceConversion: "none",
        imageOrientation: "none",
      });
    } catch {
      // Retry with resized decode to avoid huge-megapixel GPU surface limits
    }

    try {
      return await createImageBitmap(typedBlob, {
        resizeWidth: maxDim,
        resizeQuality: "high",
        colorSpaceConversion: "none",
        imageOrientation: "none",
      });
    } catch {
      // Fall through to HTMLImageElement main-thread decode
    }
  }

  // Tier 4: Main-thread HTMLImageElement -> Canvas -> ImageBitmap
  if (typeof document !== "undefined" && typeof Image !== "undefined") {
    const decoded = await decodeBlobViaHtmlImageToRgba(typedBlob, maxDim, {
      signal: options.signal,
      fileName,
    });
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.width = 0;
      canvas.height = 0;
      throw new Error("Could not initialize 2D canvas for image bitmap conversion.");
    }
    const imageData = new ImageData(
      new Uint8ClampedArray(decoded.rgba),
      decoded.width,
      decoded.height
    );
    ctx.putImageData(imageData, 0, 0);
    try {
      return await createImageBitmap(canvas);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  throw new Error(formatFriendlyDecodeError(fileName, canonicalMime));
}
