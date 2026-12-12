"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import { copyTextToClipboard } from "@/lib/media/canvas-export";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";
import {
  CAPTION_VISUAL_PRESETS,
  getCaptionVisualPresetById,
  toCaptionVisualRailItems,
} from "@/lib/video/caption-visual-presets";
import { FfmpegWorkerClient } from "@/lib/video/ffmpeg-client";
import { buildCaptionBurnMuxArgs } from "@/lib/video/ffmpeg-studio-recipes";
import {
  buildAutoTimedCuesFromScript,
  detectSpeechSegmentsFromPcm,
  drawCaptionOverlayOnCanvas,
  exportCuesAsAss,
  exportCuesAsPlainText,
  exportCuesAsSrt,
  exportCuesAsVtt,
  findActiveCue,
  parseSubtitlesText,
  type CaptionCue,
  type CaptionPosition,
  type CaptionStyleConfig,
  type CaptionStylePreset,
} from "@/lib/video/subtitle-engine";
import {
  WhisperWorkerClient,
  extract16kMonoAudioFromVideo,
} from "@/lib/video/whisper-client";
import {
  WHISPER_LANGUAGE_OPTIONS,
  convertWhisperChunksToCues,
  type WhisperModelId,
} from "@/lib/video/whisper-cues";

const STYLE_PRESETS: Array<{ id: CaptionStylePreset; label: string }> = [
  { id: "kinetic-pop", label: "Kinetic Pop" },
  { id: "minimal-swiss", label: "Minimal Swiss" },
  { id: "bold-outline", label: "Bold Outline" },
  { id: "mono-terminal", label: "Mono Terminal" },
  { id: "broadcast-bar", label: "Broadcast Bar" },
];

export function VideoCaptionsStudio() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ffmpegRef = useRef<FfmpegWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const whisperRef = useRef<WhisperWorkerClient | null>(null);
  const transcribeAbortRef = useRef<AbortController | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(0);
  const [videoDims, setVideoDims] = useState<{ w: number; h: number }>({
    w: 1280,
    h: 720,
  });
  const [currentTime, setCurrentTime] = useState(0);

  const [autoTranscribeOnUpload, setAutoTranscribeOnUpload] = useState(true);
  const [language, setLanguage] = useState<string>("auto");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeProgress, setTranscribeProgress] = useState<number | null>(
    null
  );
  const [transcribeStage, setTranscribeStage] = useState<string | null>(null);

  const [scriptDraft, setScriptDraft] = useState("");
  const [wordsPerCue, setWordsPerCue] = useState(5);
  const [cues, setCues] = useState<CaptionCue[]>([
    {
      id: "starter-1",
      startSec: 0,
      endSec: 2.5,
      text: "Upload any video to auto-generate captions.",
    },
    {
      id: "starter-2",
      startSec: 2.5,
      endSec: 5.5,
      text: "Powered by local Whisper AI in your browser.",
    },
  ]);

  const [style, setStyle] = useState<CaptionStyleConfig>({
    preset: "kinetic-pop",
    position: "bottom",
    fontSizeScale: 1,
    accentHex: "#d71921",
    uppercase: false,
  });
  const [burnFps, setBurnFps] = useState<15 | 24>(15);

  const [isWorking, setIsWorking] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputFile, setOutputFile] = useState<File | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedVisualId, setSelectedVisualId] = useState<string>(
    CAPTION_VISUAL_PRESETS[0]!.id
  );
  const [copiedSrt, setCopiedSrt] = useState(false);

  const captionRailItems = useMemo(() => toCaptionVisualRailItems(), []);

  const applyVisualCaptionPreset = (id: string) => {
    const found = getCaptionVisualPresetById(id);
    if (!found) return;
    setSelectedVisualId(found.id);
    setStyle({ ...found.style });
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      void video.play();
    } else {
      video.pause();
    }
  };

  const handleCopySrt = async () => {
    if (cues.length === 0) return;
    const ok = await copyTextToClipboard(exportCuesAsSrt(cues));
    if (ok) {
      setCopiedSrt(true);
      window.setTimeout(() => setCopiedSrt(false), 1600);
    }
  };

  // Revoke object URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Terminate background workers only on component unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      transcribeAbortRef.current?.abort();
      ffmpegRef.current?.terminate();
      whisperRef.current?.terminate();
    };
  }, []);

  const runWhisperTranscription = async (
    targetFile: File,
    opts: { lang?: string; maxWords?: number } = {}
  ) => {
    transcribeAbortRef.current?.abort();
    const controller = new AbortController();
    transcribeAbortRef.current = controller;

    const chosenLang = opts.lang ?? language;
    const chosenWords = opts.maxWords ?? wordsPerCue;
    const modelId: WhisperModelId =
      chosenLang === "english"
        ? "onnx-community/whisper-tiny.en"
        : "onnx-community/whisper-tiny";

    setIsTranscribing(true);
    setTranscribeProgress(8);
    setTranscribeStage("Extracting audio track locally...");
    setError(null);
    setStatusText("Auto-generating captions locally with Whisper AI...");

    const startedAt = performance.now();

    try {
      const ffmpegClient = ffmpegRef.current ?? new FfmpegWorkerClient();
      ffmpegRef.current = ffmpegClient;

      const { samples, durationSec: audioDur } =
        await extract16kMonoAudioFromVideo(targetFile, {
          signal: controller.signal,
          ffmpegClient,
          onProgress: (upd) => {
            setTranscribeStage(upd.message);
            if (upd.progress !== null) setTranscribeProgress(upd.progress);
          },
        });

      if (audioDur > 0 && durationSec === 0) {
        setDurationSec(audioDur);
      }

      if (samples.length < 1600) {
        setStatusText(
          "Video audio track is silent or too short. Paste a script or add cues manually."
        );
        return;
      }

      const client = whisperRef.current ?? new WhisperWorkerClient();
      whisperRef.current = client;

      const result = await client.transcribePcm(samples, {
        modelId,
        language: chosenLang,
        durationSec: audioDur,
        signal: controller.signal,
        onProgress: (upd) => {
          setTranscribeStage(upd.message);
          if (upd.progress !== null) setTranscribeProgress(upd.progress);
        },
      });

      const generated = convertWhisperChunksToCues(result.chunks, {
        wordsPerCue: chosenWords,
        totalDurationSec: audioDur,
        fallbackText: result.text,
      });

      const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);

      if (generated.length === 0) {
        setStatusText(
          "No speech detected in this clip. Paste a script or add caption cues manually."
        );
        return;
      }

      setCues(generated);
      if (result.text.trim()) {
        setScriptDraft(result.text.trim());
      }
      setStatusText(
        `Auto-generated ${generated.length} synced captions from speech in ${elapsedSec}s.`
      );
    } catch (err) {
      if (controller.signal.aborted) {
        setStatusText("Auto-transcription cancelled.");
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Local Whisper transcription failed. Check your connection for first-time model download or paste a script below."
      );
    } finally {
      if (transcribeAbortRef.current === controller) {
        transcribeAbortRef.current = null;
        setIsTranscribing(false);
        setTranscribeProgress(null);
        setTranscribeStage(null);
      }
    }
  };

  const loadVideo = (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setError(null);
    setOutputFile(null);
    setStatusText(null);
    setVideoFile(first);
    setVideoUrl(URL.createObjectURL(first));

    if (autoTranscribeOnUpload) {
      void runWhisperTranscription(first);
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("video-captions");
      if (active && staged.length > 0) {
        loadVideo(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw live caption preview overlay whenever playback time, cues, or style updates
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const w = Math.max(320, videoDims.w);
    const h = Math.max(180, videoDims.h);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const active = findActiveCue(cues, currentTime);
    drawCaptionOverlayOnCanvas(ctx, w, h, active, currentTime, style);
  }, [cues, currentTime, style, videoDims]);

  const handleImportSubtitles = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseSubtitlesText(text);
    if (parsed.length === 0) {
      setError("No valid SRT or VTT subtitle cues found in that file.");
      return;
    }
    setError(null);
    setCues(parsed);
    setStatusText(`Imported ${parsed.length} caption cues from ${file.name}.`);
  };

  const handleAutoTimeScript = () => {
    if (!scriptDraft.trim()) {
      setError("Paste a transcript or script first to auto-time captions.");
      return;
    }
    const targetDur = durationSec > 0 ? durationSec : 12;
    const generated = buildAutoTimedCuesFromScript(scriptDraft, targetDur, {
      wordsPerCue,
    });
    setError(null);
    setCues(generated);
    setStatusText(
      `Generated ${generated.length} timed captions across ${targetDur.toFixed(1)}s.`
    );
  };

  const handleDetectSpeechSlots = async () => {
    if (!videoFile) return;
    setIsWorking(true);
    setError(null);
    setStatusText("Analyzing local audio track for spoken intervals...");
    try {
      const arrayBuf = await videoFile.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        const pcm = decoded.getChannelData(0);
        const segments = detectSpeechSegmentsFromPcm(pcm, decoded.sampleRate);
        if (segments.length === 0) {
          setStatusText(
            "No distinct speech pauses found. Paste a script or add cues manually."
          );
          return;
        }
        if (scriptDraft.trim()) {
          const words = scriptDraft.trim().split(/\s+/).filter(Boolean);
          const perSeg = Math.max(1, Math.ceil(words.length / segments.length));
          const mapped: CaptionCue[] = segments.map((seg, idx) => ({
            id: `vad-${idx + 1}`,
            startSec: seg.startSec,
            endSec: seg.endSec,
            text:
              words.slice(idx * perSeg, (idx + 1) * perSeg).join(" ") ||
              `[Phrase ${idx + 1}]`,
          }));
          setCues(mapped);
          setStatusText(
            `Mapped script onto ${mapped.length} detected speech intervals.`
          );
        } else {
          setCues(
            segments.map((seg, idx) => ({
              id: `vad-${idx + 1}`,
              startSec: seg.startSec,
              endSec: seg.endSec,
              text: `Caption phrase ${idx + 1}`,
            }))
          );
          setStatusText(
            `Detected ${segments.length} speech windows locally. Edit text below.`
          );
        }
      } finally {
        await ctx.close();
      }
    } catch {
      setError(
        "Could not decode audio track for speech detection. Try pasting a script or importing SRT/VTT."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const updateCue = (id: string, patch: Partial<CaptionCue>) => {
    setCues((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const addCue = () => {
    const last = cues[cues.length - 1];
    const startSec = last ? Number(last.endSec.toFixed(2)) : 0;
    const endSec = Number(
      Math.min(Math.max(durationSec || startSec + 3, startSec + 1), startSec + 2.5).toFixed(2)
    );
    setCues((prev) => [
      ...prev,
      {
        id: `cue-${Date.now()}`,
        startSec,
        endSec: Math.max(startSec + 0.5, endSec),
        text: "New caption line",
      },
    ]);
  };

  const removeCue = (id: string) => {
    setCues((prev) => prev.filter((c) => c.id !== id));
  };

  const exportTextSubtitles = (kind: "srt" | "vtt" | "ass" | "txt") => {
    const stem = sanitizePdfStem(videoFile?.name ?? "dittoh-captions");
    const content =
      kind === "srt"
        ? exportCuesAsSrt(cues)
        : kind === "vtt"
          ? exportCuesAsVtt(cues)
          : kind === "ass"
            ? exportCuesAsAss(cues)
            : exportCuesAsPlainText(cues);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    triggerBlobDownload(blob, `${stem}.${kind}`);
  };

  const handleBurnMp4 = async () => {
    const videoEl = videoRef.current;
    if (!videoFile || !videoEl || durationSec <= 0) return;

    const maxClipSec = Math.min(durationSec, 30);
    const totalFrames = Math.max(1, Math.round(maxClipSec * burnFps));
    const maxEdge = 960;
    const scale = Math.min(
      1,
      maxEdge / Math.max(videoDims.w, videoDims.h, 1)
    );
    const outW = Math.max(2, Math.round((videoDims.w * scale) / 2) * 2);
    const outH = Math.max(2, Math.round((videoDims.h * scale) / 2) * 2);

    const controller = new AbortController();
    abortRef.current = controller;
    setIsWorking(true);
    setError(null);
    setOutputFile(null);

    try {
      const client = ffmpegRef.current ?? new FfmpegWorkerClient();
      ffmpegRef.current = client;
      setStatusText("Loading local FFmpeg.wasm engine...");
      await client.load(controller.signal);

      const srcName = "source_audio_input.mp4";
      await client.writeFile(
        srcName,
        new Uint8Array(await videoFile.arrayBuffer()),
        controller.signal
      );

      const renderCanvas = document.createElement("canvas");
      renderCanvas.width = outW;
      renderCanvas.height = outH;
      const ctx = renderCanvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas unavailable.");

      videoEl.pause();
      const frameNames: string[] = [];

      for (let f = 0; f < totalFrames; f++) {
        if (controller.signal.aborted) throw new Error("Burn cancelled.");
        const t = Math.min(maxClipSec - 0.01, f / burnFps);

        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            videoEl.removeEventListener("seeked", onSeeked);
            resolve();
          };
          videoEl.addEventListener("seeked", onSeeked, { once: true });
          videoEl.currentTime = t;
        });

        ctx.drawImage(videoEl, 0, 0, outW, outH);
        const activeCue = findActiveCue(cues, t);
        drawCaptionOverlayOnCanvas(ctx, outW, outH, activeCue, t, style);

        const jpgBlob = await new Promise<Blob>((resolve, reject) => {
          renderCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Frame encode failed."))),
            "image/jpeg",
            0.86
          );
        });
        const frameName = `cap_${String(f + 1).padStart(5, "0")}.jpg`;
        frameNames.push(frameName);
        await client.writeFile(
          frameName,
          new Uint8Array(await jpgBlob.arrayBuffer()),
          controller.signal
        );

        if (f % 5 === 0 || f === totalFrames - 1) {
          setStatusText(
            `Compositing captions onto frames (${f + 1}/${totalFrames})...`
          );
        }
      }

      renderCanvas.width = 0;
      renderCanvas.height = 0;

      setStatusText("Muxing H.264 MP4 with original audio locally...");
      const outName = "captioned.mp4";
      const args = buildCaptionBurnMuxArgs({
        framePattern: "cap_%05d.jpg",
        audioSourceFile: srcName,
        fps: burnFps,
        outputFile: outName,
      });

      const exitCode = await client.exec(args, 180_000, controller.signal);
      if (exitCode !== 0) {
        throw new Error(`FFmpeg exited with code ${exitCode}.`);
      }

      const outBytes = await client.readFile(outName, controller.signal);
      const safeOut = new Uint8Array(outBytes);
      const blob = new Blob([safeOut], { type: "video/mp4" });
      const dlName = `${sanitizePdfStem(videoFile.name, "dittoh")}-captioned.mp4`;
      triggerBlobDownload(blob, dlName);
      setOutputFile(new File([blob], dlName, { type: "video/mp4" }));
      setStatusText(
        `Burned captions and exported ${dlName} (${formatBytes(blob.size)}).${durationSec > 30 ? " (Capped at first 30s for browser RAM safety.)" : ""}`
      );

      // Clean scratch files
      await client.deleteFile(srcName);
      await client.deleteFile(outName);
      for (const fn of frameNames) {
        await client.deleteFile(fn);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to burn video captions."
      );
    } finally {
      setIsWorking(false);
      abortRef.current = null;
    }
  };

  const handoffTargets = ["video-compress", "video-trim", "ascii-video"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="video-captions"
      sectionLabel="Video Studio"
      sectionHref="/tools"
      title="Video Captions & Kinetic Burn-In Studio"
      description="Upload a video to auto-transcribe speech locally with Whisper AI, style kinetic captions, and burn into MP4 or export SRT, VTT, and ASS."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Video Preview + Live Kinetic Caption Canvas + Export */}
        <div className="space-y-5 lg:col-span-7">
          <PdfDropzone
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
            label={
              videoFile
                ? `Loaded: ${videoFile.name} (${durationSec.toFixed(1)}s · ${videoDims.w}x${videoDims.h})`
                : "Drop an MP4, MOV, or WebM video to auto-generate captions"
            }
            hint="Captions auto-generate locally with Whisper AI as soon as you drop a video"
            buttonLabel={videoFile ? "Replace Video" : "Choose Video"}
            onFiles={loadVideo}
          />

          {/* Automatic Local Whisper AI Transcription Bar */}
          <div className="space-y-3 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 ${
                    isTranscribing ? "bg-[#d71921]" : "bg-[#000000]"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#000000]">
                  Auto Speech-to-Text (Local Whisper AI)
                </span>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-[#000000]">
                <input
                  type="checkbox"
                  checked={autoTranscribeOnUpload}
                  onChange={(e) => setAutoTranscribeOnUpload(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#000000]"
                />
                <span>Auto-generate on upload</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Speech transcription language"
                value={language}
                disabled={isTranscribing}
                onChange={(e) => setLanguage(e.target.value)}
                className="flex-1 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-2 font-mono text-xs text-[#000000] focus:border-[#000000] focus:outline-none disabled:opacity-50"
              >
                {WHISPER_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {isTranscribing ? (
                <button
                  type="button"
                  onClick={() => transcribeAbortRef.current?.abort()}
                  className="dittoh-btn border border-[#d71921] bg-[#d71921] px-3.5 py-2 font-mono text-xs text-[#ffffff]"
                >
                  Cancel AI
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!videoFile || isWorking}
                  onClick={() => {
                    if (videoFile) void runWhisperTranscription(videoFile);
                  }}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-3.5 py-2 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
                >
                  {videoFile ? "Re-Transcribe Speech" : "Auto-Transcribe"}
                </button>
              )}
            </div>

            {isTranscribing && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#000000]">
                  <span className="truncate">
                    {transcribeStage ?? "Transcribing speech locally..."}
                  </span>
                  {transcribeProgress !== null && (
                    <span className="shrink-0">{transcribeProgress}%</span>
                  )}
                </div>
                <div className="h-1.5 w-full bg-[#d4d4d4]">
                  <div
                    className="h-full bg-[#d71921] transition-[width] duration-200"
                    style={{
                      width: `${Math.max(8, Math.min(100, transcribeProgress ?? 25))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {videoUrl && (
            <div className="space-y-3 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--panel)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  Live Kinetic Preview · {currentTime.toFixed(1)}s
                </span>
                <AnimateReplayPill
                  playing={isPlaying}
                  onToggle={togglePlayback}
                  idleLabel="Animate · Play"
                  playingLabel="Pause"
                />
              </div>
              <div
                data-theme-preserve="true"
                className="relative overflow-hidden rounded-[8px] bg-[#000000]"
              >
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  playsInline
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setDurationSec(v.duration || 0);
                    setVideoDims({
                      w: v.videoWidth || 1280,
                      h: v.videoHeight || 720,
                    });
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  className="max-h-[420px] w-full object-contain"
                />
                <canvas
                  ref={overlayCanvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* 8 Visual Caption Presets */}
          <VisualPresetRail
            title="Caption Visual Presets"
            presets={captionRailItems}
            selectedId={selectedVisualId}
            onSelect={applyVisualCaptionPreset}
            columns={3}
          />

          {/* Style Controls */}
          <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-5">
            <span className="block font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink)]">
              Caption Tuning &amp; Burn-In Export
            </span>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setStyle((prev) => ({ ...prev, preset: preset.id }))
                  }
                  className={`rounded-[6px] border px-2 py-2 font-mono text-[10px] transition-colors ${
                    style.preset === preset.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  Position
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(["top", "center", "bottom"] as CaptionPosition[]).map(
                    (pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() =>
                          setStyle((prev) => ({ ...prev, position: pos }))
                        }
                        className={`rounded-[6px] border py-1.5 font-mono text-[10px] capitalize ${
                          style.position === pos
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                            : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                        }`}
                      >
                        {pos}
                      </button>
                    )
                  )}
                </div>
              </div>

              <Op1EncoderStrip
                compact
                dials={[
                  {
                    label: "SIZE",
                    value: Math.round(style.fontSizeScale * 100),
                    min: 70,
                    max: 150,
                    step: 5,
                    defaultValue: 100,
                    unit: "%",
                    channel: "orange",
                    onChange: (pct) =>
                      setStyle((prev) => ({
                        ...prev,
                        fontSizeScale: pct / 100,
                      })),
                  },
                  {
                    label: "WORDS",
                    value: wordsPerCue,
                    min: 2,
                    max: 10,
                    step: 1,
                    defaultValue: 5,
                    channel: "blue",
                    onChange: setWordsPerCue,
                  },
                ]}
              />

              <div className="flex items-end justify-between gap-2 font-mono text-[11px]">
                <label className="flex items-center gap-1.5">
                  <span>Accent</span>
                  <input
                    type="color"
                    value={style.accentHex}
                    onChange={(e) =>
                      setStyle((prev) => ({
                        ...prev,
                        accentHex: e.target.value,
                      }))
                    }
                    className="h-7 w-9 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={style.uppercase}
                    onChange={(e) =>
                      setStyle((prev) => ({
                        ...prev,
                        uppercase: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--highlight)]"
                  />
                  <span>CAPS</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 border-t border-[var(--rule)] pt-4">
              {isWorking ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="dittoh-btn rounded-full border border-[var(--highlight)] bg-[var(--highlight)] px-5 py-2.5 font-mono text-xs text-[#fbf8f3]"
                >
                  Cancel MP4 Burn
                </button>
              ) : (
                <BottomExportDock
                  primaryLabel="Burn MP4"
                  onDownload={handleBurnMp4}
                  downloading={isWorking}
                  downloadDisabled={!videoFile || cues.length === 0}
                  onCopy={handleCopySrt}
                  copyLabel="Copy SRT"
                  copied={copiedSrt}
                  showQualitySwitch={false}
                  handoffFiles={outputFile ? [outputFile] : []}
                  sourceToolId="video-captions"
                  handoffTargets={handoffTargets}
                />
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <select
                  aria-label="Burn frame rate"
                  value={burnFps}
                  onChange={(e) =>
                    setBurnFps(Number(e.target.value) === 24 ? 24 : 15)
                  }
                  className="rounded-full border border-[var(--rule)] bg-[var(--card)] px-3 py-1 font-mono text-[11px] text-[var(--ink)]"
                >
                  <option value={15}>15 FPS (Fast)</option>
                  <option value={24}>24 FPS (Smooth)</option>
                </select>
                {(["srt", "vtt", "ass", "txt"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    disabled={cues.length === 0}
                    onClick={() => exportTextSubtitles(fmt)}
                    className="rounded-full border border-[var(--rule)] bg-[var(--card)] px-3 py-1 font-mono text-[10.5px] uppercase text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-40"
                  >
                    .{fmt}
                  </button>
                ))}
              </div>
            </div>

            {statusText && (
              <p className="rounded-[8px] border border-[var(--rule)] bg-[var(--card)] p-2.5 font-mono text-xs text-[var(--ink)]">
                {statusText}
              </p>
            )}
            {error && (
              <p className="rounded-[8px] border border-[var(--highlight)] bg-[var(--card)] p-2.5 font-mono text-xs text-[var(--highlight)]">
                {error}
              </p>
            )}
          </div>
        </div>

        {/* Right: Auto-Timing Script, Speech VAD & Cue Editor */}
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium uppercase text-[#000000]">
                Quick Import / Auto-Time
              </span>
              <label className="cursor-pointer border border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-1 font-mono text-[11px] hover:border-[#000000]">
                <span>Import SRT / VTT</span>
                <input
                  type="file"
                  accept=".srt,.vtt,text/vtt,text/plain"
                  className="sr-only"
                  onChange={(e) => {
                    void handleImportSubtitles(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <textarea
              rows={3}
              value={scriptDraft}
              onChange={(e) => setScriptDraft(e.target.value)}
              placeholder="Paste your voiceover script here to auto-split into synced captions..."
              className="w-full border border-[#d4d4d4] p-2.5 font-mono text-xs focus:border-[#000000] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-mono text-[11px]">
                <span>Words/cue:</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={wordsPerCue}
                  onChange={(e) =>
                    setWordsPerCue(
                      Math.max(2, Math.min(10, Number(e.target.value) || 5))
                    )
                  }
                  className="w-14 border border-[#d4d4d4] px-1.5 py-1 text-center font-mono text-xs"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleAutoTimeScript}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-3 py-1.5 font-mono text-[11px] text-[#ffffff]"
                >
                  Auto-Time Script
                </button>
                <button
                  type="button"
                  disabled={!videoFile || isWorking}
                  onClick={() => void handleDetectSpeechSlots()}
                  className="dittoh-btn border border-[#d4d4d4] bg-[#f4f4f4] px-3 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#000000] disabled:opacity-45"
                >
                  Detect Speech
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4">
            <div className="flex items-center justify-between border-b border-[#e5e5e5] pb-2">
              <span className="font-mono text-xs font-medium uppercase text-[#000000]">
                Caption Cues ({cues.length})
              </span>
              <button
                type="button"
                onClick={addCue}
                className="border border-[#000000] bg-[#000000] px-2.5 py-1 font-mono text-[11px] text-[#ffffff]"
              >
                + Add Cue
              </button>
            </div>

            <div className="max-h-[440px] space-y-2.5 overflow-y-auto pr-1">
              {cues.map((cue, index) => (
                <div
                  key={cue.id}
                  className="space-y-2 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#525252]">#{index + 1}</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={cue.startSec}
                        aria-label={`Cue ${index + 1} start seconds`}
                        onChange={(e) =>
                          updateCue(cue.id, {
                            startSec: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-16 border border-[#d4d4d4] bg-[#ffffff] px-1.5 py-0.5 text-center"
                      />
                      <span>-&gt;</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        value={cue.endSec}
                        aria-label={`Cue ${index + 1} end seconds`}
                        onChange={(e) =>
                          updateCue(cue.id, {
                            endSec: Math.max(
                              cue.startSec + 0.1,
                              Number(e.target.value) || cue.startSec + 1
                            ),
                          })
                        }
                        className="w-16 border border-[#d4d4d4] bg-[#ffffff] px-1.5 py-0.5 text-center"
                      />
                      <span>s</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCue(cue.id)}
                      className="text-[#d71921] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    value={cue.text}
                    onChange={(e) => updateCue(cue.id, { text: e.target.value })}
                    className="w-full border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 font-sans text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
