"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  extractPeaksFromChannel,
  generateDemoSpeechPeaks,
  renderAudiogramToCanvas,
} from "@/lib/audio/audiogram-engine";
import {
  AUDIOGRAM_THEMES,
  DEFAULT_AUDIOGRAM_CONFIG,
  getAudiogramPresetById,
  resolveInitialAudiogramPreset,
  sanitizeAudiogramConfig,
  toAudiogramVisualRailItems,
  type AudiogramAspectId,
  type AudiogramConfig,
  type AudiogramStyleId,
  type AudiogramThemeId,
} from "@/lib/audio/audiogram-types";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToSpecSheetPngBytes,
  downloadSpecSheetPdf,
} from "@/lib/export/spec-sheet-canvas";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
  recordAnimatedCanvasVideo,
} from "@/lib/media/canvas-export";
import { prefersReducedMotion, useInView } from "@/lib/motion/tactile-loop";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

export function AudiogramStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialAudiogramPreset(searchParams.get("preset")),
    [searchParams]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<AudiogramConfig>(() =>
    sanitizeAudiogramConfig(initialPreset.config, DEFAULT_AUDIOGRAM_CONFIG)
  );
  const [peaks, setPeaks] = useState<number[]>(() =>
    generateDemoSpeechPeaks(220)
  );
  const [audioName, setAudioName] = useState<string>("demo-podcast-clip.wav");
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [scrubPct, setScrubPct] = useState<number>(42);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [isExporting, setIsExporting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPressingPdf, setIsPressingPdf] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Live demo waveform active. Drop any MP3, WAV, M4A, or OGG clip to extract real peaks locally."
  );

  const railItems = useMemo(() => toAudiogramVisualRailItems(), []);
  const isVisible = useInView(canvasRef);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["design-mockup", "video-compress", "video-trim", "pdf-from-image"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const patchConfig = useCallback((partial: Partial<AudiogramConfig>) => {
    setConfig((prev) =>
      sanitizeAudiogramConfig({ ...prev, ...partial }, DEFAULT_AUDIOGRAM_CONFIG)
    );
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getAudiogramPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig((prev) =>
      sanitizeAudiogramConfig({ ...prev, ...preset.config }, DEFAULT_AUDIOGRAM_CONFIG)
    );
    setStatusMessage(`Applied ${preset.label} audiogram preset.`);
  }, []);

  const handleLoadAudioFile = useCallback(async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setStatusMessage(`Decoding ${first.name} locally with WebAudio...`);
    try {
      const arrayBuf = await first.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuf);
        const channel = decoded.getChannelData(0);
        const extracted = extractPeaksFromChannel(channel, 240);
        setPeaks(extracted);
        setAudioName(first.name);
        const clampedSec = Math.max(3, Math.min(20, Math.round(decoded.duration)));
        setConfig((prev) =>
          sanitizeAudiogramConfig({ ...prev, durationSec: clampedSec }, DEFAULT_AUDIOGRAM_CONFIG)
        );
        setStatusMessage(
          `Extracted ${extracted.length} waveform peaks from ${first.name} (${decoded.duration.toFixed(1)}s).`
        );
      } finally {
        await ctx.close();
      }
    } catch {
      setStatusMessage("Could not decode that audio file in this browser.");
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!isPlaying || !isVisible || prefersReducedMotion()) {
      renderAudiogramToCanvas(canvas, config, peaks, scrubPct / 100);
      return;
    }

    let rafId = 0;
    let lastNow = 0;
    let elapsedMs = (scrubPct / 100) * config.durationSec * 1000;
    const cycleMs = config.durationSec * 1000;

    const tick = (now: number) => {
      const dtMs = lastNow ? Math.min(now - lastNow, 33.33) : 16.67;
      lastNow = now;
      elapsedMs = (elapsedMs + dtMs) % cycleMs;
      renderAudiogramToCanvas(canvas, config, peaks, elapsedMs / cycleMs);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, isPlaying, isVisible, peaks, scrubPct]);

  const handleDownloadPng = useCallback(async () => {
    setIsExporting(true);
    const out = document.createElement("canvas");
    try {
      renderAudiogramToCanvas(out, config, peaks, scrubPct / 100);
      const blob = await canvasToPngBlob(out, exportQuality);
      if (!blob) return;
      const stem = sanitizePdfStem(config.episodeTitle || "dittoh-audiogram");
      triggerBlobDownload(blob, `${stem}-${exportQuality.toLowerCase()}.png`);
      setStatusMessage(`Saved ${exportQuality} audiogram cover PNG (${formatBytes(blob.size)}).`);
    } finally {
      out.width = 0;
      out.height = 0;
      setIsExporting(false);
    }
  }, [config, exportQuality, peaks, scrubPct]);

  const handleCopyPng = useCallback(async () => {
    const out = document.createElement("canvas");
    try {
      renderAudiogramToCanvas(out, config, peaks, scrubPct / 100);
      const ok = await copyCanvasToClipboard(out);
      if (ok) {
        setCopiedPng(true);
        setStatusMessage("Copied audiogram frame PNG to clipboard.");
        window.setTimeout(() => setCopiedPng(false), 1800);
      }
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config, peaks, scrubPct]);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    const out = document.createElement("canvas");
    try {
      renderAudiogramToCanvas(out, config, peaks, scrubPct / 100);
      const blob = await canvasToPngBlob(out, "2K");
      if (!blob) return [];
      const stem = sanitizePdfStem(config.episodeTitle || "dittoh-audiogram");
      return [new File([blob], `${stem}-cover.png`, { type: "image/png" })];
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config, peaks, scrubPct]);

  const handleRecordWebm = useCallback(async () => {
    if (isRecording) return;
    setIsRecording(true);
    setIsPlaying(false);
    const durationMs = config.durationSec * 1000;
    setStatusMessage(`Recording ${config.durationSec}s 30fps audiogram clip (WebM)...`);
    const recCanvas = document.createElement("canvas");
    try {
      const { blob } = await recordAnimatedCanvasVideo({
        canvas: recCanvas,
        durationMs,
        fps: 30,
        renderFrame: (progress01) => {
          renderAudiogramToCanvas(recCanvas, config, peaks, progress01);
        },
      });
      const stem = sanitizePdfStem(config.episodeTitle || "dittoh-audiogram");
      triggerBlobDownload(blob, `${stem}-audiogram.webm`);
      setStatusMessage(`Saved animated audiogram WebM (${formatBytes(blob.size)}).`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record audiogram WebM."
      );
    } finally {
      recCanvas.width = 0;
      recCanvas.height = 0;
      setIsRecording(false);
    }
  }, [config, isRecording, peaks]);

  const handleExportSpecPdf = useCallback(
    async (prefs: SpecSheetExportSelection) => {
      setIsPressingPdf(true);
      const out = document.createElement("canvas");
      try {
        renderAudiogramToCanvas(out, config, peaks, scrubPct / 100);
        const pngBytes = await canvasToSpecSheetPngBytes(out);
        const theme = AUDIOGRAM_THEMES[config.theme];
        const bytes = await downloadSpecSheetPdf(
          {
            ...prefs,
            plateCode: "CH 04 | PLATE AG",
            studioName: "Podcast Audiogram & Waveform Maker",
            title: config.episodeTitle || "Episode Audiogram",
            subtitle: `${config.showTitle} | ${config.speakerLabel} | ${config.aspect}`,
            pngBytes,
            meta: [
              { label: "Waveform Mode", value: config.style.toUpperCase() },
              { label: "Aspect Ratio", value: config.aspect },
              { label: "Clip Duration", value: `${config.durationSec}s` },
              { label: "Audio Source", value: audioName },
            ],
            swatches: [
              { label: "Backdrop", hex: theme.bg },
              { label: "Accent", hex: theme.accent },
              { label: "Ink", hex: theme.ink },
            ],
          },
          sanitizePdfStem(config.episodeTitle || "dittoh-audiogram")
        );
        setStatusMessage(
          `Pressed ${prefs.paper.toUpperCase()} episode cover spec PDF (${formatBytes(bytes)}).`
        );
      } finally {
        out.width = 0;
        out.height = 0;
        setIsPressingPdf(false);
      }
    },
    [audioName, config, peaks, scrubPct]
  );

  return (
    <StudioShell
      toolId="audio-audiogram"
      sectionLabel="Video & Audio"
      sectionHref="/tools#media"
      title="Podcast Audiogram & Waveform Maker"
      description="Turn voice notes, podcast clips, or music previews into animated 9:16, 1:1, and 16:9 waveform videos and 4K episode covers completely locally with WebAudio."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Audiogram Presets"
            presets={railItems}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
          />

          <Op1EncoderStrip
            heading="Waveform Encoders"
            dials={[
              {
                label: "BARS",
                value: config.barCount,
                min: 20,
                max: 84,
                step: 4,
                defaultValue: 48,
                channel: "orange",
                onChange: (v) => patchConfig({ barCount: v }),
              },
              {
                label: "GAIN",
                value: config.gainPct,
                min: 50,
                max: 200,
                step: 5,
                defaultValue: 115,
                unit: "%",
                channel: "blue",
                onChange: (v) => patchConfig({ gainPct: v }),
              },
              {
                label: "RAD",
                value: config.barRadiusPx,
                min: 0,
                max: 16,
                step: 2,
                defaultValue: 6,
                unit: "px",
                channel: "green",
                onChange: (v) => patchConfig({ barRadiusPx: v }),
              },
              {
                label: "DUR",
                value: config.durationSec,
                min: 3,
                max: 20,
                step: 1,
                defaultValue: 6,
                unit: "s",
                channel: "ochre",
                onChange: (v) => patchConfig({ durationSec: v }),
              },
            ]}
          />

          <div className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  Waveform Style
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(["bars", "mirror", "ring", "pulse"] as AudiogramStyleId[]).map(
                    (style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => patchConfig({ style })}
                        className={`whitespace-nowrap rounded-[2px] border px-2 py-1 font-mono text-[10.5px] uppercase transition-colors ${
                          config.style === style
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                            : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                        }`}
                      >
                        {style}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  Aspect Frame
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(["1:1", "9:16", "16:9"] as AudiogramAspectId[]).map(
                    (aspect) => (
                      <button
                        key={aspect}
                        type="button"
                        onClick={() => patchConfig({ aspect })}
                        className={`whitespace-nowrap rounded-[2px] border px-1.5 py-1 font-mono text-[10.5px] transition-colors ${
                          config.aspect === aspect
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                            : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                        }`}
                      >
                        {aspect}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                Editorial Theme
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(Object.keys(AUDIOGRAM_THEMES) as AudiogramThemeId[]).map(
                  (themeId) => (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => patchConfig({ theme: themeId })}
                      className={`whitespace-nowrap rounded-[2px] border px-2 py-1 font-mono text-[10px] uppercase transition-colors ${
                        config.theme === themeId
                          ? "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--pure-white)]"
                          : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {themeId.replace("-", " ")}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--rule)] pt-3">
              <input
                type="text"
                value={config.showTitle}
                aria-label="Podcast show header"
                onChange={(e) => patchConfig({ showTitle: e.target.value })}
                placeholder="Show & Episode Label"
                className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
              />
              <input
                type="text"
                value={config.episodeTitle}
                aria-label="Episode headline"
                onChange={(e) => patchConfig({ episodeTitle: e.target.value })}
                placeholder="Episode Title"
                className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink)]"
              />
              <input
                type="text"
                value={config.speakerLabel}
                aria-label="Speaker name"
                onChange={(e) => patchConfig({ speakerLabel: e.target.value })}
                placeholder="Speaker Name"
                className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
              />
              <textarea
                rows={2}
                value={config.captionText}
                aria-label="Audiogram quote caption"
                onChange={(e) => patchConfig({ captionText: e.target.value })}
                placeholder="Highlighted quote or caption line..."
                className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink)]"
              />
            </div>
          </div>

          <PdfDropzone
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
            label={`Active audio: ${audioName}`}
            hint="Drop MP3, WAV, M4A, or OGG to extract real speech peaks locally"
            buttonLabel="Load Audio Clip"
            onFiles={(files) => void handleLoadAudioFile(files)}
          />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7">
          <StudioPlateFrame
            plateCode="CH 04 · PLATE AG"
            title={`Live Waveform Stage (${config.aspect})`}
            channel="ochre"
            hint="WebAudio peak envelope · 60fps canvas visualizer · 0 KB uploaded"
            readout={`${config.style.toUpperCase()} · ${config.barCount} BARS · ${config.durationSec}s`}
            topActions={
              <SpecSheetExportControl
                busy={isPressingPdf}
                label="Cover Spec PDF"
                onExport={handleExportSpecPdf}
              />
            }
            footer={
              <div className="space-y-3">
                <div className="mx-auto flex max-w-md items-center gap-2.5 font-mono text-[10.5px] text-[var(--muted-ink)]">
                  <span>{scrubPct}%</span>
                  <input
                    type="range"
                    aria-label="Scrub audiogram playhead"
                    min={0}
                    max={100}
                    value={scrubPct}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setScrubPct(Number(e.target.value));
                    }}
                    className="w-full accent-[var(--highlight)]"
                  />
                  <span>{config.durationSec}s</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <BottomExportDock
                    primaryLabel={`Download ${exportQuality} Cover`}
                    onDownload={handleDownloadPng}
                    downloading={isExporting}
                    onCopy={handleCopyPng}
                    copyLabel="Copy Frame"
                    copied={copiedPng}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="audio-audiogram"
                    handoffTargets={handoffTargets}
                  />
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => void handleRecordWebm()}
                    className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--ink)] px-4 py-2 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
                  >
                    {isRecording ? "Recording..." : "Export Audiogram WebM"}
                  </button>
                </div>

                <p
                  role="status"
                  className="text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
                >
                  {statusMessage}
                </p>
              </div>
            }
          >
            <div className="relative flex items-center justify-center overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--subtle)] p-3">
              <canvas
                ref={canvasRef}
                data-theme-preserve="true"
                className="h-auto max-h-[540px] w-full object-contain"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <AnimateReplayPill
                  playing={isPlaying}
                  onToggle={() => setIsPlaying((prev) => !prev)}
                  idleLabel="Play Waveform"
                  playingLabel="Animating"
                />
              </div>
            </div>
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
