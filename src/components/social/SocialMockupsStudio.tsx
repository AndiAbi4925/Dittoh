"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { SocialMockupControls } from "@/components/social/SocialMockupControls";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { RecipeShareControl } from "@/components/studio/RecipeShareControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import { readRecipeFromWindowHash } from "@/lib/tools/recipe-browser";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
  qualityTierToMaxEdge,
  recordAnimatedCanvasVideo,
} from "@/lib/media/canvas-export";
import {
  decodeImageBitmapResilient,
  isLikelyImageFile,
} from "@/lib/media/safe-bitmap";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes } from "@/lib/pdf/pdf-operations";
import {
  DEFAULT_SOCIAL_MOCKUP_CONFIG,
  sanitizeSocialMockupConfig,
  type SocialMockupConfig,
} from "@/lib/social/mockup-types";
import {
  applySocialPreset,
  getSocialPresetById,
  resolveInitialSocialPreset,
  toSocialVisualRailItems,
} from "@/lib/social/social-presets";
import { renderSocialMockupToCanvas } from "@/lib/social/social-renderer";
import { prefersReducedMotion, useInView } from "@/lib/motion/tactile-loop";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

const DEMO_COPY_PACKS: ReadonlyArray<Partial<SocialMockupConfig>> = [
  {
    displayName: "Nadia Hartono",
    handle: "@nadia.builds",
    widgetAppLabel: "DITTOH STUDIO",
    widgetMetric: "14,820",
    widgetDelta: "+24.8%",
    widgetCaption: "Local exports shipped this week",
    postBody:
      "Switched our entire video caption and sticker workflow to local browser tools. Zero cloud wait times, 4K PNGs straight to clipboard.",
    bubbleText:
      "Just dropped the final 4K overlay pack. Everything rendered locally in 3 seconds.",
    locationTitle: "Shibuya Crossing",
    locationMeta: "Tokyo, JP · 35.6595 N",
    toastApp: "Dittoh",
    toastTitle: "Export Complete",
    toastBody: "launch-overlay-4k.png saved to Downloads",
  },
  {
    displayName: "Mateo Silva",
    handle: "@mateofilms",
    widgetAppLabel: "REEL ANALYTICS",
    widgetMetric: "92.4K",
    widgetDelta: "+61.2%",
    widgetCaption: "Average watch completion on 9:16 cuts",
    postBody:
      "Tip for short-form editors: drop a clean 4x2 iOS KPI widget over your opening hook instead of noisy stock graphics.",
    bubbleText:
      "Can you send the transparent PNG follow pill before tonight's upload?",
    locationTitle: "Kyoto Station",
    locationMeta: "Kyoto, JP · 34.9858 N",
    toastApp: "Studio",
    toastTitle: "Render Finished",
    toastBody: "episode-14-final.mp4 ready for upload",
  },
  {
    displayName: "Sora Takahashi",
    handle: "@sora.design",
    widgetAppLabel: "RELEASE TRACKER",
    widgetMetric: "v4.0",
    widgetDelta: "100% LOCAL",
    widgetCaption: "Zero cloud queues across 30+ tools",
    postBody:
      "Built the whole launch deck with transparent rating cards, perforated postage stickers, and local Whisper subtitles in one tab.",
    bubbleText:
      "Checked the print proof and the warm paper halftone looks sharp.",
    locationTitle: "Soho Studio",
    locationMeta: "London, UK · 51.5136 N",
    toastApp: "Figma Sync",
    toastTitle: "Tokens Updated",
    toastBody: "OP-1 warm paper system published",
  },
];

export function SocialMockupsStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialSocialPreset(searchParams.get("preset")),
    [searchParams]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const avatarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<SocialMockupConfig>(() =>
    applySocialPreset(DEFAULT_SOCIAL_MOCKUP_CONFIG, initialPreset)
  );
  const railPresets = useMemo(() => toSocialVisualRailItems(), []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getSocialPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig((prev) => applySocialPreset(prev, preset));
  }, []);
  const [avatarEpoch, setAvatarEpoch] = useState<number>(0);
  const [hasAvatar, setHasAvatar] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [copiedPng, setCopiedPng] = useState<boolean>(false);
  const [demoPackIndex, setDemoPackIndex] = useState<number>(0);
  const [handoffFiles, setHandoffFiles] = useState<File[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Switch between 7 overlay types or export transparent 4K PNGs."
  );

  const handleCycleDemoPack = useCallback(() => {
    const nextIdx = (demoPackIndex + 1) % DEMO_COPY_PACKS.length;
    setDemoPackIndex(nextIdx);
    const pack = DEMO_COPY_PACKS[nextIdx];
    if (pack) {
      setConfig((prev) => sanitizeSocialMockupConfig({ ...prev, ...pack }));
      setStatusMessage(`Loaded sample creator copy pack #${nextIdx + 1}.`);
    }
  }, [demoPackIndex]);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["design-mockup", "image-sticker", "image-halftone", "pdf-from-image"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const buildTransparentExportCanvas = useCallback(
    (tier: ExportQualityTier): HTMLCanvasElement => {
      const out = document.createElement("canvas");
      const maxW = Math.min(1800, qualityTierToMaxEdge(tier));
      const maxH = Math.round((maxW * 2) / 3);
      renderSocialMockupToCanvas(out, config, {
        includeBackdrop: false,
        outputWidthPx: maxW,
        outputHeightPx: maxH,
        avatarCanvas: avatarCanvasRef.current,
      });
      return out;
    },
    [config]
  );

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    const canvas = buildTransparentExportCanvas("2K");
    try {
      const blob = await canvasToPngBlob(canvas, "2K");
      if (!blob) return [];
      return [
        new File([blob], `dittoh-${config.kind}-overlay.png`, {
          type: "image/png",
        }),
      ];
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }, [buildTransparentExportCanvas, config.kind]);

  const handleDownloadPng = useCallback(async () => {
    setIsExporting(true);
    try {
      const canvas = buildTransparentExportCanvas(exportQuality);
      const blob = await canvasToPngBlob(canvas, exportQuality);
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) return;
      const outName = `dittoh-${config.kind}-${exportQuality.toLowerCase()}.png`;
      triggerBlobDownload(blob, outName);
      setHandoffFiles([new File([blob], outName, { type: "image/png" })]);
      setStatusMessage(
        `Saved transparent ${exportQuality} PNG (${formatBytes(blob.size)}).`
      );
    } finally {
      setIsExporting(false);
    }
  }, [buildTransparentExportCanvas, config.kind, exportQuality]);

  const handleCopyPng = useCallback(async () => {
    const canvas = buildTransparentExportCanvas("HD");
    const ok = await copyCanvasToClipboard(canvas);
    canvas.width = 0;
    canvas.height = 0;
    if (ok) {
      setCopiedPng(true);
      setStatusMessage("Copied transparent overlay PNG to clipboard.");
      window.setTimeout(() => setCopiedPng(false), 1800);
    } else {
      setStatusMessage("Clipboard image write unavailable in this browser.");
    }
  }, [buildTransparentExportCanvas]);

  const handleRecordOverlayVideo = useCallback(async () => {
    if (isRecording) return;
    setIsRecording(true);
    setStatusMessage("Recording 2.4s animated WebM overlay clip...");
    const recCanvas = document.createElement("canvas");
    try {
      const { blob } = await recordAnimatedCanvasVideo({
        canvas: recCanvas,
        durationMs: 2400,
        fps: 30,
        renderFrame: (progress01) => {
          renderSocialMockupToCanvas(recCanvas, config, {
            includeBackdrop: config.backdrop !== "checker",
            outputWidthPx: 1080,
            outputHeightPx: 720,
            animationPhase01: progress01,
            avatarCanvas: avatarCanvasRef.current,
          });
        },
      });
      const outName = `dittoh-${config.kind}-motion.webm`;
      triggerBlobDownload(blob, outName);
      setStatusMessage(
        `Saved animated WebM clip (${formatBytes(blob.size)}).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record WebM clip."
      );
    } finally {
      recCanvas.width = 0;
      recCanvas.height = 0;
      setIsRecording(false);
    }
  }, [config, isRecording]);

  const patchConfig = useCallback((partial: Partial<SocialMockupConfig>) => {
    setConfig((prev) => sanitizeSocialMockupConfig({ ...prev, ...partial }));
  }, []);

  const handleUploadAvatar = useCallback(async (file: File) => {
    if (!isLikelyImageFile(file)) {
      setStatusMessage("Choose a PNG, JPG, or WebP avatar image.");
      return;
    }
    try {
      const bitmap = await decodeImageBitmapResilient(file, {
        maxDimension: 1024,
        fileName: file.name,
      });
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      if (ctx) {
        const s = Math.min(bitmap.width, bitmap.height);
        ctx.drawImage(
          bitmap,
          (bitmap.width - s) / 2,
          (bitmap.height - s) / 2,
          s,
          s,
          0,
          0,
          256,
          256
        );
      }
      bitmap.close();
      avatarCanvasRef.current = c;
      setHasAvatar(true);
      setAvatarEpoch((prev) => prev + 1);
      setStatusMessage(`Loaded avatar photo from ${file.name}.`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not decode avatar photo."
      );
    }
  }, []);

  const handleClearAvatar = useCallback(() => {
    avatarCanvasRef.current = null;
    setHasAvatar(false);
    setAvatarEpoch((prev) => prev + 1);
    setStatusMessage("Switched back to monogram avatar.");
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const res =
        readRecipeFromWindowHash<Partial<SocialMockupConfig>>("social-mockups");
      if (res && res.ok) {
        setConfig(sanitizeSocialMockupConfig(res.recipe.payload));
        setStatusMessage(`Hydrated shared overlay recipe "${res.recipe.label}".`);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const isCanvasVisible = useInView(previewCanvasRef);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    if (!isAnimating || !isCanvasVisible || prefersReducedMotion()) {
      renderSocialMockupToCanvas(canvas, config, {
        includeBackdrop: true,
        outputWidthPx: 1080,
        outputHeightPx: 720,
        avatarCanvas: avatarCanvasRef.current,
      });
      return;
    }

    let rafId = 0;
    let lastNow = 0;
    let elapsedMs = 0;
    const loopMs = 1900;

    const tick = (now: number) => {
      const dtMs = lastNow ? Math.min(now - lastNow, 33.33) : 16.67;
      lastNow = now;
      elapsedMs = (elapsedMs + dtMs) % loopMs;
      const phase01 = elapsedMs / loopMs;
      renderSocialMockupToCanvas(canvas, config, {
        includeBackdrop: true,
        outputWidthPx: 1080,
        outputHeightPx: 720,
        animationPhase01: phase01,
        avatarCanvas: avatarCanvasRef.current,
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [avatarEpoch, config, isAnimating, isCanvasVisible]);

  return (
    <StudioShell
      toolId="social-mockups"
      sectionLabel="Design & Social"
      sectionHref="/tools#design"
      title="Social Mockups, iOS Widgets & Post Cards"
      description="Create crisp 4K transparent overlays for Reels, YouTube, and product launches: iOS widgets, thread posts, message bubbles, follow pills, ratings, and macOS toasts."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Overlay Presets"
            presets={railPresets}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
            scrollable
          />
          <Op1EncoderStrip
            heading="Card Encoders"
            dials={[
              {
                label: "RADIUS",
                channel: "orange",
                value: config.cornerRadius,
                min: 8,
                max: 44,
                step: 2,
                defaultValue: DEFAULT_SOCIAL_MOCKUP_CONFIG.cornerRadius,
                unit: "px",
                onChange: (next) => patchConfig({ cornerRadius: next }),
              },
              {
                label: "SHADOW",
                channel: "blue",
                value: config.shadowDepth,
                min: 0,
                max: 60,
                step: 2,
                defaultValue: DEFAULT_SOCIAL_MOCKUP_CONFIG.shadowDepth,
                unit: "px",
                onChange: (next) => patchConfig({ shadowDepth: next }),
              },
              {
                label: "SCALE",
                channel: "green",
                value: config.scalePct,
                min: 75,
                max: 118,
                step: 1,
                defaultValue: DEFAULT_SOCIAL_MOCKUP_CONFIG.scalePct,
                unit: "%",
                onChange: (next) => patchConfig({ scalePct: next }),
              },
              {
                label: "TILT",
                channel: "ochre",
                value: config.tiltDeg,
                min: -14,
                max: 14,
                step: 1,
                defaultValue: DEFAULT_SOCIAL_MOCKUP_CONFIG.tiltDeg,
                unit: "d",
                onChange: (next) => patchConfig({ tiltDeg: next }),
              },
            ]}
          />
          <SocialMockupControls
            config={config}
            onPatch={patchConfig}
            onUploadAvatar={(file) => void handleUploadAvatar(file)}
            hasAvatar={hasAvatar}
            onClearAvatar={handleClearAvatar}
          />
        </div>

        <div className="space-y-4 lg:col-span-7">
          <StudioPlateFrame
            plateCode="CH 04 · PLATE SM"
            title="Live Overlay Stage"
            channel="ochre"
            hint="Transparent 4K PNG or animated WebM · Local render"
            readout={`${config.kind.toUpperCase()} · ${config.theme.toUpperCase()} · ${config.scalePct}%`}
            topActions={
              <>
                <button
                  type="button"
                  onClick={handleCycleDemoPack}
                  className="dittoh-btn rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  Swap Sample Copy
                </button>
                <RecipeShareControl
                  studioId="social-mockups"
                  label={`${config.kind}-${config.displayName}`}
                  payload={config}
                  onImportPayload={(incoming) => {
                    setConfig(sanitizeSocialMockupConfig(incoming));
                  }}
                  onNotice={setStatusMessage}
                />
              </>
            }
            footer={
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <BottomExportDock
                    primaryLabel={`Download ${exportQuality} PNG`}
                    onDownload={handleDownloadPng}
                    downloading={isExporting}
                    onCopy={handleCopyPng}
                    copyLabel="Copy PNG"
                    copied={copiedPng}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    handoffFiles={handoffFiles}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="social-mockups"
                    handoffTargets={handoffTargets}
                  />
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => void handleRecordOverlayVideo()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:opacity-50"
                  >
                    {isRecording ? "Recording..." : "Export WebM"}
                  </button>
                </div>

                <p className="text-center font-mono text-[11px] text-[var(--muted-ink)]">
                  {statusMessage}
                </p>
              </div>
            }
          >
            <div className="relative overflow-hidden rounded-[4px] border border-[var(--rule)]">
              <canvas
                ref={previewCanvasRef}
                className="aspect-[3/2] h-auto w-full object-contain"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <AnimateReplayPill
                  playing={isAnimating}
                  onToggle={() => setIsAnimating((prev) => !prev)}
                  idleLabel="Animate Entrance"
                  playingLabel="Looping"
                />
              </div>
            </div>
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
