import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import { renderIsoSceneToSvg } from "@/lib/design/iso-svg-export";
import type { IsoSceneConfig } from "@/lib/design/iso-scene-types";
import { qualityTierToMaxEdge } from "@/lib/media/canvas-export";

export async function renderIsoSvgToCanvas(
  canvas: HTMLCanvasElement,
  config: IsoSceneConfig,
  opts: { quality?: ExportQualityTier; explodeOverride01?: number } = {}
): Promise<void> {
  const svgMarkup = renderIsoSceneToSvg(config, opts.explodeOverride01);
  const maxEdge = qualityTierToMaxEdge(opts.quality ?? "2K");
  const targetW = Math.min(3840, maxEdge);
  const targetH = Math.round((targetW * 596) / 904);

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve();
      };
      img.onerror = () => reject(new Error("Could not rasterize isometric SVG."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function recordIsoExplodeWebm(
  config: IsoSceneConfig,
  durationMs = 2400,
  fps = 24
): Promise<Blob> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder video export is unavailable in this browser.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = Math.round((1600 * 596) / 904);

  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
  });

  recorder.start();
  const totalFrames = Math.max(12, Math.round((durationMs / 1000) * fps));
  const frameIntervalMs = 1000 / fps;

  try {
    for (let i = 0; i <= totalFrames; i += 1) {
      const t = i / totalFrames;
      // Smooth sine inhale/exhale explode loop (0 -> 1 -> 0)
      const explode01 = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
      await renderIsoSvgToCanvas(canvas, config, {
        quality: "HD",
        explodeOverride01: explode01,
      });
      await new Promise((r) => window.setTimeout(r, frameIntervalMs));
    }
  } finally {
    recorder.stop();
  }

  const blob = await done;
  canvas.width = 0;
  canvas.height = 0;
  return blob;
}
