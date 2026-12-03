"use client";

import { useEffect, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { FfmpegWorkerClient } from "@/lib/video/ffmpeg-client";
import {
  buildAudioProcessArgs,
  resolveAudioMimeType,
  type AudioOutputFormat,
} from "@/lib/video/ffmpeg-studio-recipes";

export function AudioStudio() {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ffmpegRef = useRef<FfmpegWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [durationSec, setDurationSec] = useState(0);

  const [format, setFormat] = useState<AudioOutputFormat>("mp3");
  const [bitrateKbps, setBitrateKbps] = useState(192);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0);
  const [fadeOutSec, setFadeOutSec] = useState(0);
  const [targetLufs, setTargetLufs] = useState<-14 | -16 | -23 | null>(null);
  const [volumePercent, setVolumePercent] = useState(100);

  const [isWorking, setIsWorking] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputInfo, setOutputInfo] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      abortRef.current?.abort();
      ffmpegRef.current?.terminate();
    };
  }, [outputUrl]);

  const loadMedia = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setError(null);
    setOutputInfo(null);
    if (outputUrl) {
      URL.revokeObjectURL(outputUrl);
      setOutputUrl(null);
    }
    setSourceFile(first);
    setPeaks([]);

    try {
      const buf = await first.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(buf.slice(0));
        const dur = Number(decoded.duration.toFixed(1));
        setDurationSec(dur);
        setStartSec(0);
        setEndSec(dur);

        const ch = decoded.getChannelData(0);
        const bars = 120;
        const step = Math.max(1, Math.floor(ch.length / bars));
        const computed: number[] = [];
        for (let i = 0; i < bars; i++) {
          let max = 0;
          const start = i * step;
          const end = Math.min(ch.length, start + step);
          for (let j = start; j < end; j += Math.max(1, Math.floor(step / 64))) {
            const v = Math.abs(ch[j] ?? 0);
            if (v > max) max = v;
          }
          computed.push(max);
        }
        setPeaks(computed);
      } finally {
        await ctx.close();
      }
    } catch {
      // Video container may not decode directly in Web Audio; FFmpeg still extracts cleanly.
      setDurationSec(0);
      setStartSec(0);
      setEndSec(0);
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("audio-studio");
      if (active && staged.length > 0) {
        await loadMedia(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw live waveform with trim window highlight
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || peaks.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(0, 0, w, h);

    const startRatio = durationSec > 0 ? startSec / durationSec : 0;
    const endRatio = durationSec > 0 ? endSec / durationSec : 1;

    const barW = w / peaks.length;
    for (let i = 0; i < peaks.length; i++) {
      const ratio = i / peaks.length;
      const inRange = ratio >= startRatio && ratio <= endRatio;
      const amp = Math.max(0.05, peaks[i] ?? 0.05);
      const barH = Math.round(amp * (h - 20));
      ctx.fillStyle = inRange ? "#000000" : "#d4d4d4";
      ctx.fillRect(
        Math.round(i * barW) + 1,
        Math.round((h - barH) / 2),
        Math.max(2, Math.floor(barW) - 2),
        barH
      );
    }

    // Crimson trim markers
    ctx.fillStyle = "#d71921";
    ctx.fillRect(Math.round(startRatio * w), 0, 2, h);
    ctx.fillRect(Math.max(0, Math.round(endRatio * w) - 2), 0, 2, h);
  }, [peaks, startSec, endSec, durationSec]);

  const handleProcess = async () => {
    if (!sourceFile) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsWorking(true);
    setProgressPct(5);
    setError(null);

    try {
      const client = ffmpegRef.current ?? new FfmpegWorkerClient();
      ffmpegRef.current = client;
      client.onProgress((ev) => {
        setProgressPct(Math.max(5, Math.min(99, Math.round(ev.progress * 100))));
      });
      await client.load(controller.signal);

      const extMatch = sourceFile.name.toLowerCase().match(/\.[a-z0-9]+$/);
      const inName = `audio_in${extMatch ? extMatch[0] : ".mp4"}`;
      const outName = `audio_out.${format}`;

      await client.writeFile(
        inName,
        new Uint8Array(await sourceFile.arrayBuffer()),
        controller.signal
      );

      const args = buildAudioProcessArgs({
        inputFile: inName,
        outputFile: outName,
        format,
        startSec: durationSec > 0 ? startSec : undefined,
        endSec: durationSec > 0 && endSec > startSec ? endSec : undefined,
        fadeInSec,
        fadeOutSec,
        targetLufs,
        volumePercent,
        bitrateKbps,
      });

      const code = await client.exec(args, 180_000, controller.signal);
      if (code !== 0) {
        throw new Error(`FFmpeg audio pipeline exited with code ${code}.`);
      }

      const outBytes = await client.readFile(outName, controller.signal);
      const copy = new Uint8Array(outBytes);
      const mime = resolveAudioMimeType(format);
      const blob = new Blob([copy], { type: mime });
      const dlName = `${sanitizePdfStem(sourceFile.name, "dittoh-audio")}.${format}`;
      triggerBlobDownload(blob, dlName);

      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(blob));
      setOutputInfo(`Exported ${dlName} (${formatBytes(blob.size)})`);
      setProgressPct(100);

      await client.deleteFile(inName);
      await client.deleteFile(outName);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process audio."
      );
    } finally {
      setIsWorking(false);
      abortRef.current = null;
    }
  };

  return (
    <StudioShell
      toolId="audio-studio"
      sectionLabel="Audio Studio"
      sectionHref="/tools"
      title="Audio Extractor, Trimmer & LUFS Normalizer"
      description="Extract audio from videos, convert between MP3, WAV, M4A, OGG, and FLAC, trim with fades, and normalize loudness (-14/-16/-23 LUFS) locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="space-y-1.5">
              <span className="block font-mono text-xs text-[#000000]">
                Output format
              </span>
              <div className="grid grid-cols-5 gap-1">
                {(["mp3", "wav", "m4a", "ogg", "flac"] as AudioOutputFormat[]).map(
                  (fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      className={`border py-2 font-mono text-[11px] uppercase ${
                        format === fmt
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {fmt}
                    </button>
                  )
                )}
              </div>
            </div>

            {format !== "wav" && format !== "flac" && (
              <div className="flex items-center justify-between font-mono text-xs">
                <span>Bitrate</span>
                <div className="flex gap-1">
                  {[128, 192, 320].map((kbps) => (
                    <button
                      key={kbps}
                      type="button"
                      onClick={() => setBitrateKbps(kbps)}
                      className={`border px-2 py-1 text-[11px] ${
                        bitrateKbps === kbps
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {kbps}k
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 border-t border-[#e5e5e5] pt-3">
              <span className="block font-mono text-xs text-[#000000]">
                Loudness normalization (LUFS)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { val: null, label: "Off" },
                    { val: -14, label: "-14 LUFS (Streaming)" },
                    { val: -16, label: "-16 LUFS (Podcast)" },
                    { val: -23, label: "-23 LUFS (Broadcast)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setTargetLufs(opt.val)}
                    className={`border px-2 py-1.5 font-mono text-[10px] ${
                      targetLufs === opt.val
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#e5e5e5] pt-3 font-mono text-xs">
              <div className="space-y-1">
                <label htmlFor="fade-in">Fade in (s)</label>
                <input
                  id="fade-in"
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  value={fadeInSec}
                  onChange={(e) =>
                    setFadeInSec(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full border border-[#d4d4d4] px-2.5 py-1.5"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fade-out">Fade out (s)</label>
                <input
                  id="fade-out"
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  value={fadeOutSec}
                  onChange={(e) =>
                    setFadeOutSec(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full border border-[#d4d4d4] px-2.5 py-1.5"
                />
              </div>
            </div>

            <div className="space-y-1 font-mono text-xs">
              <div className="flex justify-between">
                <label htmlFor="audio-vol">Volume gain</label>
                <span>{volumePercent}%</span>
              </div>
              <input
                id="audio-vol"
                type="range"
                min={25}
                max={200}
                step={5}
                value={volumePercent}
                onChange={(e) => setVolumePercent(Number(e.target.value))}
                className="w-full accent-[#d71921]"
              />
            </div>

            {isWorking ? (
              <div className="space-y-2">
                <div className="flex justify-between font-mono text-xs">
                  <span>Processing audio...</span>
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
                disabled={!sourceFile}
                onClick={() => void handleProcess()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                Export {format.toUpperCase()} Audio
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
            accept="audio/*,video/mp4,video/quicktime,video/webm,.mp3,.wav,.m4a,.flac,.ogg,.mp4,.mov,.webm"
            label={
              sourceFile
                ? `Loaded: ${sourceFile.name} (${formatBytes(sourceFile.size)}${durationSec > 0 ? ` · ${durationSec}s` : ""})`
                : "Drop any audio or video file (MP3, WAV, FLAC, M4A, MP4, MOV)"
            }
            hint="Extracts, trims, normalizes, and converts locally via FFmpeg.wasm"
            buttonLabel={sourceFile ? "Replace Media" : "Choose Audio or Video"}
            onFiles={(files) => void loadMedia(files)}
          />

          {peaks.length > 0 && (
            <div className="space-y-3 rounded-[2px] border border-[#000000] bg-[#ffffff] p-4">
              <div className="flex items-center justify-between font-mono text-xs">
                <span>Waveform &amp; Trim Window</span>
                <span className="text-[#525252]">
                  {startSec.toFixed(1)}s -&gt; {endSec.toFixed(1)}s
                </span>
              </div>
              <canvas
                ref={waveCanvasRef}
                width={720}
                height={128}
                className="h-32 w-full border border-[#d4d4d4]"
              />
              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="space-y-1">
                  <label htmlFor="aud-start">Trim start ({startSec.toFixed(1)}s)</label>
                  <input
                    id="aud-start"
                    type="range"
                    min={0}
                    max={Math.max(0, endSec - 0.5)}
                    step={0.1}
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value))}
                    className="w-full accent-[#d71921]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="aud-end">Trim end ({endSec.toFixed(1)}s)</label>
                  <input
                    id="aud-end"
                    type="range"
                    min={Math.min(durationSec, startSec + 0.5)}
                    max={durationSec}
                    step={0.1}
                    value={endSec}
                    onChange={(e) => setEndSec(Number(e.target.value))}
                    className="w-full accent-[#d71921]"
                  />
                </div>
              </div>
            </div>
          )}

          {outputUrl && (
            <div className="space-y-2 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
              <p className="font-mono text-xs text-[#000000]">{outputInfo}</p>
              <audio src={outputUrl} controls className="w-full" />
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
