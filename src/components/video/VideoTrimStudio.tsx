"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";
import { FfmpegWorkerClient } from "@/lib/video/ffmpeg-client";
import {
  buildVideoReframeArgs,
  buildVideoToGifArgs,
  buildVideoTrimArgs,
  type VideoAspectPreset,
  type VideoReframeStyle,
} from "@/lib/video/ffmpeg-studio-recipes";

export function VideoTrimStudio() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ffmpegRef = useRef<FfmpegWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [mode, setMode] = useState<"trim" | "reframe" | "gif">("trim");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(10);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);

  const [exactCut, setExactCut] = useState(false);
  const [mute, setMute] = useState(false);
  const [aspect, setAspect] =
    useState<Exclude<VideoAspectPreset, "original">>("9:16");
  const [reframeStyle, setReframeStyle] =
    useState<VideoReframeStyle>("blur-fill");
  const [gifFps, setGifFps] = useState(12);
  const [gifWidth, setGifWidth] = useState(480);

  const [isWorking, setIsWorking] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outputFile, setOutputFile] = useState<File | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      abortRef.current?.abort();
      ffmpegRef.current?.terminate();
    };
  }, [videoUrl]);

  const loadFile = (files: File[]) => {
    const first = files[0];
    if (!first) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setError(null);
    setOutputFile(null);
    setVideoFile(first);
    setVideoUrl(URL.createObjectURL(first));
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("video-trim");
      if (active && staged.length > 0) {
        loadFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRun = async () => {
    if (!videoFile) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsWorking(true);
    setProgressPct(5);
    setError(null);
    setOutputFile(null);

    try {
      const client = ffmpegRef.current ?? new FfmpegWorkerClient();
      ffmpegRef.current = client;
      client.onProgress((ev) => {
        setProgressPct(Math.max(5, Math.min(99, Math.round(ev.progress * 100))));
      });
      await client.load(controller.signal);

      const inName = "trim_input.mp4";
      const isGif = mode === "gif";
      const outName = isGif ? "output.gif" : "output.mp4";
      await client.writeFile(
        inName,
        new Uint8Array(await videoFile.arrayBuffer()),
        controller.signal
      );

      let args: string[];
      if (mode === "trim") {
        args = buildVideoTrimArgs({
          inputFile: inName,
          outputFile: outName,
          startSec,
          endSec,
          exactCut,
          mute,
        });
      } else if (mode === "reframe") {
        args = buildVideoReframeArgs({
          inputFile: inName,
          outputFile: outName,
          aspect,
          style: reframeStyle,
          startSec,
          endSec,
          mute,
        });
      } else {
        args = buildVideoToGifArgs({
          inputFile: inName,
          outputFile: outName,
          startSec,
          endSec,
          fps: gifFps,
          widthPx: gifWidth,
        });
      }

      const code = await client.exec(args, 180_000, controller.signal);
      if (code !== 0) {
        throw new Error(`FFmpeg exited with code ${code}.`);
      }

      const outBytes = await client.readFile(outName, controller.signal);
      const copy = new Uint8Array(outBytes);
      const mime = isGif ? "image/gif" : "video/mp4";
      const suffix =
        mode === "trim"
          ? "trimmed"
          : mode === "reframe"
            ? aspect.replace(":", "x")
            : "loop";
      const ext = isGif ? "gif" : "mp4";
      const dlName = `${sanitizePdfStem(videoFile.name, "dittoh")}-${suffix}.${ext}`;
      const blob = new Blob([copy], { type: mime });
      triggerBlobDownload(blob, dlName);
      setOutputFile(new File([blob], dlName, { type: mime }));
      setProgressPct(100);

      await client.deleteFile(inName);
      await client.deleteFile(outName);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process video clip."
      );
    } finally {
      setIsWorking(false);
      abortRef.current = null;
    }
  };

  const handoffTargets = ["video-captions", "video-compress", "ascii-video"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="video-trim"
      sectionLabel="Video Studio"
      sectionHref="/tools"
      title="Video Trimmer, Reframer & GIF Maker"
      description="Cut clips losslessly, reframe horizontal video into 9:16 Reels or 1:1 Square with blurred fill, or render crisp looping GIFs locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "trim", label: "Trim & Mute" },
                  { id: "reframe", label: "Reframe" },
                  { id: "gif", label: "To GIF" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`dittoh-btn border px-2 py-2 font-mono text-xs ${
                    mode === tab.id
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#e5e5e5] pt-3">
              <div className="flex items-center justify-between font-mono text-xs">
                <span>Trim range</span>
                <span className="text-[#525252]">
                  {startSec.toFixed(1)}s -&gt; {endSec.toFixed(1)}s (
                  {Math.max(0.1, endSec - startSec).toFixed(1)}s)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="space-y-1">
                  <label htmlFor="trim-start">Start (s)</label>
                  <input
                    id="trim-start"
                    type="number"
                    min={0}
                    max={Math.max(0, endSec - 0.2)}
                    step={0.1}
                    value={startSec}
                    onChange={(e) =>
                      setStartSec(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full border border-[#d4d4d4] px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    disabled={!videoUrl}
                    onClick={() => {
                      const t = Number((videoRef.current?.currentTime ?? 0).toFixed(1));
                      setStartSec(Math.min(t, Math.max(0, endSec - 0.2)));
                    }}
                    className="w-full border border-[#d4d4d4] bg-[#f4f4f4] py-1 text-[10px] disabled:opacity-45"
                  >
                    Use current time
                  </button>
                </div>

                <div className="space-y-1">
                  <label htmlFor="trim-end">End (s)</label>
                  <input
                    id="trim-end"
                    type="number"
                    min={startSec + 0.2}
                    max={Math.max(startSec + 0.5, durationSec)}
                    step={0.1}
                    value={endSec}
                    onChange={(e) =>
                      setEndSec(
                        Math.max(startSec + 0.2, Number(e.target.value) || durationSec)
                      )
                    }
                    className="w-full border border-[#d4d4d4] px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    disabled={!videoUrl}
                    onClick={() => {
                      const t = Number((videoRef.current?.currentTime ?? durationSec).toFixed(1));
                      setEndSec(Math.max(startSec + 0.2, t));
                    }}
                    className="w-full border border-[#d4d4d4] bg-[#f4f4f4] py-1 text-[10px] disabled:opacity-45"
                  >
                    Use current time
                  </button>
                </div>
              </div>
            </div>

            {mode === "trim" && (
              <div className="space-y-2 border-t border-[#e5e5e5] pt-3 font-mono text-xs">
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Frame-exact cut (re-encodes)</span>
                  <input
                    type="checkbox"
                    checked={exactCut}
                    onChange={(e) => setExactCut(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Remove audio (mute video)</span>
                  <input
                    type="checkbox"
                    checked={mute}
                    onChange={(e) => setMute(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>
              </div>
            )}

            {mode === "reframe" && (
              <div className="space-y-3 border-t border-[#e5e5e5] pt-3">
                <div className="grid grid-cols-4 gap-1">
                  {(["9:16", "1:1", "4:5", "16:9"] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspect(ratio)}
                      className={`border py-1.5 font-mono text-xs ${
                        aspect === ratio
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: "blur-fill", label: "Blurred Fill" },
                      { id: "crop", label: "Center Crop" },
                      { id: "solid-black", label: "Black Matte" },
                      { id: "solid-white", label: "White Matte" },
                    ] as Array<{ id: VideoReframeStyle; label: string }>
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setReframeStyle(st.id)}
                      className={`border py-1.5 font-mono text-[11px] ${
                        reframeStyle === st.id
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "gif" && (
              <div className="grid grid-cols-2 gap-3 border-t border-[#e5e5e5] pt-3 font-mono text-xs">
                <div className="space-y-1">
                  <label htmlFor="gif-fps">FPS</label>
                  <select
                    id="gif-fps"
                    value={gifFps}
                    onChange={(e) => setGifFps(Number(e.target.value))}
                    className="w-full border border-[#d4d4d4] px-2 py-1.5"
                  >
                    <option value={8}>8 FPS (Tiny)</option>
                    <option value={12}>12 FPS (Balanced)</option>
                    <option value={15}>15 FPS (Crisp)</option>
                    <option value={20}>20 FPS (Smooth)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gif-width">Width (px)</label>
                  <select
                    id="gif-width"
                    value={gifWidth}
                    onChange={(e) => setGifWidth(Number(e.target.value))}
                    className="w-full border border-[#d4d4d4] px-2 py-1.5"
                  >
                    <option value={320}>320 px</option>
                    <option value={480}>480 px</option>
                    <option value={640}>640 px</option>
                  </select>
                </div>
              </div>
            )}

            {isWorking ? (
              <div className="space-y-2">
                <div className="flex justify-between font-mono text-xs">
                  <span>Processing locally...</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 w-full bg-[#e5e5e5]">
                  <div
                    className="h-full bg-[#d71921]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="dittoh-btn w-full border border-[#d71921] bg-[#d71921] py-2 font-mono text-xs text-[#ffffff]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!videoFile}
                onClick={() => void handleRun()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                {mode === "gif"
                  ? "Export Looping GIF"
                  : mode === "reframe"
                    ? `Export ${aspect} MP4`
                    : "Export Trimmed MP4"}
              </button>
            )}

            {error && (
              <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <PdfDropzone
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
            label={
              videoFile
                ? `Loaded: ${videoFile.name} (${formatBytes(videoFile.size)})`
                : "Drop a video to trim, reframe, or convert into a GIF"
            }
            hint="Zero uploads - powered locally by FFmpeg.wasm"
            buttonLabel={videoFile ? "Replace Video" : "Choose Video"}
            onFiles={loadFile}
          />

          {videoUrl && (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onLoadedMetadata={(e) => {
                const dur = Number((e.currentTarget.duration || 10).toFixed(1));
                setDurationSec(dur);
                setStartSec(0);
                setEndSec(dur);
              }}
              className="max-h-[380px] w-full border border-[#000000] bg-[#000000]"
            />
          )}

          {outputFile && (
            <div className="space-y-3">
              <p className="font-mono text-xs text-[#000000]">
                Saved {outputFile.name} ({formatBytes(outputFile.size)})
              </p>
              <HandoffBar
                files={[outputFile]}
                sourceToolId="video-trim"
                targets={handoffTargets}
              />
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
