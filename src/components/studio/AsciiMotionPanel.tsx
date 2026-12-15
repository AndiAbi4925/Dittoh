"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconDownloadBox, IconPause, IconPlay } from "@/components/BrandMark";
import {
  type CanvasSourceImage,
  renderAsciiToCanvas,
  sanitizeDownloadFilename,
} from "@/lib/ascii/exporters";
import {
  ASCII_MOTION_STYLES,
  type AsciiMotionStyle,
  buildMotionFrameGrid,
  encodeAsciiMotionLoop,
} from "@/lib/ascii/motion";
import type { AsciiEffectsConfig, AsciiGridResult } from "@/lib/ascii/types";
import type { VideoExportFormat } from "@/lib/video/types";

interface AsciiMotionPanelProps {
  grid: AsciiGridResult | null;
  fileName: string;
  fontSizePx: number;
  characterSpacingPx: number;
  ramp: readonly string[];
  effects?: Partial<AsciiEffectsConfig>;
  sourceImage?: CanvasSourceImage | null;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function triggerDownload(bytes: Uint8Array, mimeType: string, name: string): void {
  const blob = new Blob([Uint8Array.from(bytes)], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function AsciiMotionPanel({
  grid,
  fileName,
  fontSizePx,
  characterSpacingPx,
  ramp,
  effects,
  sourceImage = null,
}: AsciiMotionPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [expanded, setExpanded] = useState(false);
  const [style, setStyle] = useState<AsciiMotionStyle>("wave");
  const [durationSec, setDurationSec] = useState<2 | 3>(2);
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);

  const [encodingFormat, setEncodingFormat] = useState<VideoExportFormat | null>(
    null
  );
  const [progressPct, setProgressPct] = useState(0);
  const [progressMsg, setProgressMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!expanded || !isPlaying || !grid) {
      return;
    }
    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((prev) => (prev + dt / durationSec) % 1);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [durationSec, expanded, grid, isPlaying]);

  const activeFrame = useMemo(() => {
    if (!expanded || !grid) {
      return null;
    }
    return buildMotionFrameGrid(grid, style, phase, ramp);
  }, [expanded, grid, phase, ramp, style]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) {
      return;
    }
    renderAsciiToCanvas(canvas, activeFrame, {
      targetWidthPx: 840,
      fontSizePx,
      characterSpacingPx,
      showCheckerboardOnTransparent: false,
      pixelRatio: 1,
      effects,
      sourceImage,
      forceOpaqueBackgroundHex: "#0a0a0a",
    });
  }, [activeFrame, characterSpacingPx, effects, fontSizePx, sourceImage]);

  const handleEncode = async (format: VideoExportFormat) => {
    if (!grid || encodingFormat) {
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setEncodingFormat(format);
    setProgressPct(4);
    setProgressMsg(`Preparing ${format.toUpperCase()} loop...`);

    try {
      const result = await encodeAsciiMotionLoop({
        baseGrid: grid,
        style,
        format,
        durationSec,
        fps: 12,
        targetWidthPx: 840,
        fontSizePx,
        characterSpacingPx,
        ramp,
        effects,
        sourceImage,
        signal: controller.signal,
        onProgress: (pct, msg) => {
          setProgressPct(pct);
          setProgressMsg(msg);
        },
      });

      const base = sanitizeDownloadFilename(fileName, "dittoh-ascii");
      const outName = `${base}-${style}-loop.${result.format}`;
      triggerDownload(result.bytes, result.mimeType, outName);
      setProgressMsg(
        `Saved ${outName} (${result.width}x${result.height}, ${formatBytes(result.bytes.length)})`
      );
    } catch (err) {
      if (!controller.signal.aborted) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : `Could not export looping ${format.toUpperCase()}.`
        );
      }
    } finally {
      setEncodingFormat(null);
    }
  };

  return (
    <div className="border border-[#d4d4d4] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#d71921] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
              MOTION
            </span>
            <h2 className="font-sans text-lg font-medium text-[#000000]">
              Animate into Looping GIF or MP4
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#525252]">
            Turn this still ASCII artwork into a seamless motion loop encoded locally via FFmpeg WASM.
          </p>
        </div>

        <button
          type="button"
          disabled={!grid}
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="dittoh-btn border border-[#000000] bg-[#ffffff] px-4 py-2 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff] disabled:opacity-40"
        >
          {expanded ? "Hide Motion Studio" : "Open Motion Studio"}
        </button>
      </div>

      {expanded && grid && (
        <div className="mt-5 space-y-5 border-t border-[#e5e5e5] pt-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#000000]">
                  Motion pattern
                </span>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                  {ASCII_MOTION_STYLES.map((item) => {
                    const active = style === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStyle(item.id)}
                        className={`dittoh-btn flex flex-col items-start border px-3 py-2 text-left ${
                          active
                            ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                            : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                        }`}
                      >
                        <span className="font-mono text-[11px] font-medium">
                          {item.label}
                        </span>
                        <span className="mt-0.5 text-[10px] opacity-70">
                          {item.tagline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#e5e5e5] bg-[#f4f4f4] p-3">
                <span className="text-xs text-[#000000]">Loop duration (12 fps)</span>
                <div className="flex items-center gap-1.5">
                  {([2, 3] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={durationSec === sec}
                      onClick={() => setDurationSec(sec)}
                      className={`dittoh-btn border px-3 py-1 font-mono text-[11px] ${
                        durationSec === sec
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                      }`}
                    >
                      {sec}s ({sec * 12}f)
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={encodingFormat !== null}
                  onClick={() => void handleEncode("gif")}
                  className="dittoh-btn min-h-[44px] border border-[#000000] bg-[#000000] px-4 py-2.5 text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-40"
                >
                  <IconDownloadBox className="h-3.5 w-3.5" />
                  <span>
                    {encodingFormat === "gif" ? "Encoding..." : "Export GIF"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={encodingFormat !== null}
                  onClick={() => void handleEncode("mp4")}
                  className="dittoh-btn min-h-[44px] border border-[#d71921] bg-[#d71921] px-4 py-2.5 text-xs text-[#ffffff] hover:border-[#000000] hover:bg-[#000000] disabled:opacity-40"
                >
                  <IconDownloadBox className="h-3.5 w-3.5" />
                  <span>
                    {encodingFormat === "mp4" ? "Encoding..." : "Export MP4"}
                  </span>
                </button>
              </div>

              {encodingFormat !== null && (
                <div className="space-y-2 border border-[#e5e5e5] bg-[#f4f4f4] p-3">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#000000]">{progressMsg}</span>
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="text-[#d71921] underline"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--rule)]">
                    <div
                      className="h-full origin-left bg-[var(--highlight)] transition-transform duration-150"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})`,
                      }}
                    />
                  </div>
                </div>
              )}

              {progressMsg && encodingFormat === null && !errorMsg && (
                <div
                  role="status"
                  className="border border-[#000000] bg-[#f4f4f4] px-3 py-2 font-mono text-xs text-[#000000]"
                >
                  {progressMsg}
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="border border-[#d71921] bg-[#ffffff] px-3 py-2 text-xs text-[#d71921]"
                >
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="border border-[#d4d4d4] bg-[#fafafa] lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#e5e5e5] bg-[#f4f4f4] px-3.5 py-2">
                <span className="font-mono text-[11px] text-[#000000]">
                  Motion Preview ({style.toUpperCase()})
                </span>
                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="dittoh-btn border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1 font-mono text-[11px] text-[#000000] hover:border-[#000000]"
                >
                  {isPlaying ? (
                    <IconPause className="h-3 w-3" />
                  ) : (
                    <IconPlay className="h-3 w-3" />
                  )}
                  <span>{isPlaying ? "Pause" : "Play"}</span>
                </button>
              </div>
              <div className="flex min-h-[240px] items-center justify-center p-4">
                <canvas
                  ref={canvasRef}
                  aria-label={`Animated ASCII loop preview (${style})`}
                  className="block h-auto max-h-[360px] w-auto max-w-full border border-[#e5e5e5]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
