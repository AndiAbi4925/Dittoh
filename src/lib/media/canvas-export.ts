import type { ExportQualityTier } from "@/lib/design/tokens-v4";

export const QUALITY_TIER_MAX_EDGE: Record<ExportQualityTier, number> = {
  HD: 1280,
  "2K": 2048,
  "4K": 3840,
};

export function qualityTierToMaxEdge(tier: ExportQualityTier): number {
  return QUALITY_TIER_MAX_EDGE[tier];
}

export function computeScaledDimensions(
  width: number,
  height: number,
  tier: ExportQualityTier,
  allowUpscale = true
): { width: number; height: number; scale: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const targetMax = qualityTierToMaxEdge(tier);
  const currentMax = Math.max(safeW, safeH);
  const rawScale = targetMax / currentMax;
  const scale = allowUpscale ? rawScale : Math.min(1, rawScale);
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    scale,
  };
}

export function scaleCanvasForTier(
  source: HTMLCanvasElement,
  tier: ExportQualityTier,
  pixelated = false
): HTMLCanvasElement {
  const { width, height } = computeScaledDimensions(
    source.width,
    source.height,
    tier,
    true
  );
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) {
    return out;
  }
  ctx.imageSmoothingEnabled = !pixelated;
  if (!pixelated) {
    ctx.imageSmoothingQuality = "high";
  }
  ctx.drawImage(source, 0, 0, width, height);
  return out;
}

export async function canvasToPngBlob(
  canvas: HTMLCanvasElement,
  tier?: ExportQualityTier,
  pixelated = false
): Promise<Blob | null> {
  const target = tier ? scaleCanvasForTier(canvas, tier, pixelated) : canvas;
  const blob = await new Promise<Blob | null>((resolve) =>
    target.toBlob(resolve, "image/png")
  );
  if (target !== canvas) {
    target.width = 0;
    target.height = 0;
  }
  return blob;
}

export async function copyCanvasToClipboard(
  canvas: HTMLCanvasElement,
  tier?: ExportQualityTier
): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard ||
    typeof ClipboardItem === "undefined"
  ) {
    return false;
  }
  const blob = await canvasToPngBlob(canvas, tier);
  if (!blob) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function pickSupportedVideoMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") {
    return null;
  }
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return null;
}

export async function recordAnimatedCanvasVideo(options: {
  canvas: HTMLCanvasElement;
  durationMs: number;
  fps: number;
  renderFrame: (progress01: number, elapsedMs: number) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; mimeType: string }> {
  const mimeType = pickSupportedVideoMimeType();
  if (!mimeType || typeof options.canvas.captureStream !== "function") {
    throw new Error(
      "Live video recording is unavailable in this browser. Try Chrome, Edge, or Firefox."
    );
  }

  const fps = Math.max(12, Math.min(60, Math.round(options.fps)));
  const durationMs = Math.max(500, Math.min(30_000, Math.round(options.durationMs)));
  const stream = options.canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  return await new Promise<{ blob: Blob; mimeType: string }>((resolve, reject) => {
    let rafId = 0;
    let settled = false;

    const cleanup = () => {
      window.cancelAnimationFrame(rafId);
      for (const track of stream.getTracks()) {
        track.stop();
      }
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      reject(err);
    };

    if (options.signal) {
      options.signal.addEventListener(
        "abort",
        () => fail(new Error("Recording cancelled.")),
        { once: true }
      );
    }

    recorder.onerror = () => fail(new Error("Video recording failed."));
    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        blob: new Blob(chunks, { type: mimeType }),
        mimeType,
      });
    };

    options.renderFrame(0, 0);
    recorder.start(100);
    const startTime = performance.now();

    const tick = (now: number) => {
      if (settled) return;
      const elapsed = now - startTime;
      const progress01 = Math.min(1, elapsed / durationMs);
      options.renderFrame(progress01, elapsed);
      if (elapsed >= durationMs) {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
  });
}
