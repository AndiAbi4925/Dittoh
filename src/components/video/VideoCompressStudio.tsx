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
  buildVideoCompressArgs,
  computeTargetVideoBitrateKbps,
} from "@/lib/video/ffmpeg-studio-recipes";

const TARGET_PRESETS = [
  { label: "Discord (10 MB)", mb: 9.5 },
  { label: "WhatsApp (16 MB)", mb: 15.5 },
  { label: "Email (25 MB)", mb: 24 },
  { label: "Web Light (5 MB)", mb: 5 },
] as const;

export function VideoCompressStudio() {
  const ffmpegRef = useRef<FfmpegWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(0);
  const [targetMb, setTargetMb] = useState(9.5);
  const [maxHeight, setMaxHeight] = useState(720);
  const [audioKbps, setAudioKbps] = useState(96);
  const [mute, setMute] = useState(false);

  const [isWorking, setIsWorking] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    originalBytes: number;
    compressedBytes: number;
    file: File;
  } | null>(null);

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
    setResult(null);
    setVideoFile(first);
    setVideoUrl(URL.createObjectURL(first));
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("video-compress");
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

  const estBitrate = computeTargetVideoBitrateKbps(
    targetMb,
    Math.max(1, durationSec),
    mute ? 0 : audioKbps
  );

  const handleCompress = async () => {
    if (!videoFile) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsWorking(true);
    setProgressPct(5);
    setError(null);
    setResult(null);

    try {
      const client = ffmpegRef.current ?? new FfmpegWorkerClient();
      ffmpegRef.current = client;
      client.onProgress((ev) => {
        const pct = Math.max(5, Math.min(99, Math.round(ev.progress * 100)));
        setProgressPct(pct);
      });
      await client.load(controller.signal);

      const inName = "compress_input.mp4";
      const outName = "compress_output.mp4";
      await client.writeFile(
        inName,
        new Uint8Array(await videoFile.arrayBuffer()),
        controller.signal
      );

      const args = buildVideoCompressArgs({
        inputFile: inName,
        outputFile: outName,
        targetMb,
        durationSec: Math.max(1, durationSec),
        maxHeight,
        audioKbps,
        mute,
      });

      const code = await client.exec(args, 180_000, controller.signal);
      if (code !== 0) {
        throw new Error(`FFmpeg exited with status ${code}.`);
      }

      const outBytes = await client.readFile(outName, controller.signal);
      const copy = new Uint8Array(outBytes);
      const blob = new Blob([copy], { type: "video/mp4" });
      const dlName = `${sanitizePdfStem(videoFile.name, "dittoh")}-${Math.round(targetMb)}mb.mp4`;
      triggerBlobDownload(blob, dlName);

      setResult({
        originalBytes: videoFile.size,
        compressedBytes: blob.size,
        file: new File([blob], dlName, { type: "video/mp4" }),
      });
      setProgressPct(100);

      await client.deleteFile(inName);
      await client.deleteFile(outName);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to compress video."
      );
    } finally {
      setIsWorking(false);
      abortRef.current = null;
    }
  };

  const savedPct = result
    ? Math.round(
        ((result.originalBytes - result.compressedBytes) /
          Math.max(1, result.originalBytes)) *
          100
      )
    : 0;

  const handoffTargets = ["video-captions", "video-trim", "audio-studio"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="video-compress"
      sectionLabel="Video Studio"
      sectionHref="/tools"
      title="Video Compressor (Target File Size)"
      description="Shrink MP4, MOV, or WebM videos locally to fit Discord (10 MB), WhatsApp (16 MB), Email (25 MB), or any custom MB budget."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-2">
              <span className="block font-mono text-xs text-[#000000]">
                Target size preset
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {TARGET_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setTargetMb(p.mb)}
                    className={`dittoh-btn border px-2.5 py-2 font-mono text-[11px] ${
                      Math.abs(targetMb - p.mb) < 0.2
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-xs">
                <label htmlFor="target-mb-input">Custom target (MB)</label>
                <span className="text-[#525252]">~{estBitrate} kbps video</span>
              </div>
              <input
                id="target-mb-input"
                type="number"
                min={1}
                max={200}
                step={0.5}
                value={targetMb}
                onChange={(e) =>
                  setTargetMb(Math.max(1, Number(e.target.value) || 8))
                }
                className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Max resolution
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { val: 0, label: "Orig" },
                  { val: 1080, label: "1080p" },
                  { val: 720, label: "720p" },
                  { val: 480, label: "480p" },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setMaxHeight(opt.val)}
                    className={`border py-1.5 font-mono text-[11px] ${
                      maxHeight === opt.val
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#e5e5e5] pt-3 font-mono text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mute}
                  onChange={(e) => setMute(e.target.checked)}
                  className="h-4 w-4 accent-[#d71921]"
                />
                <span>Mute audio</span>
              </label>
              {!mute && (
                <select
                  aria-label="Audio bitrate"
                  value={audioKbps}
                  onChange={(e) => setAudioKbps(Number(e.target.value))}
                  className="border border-[#d4d4d4] px-2 py-1 font-mono text-xs"
                >
                  <option value={128}>128 kbps audio</option>
                  <option value={96}>96 kbps audio</option>
                  <option value={64}>64 kbps audio</option>
                </select>
              )}
            </div>

            {isWorking ? (
              <div className="space-y-2">
                <div className="flex justify-between font-mono text-xs">
                  <span>Encoding locally...</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 w-full bg-[#e5e5e5]">
                  <div
                    className="h-full bg-[#d71921] transition-[width] duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="dittoh-btn w-full border border-[#d71921] bg-[#d71921] px-4 py-2 font-mono text-xs text-[#ffffff]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!videoFile}
                onClick={() => void handleCompress()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                Compress &amp; Download MP4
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
                ? `Loaded: ${videoFile.name} (${formatBytes(videoFile.size)} · ${durationSec.toFixed(1)}s)`
                : "Drop an MP4, MOV, or WebM video to compress"
            }
            hint="Runs locally with FFmpeg.wasm - files never leave your computer"
            buttonLabel={videoFile ? "Replace Video" : "Choose Video"}
            onFiles={loadFile}
          />

          {videoUrl && (
            <video
              src={videoUrl}
              controls
              playsInline
              onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 1)}
              className="max-h-[340px] w-full border border-[#000000] bg-[#000000]"
            />
          )}

          {result && (
            <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
              <div className="flex items-center justify-between font-mono text-xs">
                <span>
                  {formatBytes(result.originalBytes)} -&gt;{" "}
                  <strong className="text-[#d71921]">
                    {formatBytes(result.compressedBytes)}
                  </strong>
                </span>
                <span className="bg-[#000000] px-2 py-0.5 text-[#ffffff]">
                  {savedPct > 0 ? `-${savedPct}% smaller` : "Done"}
                </span>
              </div>
              <HandoffBar
                files={[result.file]}
                sourceToolId="video-compress"
                targets={handoffTargets}
              />
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
