export const OFFLINE_SHELL_CACHE = "dittoh-shell-v22";
export const OFFLINE_WASM_CACHE = "dittoh-wasm-v1";

export const OFFLINE_SHELL_ROUTES: readonly string[] = [
  "/",
  "/tools",
  "/templates",
  "/convert",
  "/convert/photo",
  "/convert/background",
  "/convert/style",
  "/convert/export",
  "/text",
  "/video",
  "/studio/pdf",
  "/studio/pdf/from-image",
  "/studio/pdf/to-image",
  "/studio/pdf/organize",
  "/studio/pdf/compress",
  "/studio/pdf/annotate",
  "/studio/pdf/sign",
  "/studio/pdf/security",
  "/studio/pdf/ocr",
  "/studio/docs/to-markdown",
  "/studio/docs/latex",
  "/studio/image/background",
  "/studio/image/sticker",
  "/studio/image/vectorize",
  "/studio/image/compress",
  "/studio/image/exif",
  "/studio/image/halftone",
  "/studio/video/captions",
  "/studio/video/compress",
  "/studio/video/trim",
  "/studio/audio/studio",
  "/studio/audio/audiogram",
  "/studio/design/colour",
  "/studio/design/mockup",
  "/studio/social/mockups",
  "/studio/social/chat",
  "/studio/design/charts",
  "/studio/design/isometric",
  "/studio/design/assets",
  "/studio/print/zine",
  "/studio/media/fetch",
  "/guide",
  "/privacy",
  "/terms",
] as const;

export const OFFLINE_CORE_ASSETS: readonly string[] = [
  "/theme-init.js",
  "/icon.svg",
  "/manifest.webmanifest",
  "/pwa-icon-192.png",
  "/pwa-icon-512.png",
  "/apple-touch-icon.png",
  "/wasm/pdf/pdf.worker.min.mjs",
  "/wasm/pixel/dittoh_pixel.wasm",
] as const;

/**
 * Self-hosted AI, RAW, FFmpeg WASM runtimes and guide GIFs cached on demand
 * (or lazily when first used) so every Dittoh tool works 100% offline.
 */
export const OFFLINE_WASM_PACK_ASSETS: readonly string[] = [
  "/wasm/models/u2netp.onnx",
  "/wasm/ort/ort-wasm-simd-threaded.mjs",
  "/wasm/ort/ort-wasm-simd-threaded.wasm",
  "/wasm/libraw/libraw.js",
  "/wasm/libraw/libraw.wasm",
  "/wasm/libraw/worker.js",
  "/wasm/ffmpeg/const.js",
  "/wasm/ffmpeg/errors.js",
  "/wasm/ffmpeg/ffmpeg-core.js",
  "/wasm/ffmpeg/ffmpeg-core.wasm",
  "/wasm/ffmpeg/worker.js",
  "/guide/step-1-upload.gif",
  "/guide/step-2-background.gif",
  "/guide/step-3-style.gif",
  "/guide/step-4-save.gif",
] as const;

export const OFFLINE_PACK_APPROX_MB = 49;

export function isCacheablePublicPath(pathname: string): boolean {
  if (
    pathname.startsWith("/api/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return false;
  }
  return true;
}
