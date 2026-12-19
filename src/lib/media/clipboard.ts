import {
  SUPPORTED_RASTER_EXTENSIONS,
  SUPPORTED_RAW_EXTENSIONS,
} from "@/lib/constants";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { extractFileExtension } from "@/lib/media/validation";

const KNOWN_MEDIA_EXTS = new Set<string>([
  ...SUPPORTED_RASTER_EXTENSIONS,
  ...SUPPORTED_RAW_EXTENSIONS,
]);

const CONVERTIBLE_CLIPBOARD_MIMES = new Set([
  "image/tiff",
  "image/bmp",
  "image/x-ms-bmp",
  "image/gif",
  "image/svg+xml",
]);

function inferExtensionFromMime(mime: string): string {
  const lower = mime.trim().toLowerCase();
  if (lower === "image/jpeg" || lower === "image/jpg") return "jpg";
  if (lower === "image/webp") return "webp";
  if (lower === "image/heic") return "heic";
  if (lower === "image/heif") return "heif";
  return "png";
}

function isSupportedMediaCandidate(file: File): boolean {
  const mime = (file.type || "").trim().toLowerCase();
  if (mime.startsWith("image/")) {
    return true;
  }
  const ext = extractFileExtension(file.name);
  return ext.length > 0 && KNOWN_MEDIA_EXTS.has(ext);
}

/**
 * Normalizes a clipboard image File. Safari on macOS often places copied images
 * on the clipboard as `image/tiff` or unnamed blobs; this converts convertible
 * formats to standard PNG and guarantees a valid filename extension.
 */
export async function normalizeClipboardMediaFile(raw: File): Promise<File> {
  const mime = (raw.type || "").trim().toLowerCase();
  const ext = extractFileExtension(raw.name);

  if (
    CONVERTIBLE_CLIPBOARD_MIMES.has(mime) &&
    typeof document !== "undefined"
  ) {
    try {
      const bitmap = await decodeImageBitmapResilient(raw, {
        maxDimension: 4096,
        fileName: raw.name,
      });
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close?.();
        const pngBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png")
        );
        canvas.width = 0;
        canvas.height = 0;
        if (pngBlob) {
          return new File([pngBlob], "pasted-image.png", { type: "image/png" });
        }
      } else {
        bitmap.close?.();
      }
    } catch {
      // Fall through and let standard decoder/validator handle or report error cleanly.
    }
  }

  if (ext && KNOWN_MEDIA_EXTS.has(ext)) {
    return raw;
  }

  const inferredExt = inferExtensionFromMime(mime);
  const safeName =
    raw.name && raw.name.trim().length > 0 && raw.name !== "image.png"
      ? `${raw.name.replace(/\.[^/.]+$/, "")}.${inferredExt}`
      : `pasted-image.${inferredExt}`;

  return new File([raw], safeName, {
    type: mime.startsWith("image/") ? mime : `image/${inferredExt === "jpg" ? "jpeg" : inferredExt}`,
  });
}

/**
 * Extracts a media File from a DOM ClipboardEvent across Chrome, Safari, Firefox,
 * and macOS Finder file copy-paste (which may expose files with empty MIME types).
 */
export function extractMediaFileFromClipboardData(
  data: DataTransfer | null | undefined
): File | null {
  if (!data) {
    return null;
  }

  // 1. Check clipboardData.files first (covers macOS Finder Cmd+C -> Cmd+V reliably)
  if (data.files && data.files.length > 0) {
    for (let i = 0; i < data.files.length; i += 1) {
      const f = data.files[i];
      if (f && isSupportedMediaCandidate(f)) {
        return f;
      }
    }
  }

  // 2. Check clipboardData.items (covers screenshots & "Copy Image" from web/apps)
  if (data.items && data.items.length > 0) {
    for (let i = 0; i < data.items.length; i += 1) {
      const item = data.items[i];
      if (!item || item.kind !== "file") {
        continue;
      }
      const f = item.getAsFile();
      if (f && isSupportedMediaCandidate(f)) {
        return f;
      }
    }
  }

  return null;
}

/**
 * Reads an image from the Async Clipboard API (`navigator.clipboard.read()`).
 * Required as a reliable user-gesture path in Safari on macOS and iOS.
 */
export async function readImageFromAsyncClipboard(): Promise<
  { ok: true; file: File } | { ok: false; message: string }
> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.read !== "function"
  ) {
    return {
      ok: false,
      message:
        "Direct clipboard read is unavailable in this browser. Press Cmd+V / Ctrl+V or choose a photo.",
    };
  }

  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imageType =
        item.types.find((t) => t === "image/png") ??
        item.types.find((t) => t === "image/jpeg") ??
        item.types.find((t) => t === "image/webp") ??
        item.types.find((t) => t.startsWith("image/"));

      if (imageType) {
        const blob = await item.getType(imageType);
        const ext = inferExtensionFromMime(imageType);
        const raw = new File([blob], `pasted-image.${ext}`, {
          type: imageType,
        });
        const normalized = await normalizeClipboardMediaFile(raw);
        return { ok: true, file: normalized };
      }
    }

    return {
      ok: false,
      message:
        "No image found in your clipboard. Copy a photo or screenshot first, then try again.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Clipboard access was blocked or empty. Allow Paste in your browser or choose a photo.",
    };
  }
}
