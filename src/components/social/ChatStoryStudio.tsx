"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { ChatPlatformControls } from "@/components/social/ChatPlatformControls";
import { ChatScriptEditor } from "@/components/social/ChatScriptEditor";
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
  recordAnimatedCanvasVideo,
} from "@/lib/media/canvas-export";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes } from "@/lib/pdf/pdf-operations";
import {
  applyChatPreset,
  getChatPresetById,
  resolveInitialChatPreset,
  toChatVisualRailItems,
} from "@/lib/social/chat-presets";
import { renderChatStoryToCanvas } from "@/lib/social/chat-renderer";
import { prefersReducedMotion, useInView } from "@/lib/motion/tactile-loop";
import {
  DEFAULT_CHAT_STORY_CONFIG,
  STARTER_CHAT_SCRIPTS,
} from "@/lib/social/chat-scripts";
import { buildChatTimeline } from "@/lib/social/chat-timeline";
import {
  sanitizeChatStoryConfig,
  type ChatStoryConfig,
} from "@/lib/social/chat-types";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

export function ChatStoryStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialChatPreset(searchParams.get("preset")),
    [searchParams]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<ChatStoryConfig>(() =>
    applyChatPreset(DEFAULT_CHAT_STORY_CONFIG, initialPreset)
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [copiedPng, setCopiedPng] = useState<boolean>(false);
  const [handoffFiles, setHandoffFiles] = useState<File[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Loaded 4-turn launch story. Edit messages or export an animated WebM reel."
  );
  const railPresets = useMemo(() => toChatVisualRailItems(), []);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["design-mockup", "video-trim", "video-compress", "pdf-from-image"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const res = readRecipeFromWindowHash<Partial<ChatStoryConfig>>("social-chat");
      if (res && res.ok) {
        setConfig(sanitizeChatStoryConfig(res.recipe.payload, DEFAULT_CHAT_STORY_CONFIG));
        setStatusMessage(`Hydrated shared chat story "${res.recipe.label}".`);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getChatPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig((prev) => applyChatPreset(prev, preset));
  }, []);

  const timeline = useMemo(() => buildChatTimeline(config), [config]);

  const patchConfig = useCallback((partial: Partial<ChatStoryConfig>) => {
    setConfig((prev) =>
      sanitizeChatStoryConfig({ ...prev, ...partial }, DEFAULT_CHAT_STORY_CONFIG)
    );
  }, []);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    const out = document.createElement("canvas");
    try {
      renderChatStoryToCanvas(out, config, {
        elapsedMs: scrubMs ?? timeline.totalDurationMs,
      });
      const blob = await canvasToPngBlob(out, "2K");
      if (!blob) return [];
      return [
        new File([blob], `dittoh-chat-${config.platform}.png`, {
          type: "image/png",
        }),
      ];
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config, scrubMs, timeline.totalDurationMs]);

  const handleDownloadPng = useCallback(async () => {
    setIsExporting(true);
    const out = document.createElement("canvas");
    try {
      const targetMs = scrubMs ?? timeline.totalDurationMs;
      renderChatStoryToCanvas(out, config, { elapsedMs: targetMs });
      const blob = await canvasToPngBlob(out, exportQuality);
      if (!blob) return;
      const outName = `dittoh-chat-${config.platform}-${exportQuality.toLowerCase()}.png`;
      triggerBlobDownload(blob, outName);
      setHandoffFiles([new File([blob], outName, { type: "image/png" })]);
      setStatusMessage(
        `Saved ${exportQuality} chat frame PNG (${formatBytes(blob.size)}).`
      );
    } finally {
      out.width = 0;
      out.height = 0;
      setIsExporting(false);
    }
  }, [config, exportQuality, scrubMs, timeline.totalDurationMs]);

  const handleCopyPng = useCallback(async () => {
    const out = document.createElement("canvas");
    try {
      renderChatStoryToCanvas(out, config, {
        elapsedMs: scrubMs ?? timeline.totalDurationMs,
      });
      const ok = await copyCanvasToClipboard(out);
      if (ok) {
        setCopiedPng(true);
        setStatusMessage("Copied chat frame PNG to clipboard.");
        window.setTimeout(() => setCopiedPng(false), 1800);
      } else {
        setStatusMessage("Clipboard image write unavailable in this browser.");
      }
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config, scrubMs, timeline.totalDurationMs]);

  const handleRecordStoryVideo = useCallback(async () => {
    if (isRecording) return;
    setIsRecording(true);
    setIsPlaying(false);
    setStatusMessage(
      `Recording ${(timeline.totalDurationMs / 1000).toFixed(1)}s animated chat story (WebM)...`
    );
    const recCanvas = document.createElement("canvas");
    try {
      const { blob } = await recordAnimatedCanvasVideo({
        canvas: recCanvas,
        durationMs: timeline.totalDurationMs,
        fps: 30,
        renderFrame: (_progress01, elapsedMs) => {
          renderChatStoryToCanvas(recCanvas, config, { elapsedMs });
        },
      });
      const outName = `dittoh-chat-story-${config.platform}.webm`;
      triggerBlobDownload(blob, outName);
      setHandoffFiles([new File([blob], outName, { type: blob.type })]);
      setStatusMessage(
        `Saved animated chat story WebM (${formatBytes(blob.size)}).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record chat WebM."
      );
    } finally {
      recCanvas.width = 0;
      recCanvas.height = 0;
      setIsRecording(false);
    }
  }, [config, isRecording, timeline.totalDurationMs]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || isPlaying) return;
    const targetMs =
      scrubMs === null
        ? timeline.totalDurationMs
        : Math.min(timeline.totalDurationMs, Math.max(0, scrubMs));
    renderChatStoryToCanvas(canvas, config, { elapsedMs: targetMs });
  }, [config, isPlaying, scrubMs, timeline.totalDurationMs]);

  const isCanvasVisible = useInView(previewCanvasRef);

  useEffect(() => {
    if (!isPlaying || !isCanvasVisible) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const total = timeline.totalDurationMs;
    if (prefersReducedMotion()) {
      renderChatStoryToCanvas(canvas, config, { elapsedMs: total });
      return;
    }
    let rafId = 0;
    let lastNow = 0;
    let elapsedMs = 0;
    let lastUiSync = 0;

    const tick = (now: number) => {
      const dtMs = lastNow ? Math.min(now - lastNow, 33.33) : 16.67;
      lastNow = now;
      elapsedMs = (elapsedMs + dtMs) % total;
      renderChatStoryToCanvas(canvas, config, { elapsedMs });
      if (now - lastUiSync >= 66) {
        lastUiSync = now;
        setScrubMs(Math.round(elapsedMs));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, isCanvasVisible, isPlaying, timeline.totalDurationMs]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setIsPlaying((prev) => !prev);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <StudioShell
      toolId="social-chat"
      sectionLabel="Design & Social"
      sectionHref="/tools#design"
      title="Animated Chat Story Studio"
      description="Write multi-turn iMessage, WhatsApp, Instagram DM, Discord, and X conversations with realistic typing dots, reaction tags, and 9:16 video export locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-1.5 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] px-3 py-2.5">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
              Starter Stories
            </span>
            {STARTER_CHAT_SCRIPTS.map((script) => (
              <button
                key={script.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setScrubMs(null);
                  patchConfig({
                    contactName: script.contactName,
                    contactSubtitle: script.contactSubtitle,
                    turns: script.turns.map((t) => ({ ...t })),
                  });
                  setStatusMessage(`Loaded "${script.label}" starter script.`);
                }}
                className="rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
              >
                {script.label}
              </button>
            ))}
          </div>
          <VisualPresetRail
            title="Chat Story Presets"
            presets={railPresets}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
            scrollable
          />
          <Op1EncoderStrip
            heading="Timeline & Bubble Encoders"
            dials={[
              {
                label: "SPEED",
                channel: "orange",
                value: config.pacingPct,
                min: 60,
                max: 180,
                step: 5,
                defaultValue: DEFAULT_CHAT_STORY_CONFIG.pacingPct,
                unit: "%",
                onChange: (next) => patchConfig({ pacingPct: next }),
              },
              {
                label: "TYPING",
                channel: "blue",
                value: config.typingDurationMs,
                min: 250,
                max: 1800,
                step: 50,
                defaultValue: DEFAULT_CHAT_STORY_CONFIG.typingDurationMs,
                unit: "ms",
                onChange: (next) => patchConfig({ typingDurationMs: next }),
              },
              {
                label: "FONT",
                channel: "green",
                value: config.fontScalePct,
                min: 85,
                max: 130,
                step: 2,
                defaultValue: DEFAULT_CHAT_STORY_CONFIG.fontScalePct,
                unit: "%",
                onChange: (next) => patchConfig({ fontScalePct: next }),
              },
              {
                label: "RADIUS",
                channel: "ochre",
                value: config.bubbleRadiusPx,
                min: 10,
                max: 32,
                step: 2,
                defaultValue: DEFAULT_CHAT_STORY_CONFIG.bubbleRadiusPx,
                unit: "px",
                onChange: (next) => patchConfig({ bubbleRadiusPx: next }),
              },
            ]}
          />
          <ChatPlatformControls config={config} onPatch={patchConfig} />
          <ChatScriptEditor
            turns={config.turns}
            onChangeTurns={(turns) => {
              patchConfig({ turns });
              setStatusMessage(`Updated script (${turns.length} turns).`);
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <StudioPlateFrame
            plateCode="CH 04 · PLATE CH"
            title={`Live Chat Stage (${config.aspect})`}
            channel="ochre"
            hint="Scrub timeline or play story · Local WebM recording"
            readout={`${config.platform.toUpperCase()} · ${config.turns.length} TURNS · ${(timeline.totalDurationMs / 1000).toFixed(1)}s`}
            topActions={
              <>
                <button
                  type="button"
                  onClick={() => {
                    setScrubMs(0);
                    setIsPlaying(true);
                  }}
                  className="dittoh-btn rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  Replay 0.0s
                </button>
                <RecipeShareControl
                  studioId="social-chat"
                  label={`${config.platform}-${config.contactName}`}
                  payload={config}
                  onImportPayload={(incoming) => {
                    setConfig(
                      sanitizeChatStoryConfig(incoming, DEFAULT_CHAT_STORY_CONFIG)
                    );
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
                    copyLabel="Copy Frame"
                    copied={copiedPng}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    handoffFiles={handoffFiles}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="social-chat"
                    handoffTargets={handoffTargets}
                  />
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => void handleRecordStoryVideo()}
                    className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--ink)] px-4 py-2 font-mono text-[11px] font-semibold text-[var(--paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {isRecording ? "Recording Story..." : "Export Story WebM"}
                  </button>
                </div>

                <p className="text-center font-mono text-[11px] text-[var(--muted-ink)]">
                  {statusMessage}
                </p>
              </div>
            }
          >
            <div className="relative mx-auto flex max-w-[400px] items-center justify-center overflow-hidden rounded-[4px] border border-[var(--rule-strong)] bg-[var(--subtle)] shadow-[0_12px_32px_rgba(31,26,20,0.14)]">
              <canvas
                ref={previewCanvasRef}
                className="h-auto max-h-[600px] w-full object-contain"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <AnimateReplayPill
                  playing={isPlaying}
                  onToggle={() => setIsPlaying((prev) => !prev)}
                  idleLabel="Play Story"
                  playingLabel="Playing"
                />
              </div>
            </div>

            <div className="mx-auto mt-3 flex max-w-[400px] items-center gap-2.5">
              <span className="font-mono text-[10.5px] font-medium text-[var(--muted-ink)]">
                {((scrubMs ?? timeline.totalDurationMs) / 1000).toFixed(1)}s
              </span>
              <input
                type="range"
                aria-label="Scrub chat timeline"
                min={0}
                max={timeline.totalDurationMs}
                step={50}
                value={Math.min(
                  timeline.totalDurationMs,
                  scrubMs ?? timeline.totalDurationMs
                )}
                onChange={(e) => {
                  setIsPlaying(false);
                  setScrubMs(Number(e.target.value));
                }}
                className="w-full accent-[var(--highlight)]"
              />
              <span className="font-mono text-[10.5px] font-medium text-[var(--quiet-ink)]">
                {(timeline.totalDurationMs / 1000).toFixed(1)}s
              </span>
            </div>
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
