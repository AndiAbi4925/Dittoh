import { FfmpegWorkerClient } from "@/lib/video/ffmpeg-client";
import {
  mixDownToMono,
  resampleMonoPcm,
  type WhisperChunk,
  type WhisperModelId,
} from "@/lib/video/whisper-cues";

export interface WhisperProgressUpdate {
  stage: "extracting" | "loading" | "transcribing";
  progress: number | null;
  file?: string;
  message: string;
}

export interface WhisperTranscriptionResult {
  text: string;
  chunks: WhisperChunk[];
  durationSec: number;
}

const WHISPER_SAMPLE_RATE = 16000;

/**
 * Extracts 16 kHz mono Float32Array PCM audio from a local video or audio file.
 * Uses native Web Audio first (fast, <0.5s), then automatically falls back to
 * local FFmpeg.wasm if the browser cannot decode the container/audio codec.
 */
export async function extract16kMonoAudioFromVideo(
  file: File,
  options: {
    signal?: AbortSignal;
    onProgress?: (update: WhisperProgressUpdate) => void;
    ffmpegClient?: FfmpegWorkerClient;
  } = {}
): Promise<{ samples: Float32Array; durationSec: number }> {
  const { signal, onProgress } = options;

  if (signal?.aborted) {
    throw new Error("Transcription cancelled.");
  }

  onProgress?.({
    stage: "extracting",
    progress: 10,
    message: "Extracting audio track locally...",
  });

  const arrayBuffer = await file.arrayBuffer();
  if (signal?.aborted) {
    throw new Error("Transcription cancelled.");
  }

  // Fast path: Browser Web Audio decode
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const channels: Float32Array[] = [];
        for (let c = 0; c < decoded.numberOfChannels; c++) {
          channels.push(decoded.getChannelData(c));
        }
        const mono = mixDownToMono(channels);
        const resampled = resampleMonoPcm(
          mono,
          decoded.sampleRate,
          WHISPER_SAMPLE_RATE
        );
        return {
          samples: resampled,
          durationSec: decoded.duration || resampled.length / WHISPER_SAMPLE_RATE,
        };
      } finally {
        await ctx.close();
      }
    }
  } catch {
    // Fall through to FFmpeg.wasm decode fallback for containers WebAudio cannot decode.
  }

  if (signal?.aborted) {
    throw new Error("Transcription cancelled.");
  }

  onProgress?.({
    stage: "extracting",
    progress: 35,
    message: "Decoding video audio track with local FFmpeg.wasm...",
  });

  const ownClient = !options.ffmpegClient;
  const client = options.ffmpegClient ?? new FfmpegWorkerClient();
  const inName = "whisper_src_input";
  const outName = "whisper_16k_mono.f32";

  try {
    await client.load(signal);
    await client.writeFile(inName, new Uint8Array(arrayBuffer), signal);
    const exitCode = await client.exec(
      [
        "-i",
        inName,
        "-vn",
        "-ac",
        "1",
        "-ar",
        String(WHISPER_SAMPLE_RATE),
        "-f",
        "f32le",
        outName,
      ],
      120_000,
      signal
    );

    if (exitCode !== 0) {
      throw new Error("Could not extract an audio track from this video.");
    }

    const pcmBytes = await client.readFile(outName, signal);
    const aligned = new Uint8Array(pcmBytes.byteLength - (pcmBytes.byteLength % 4));
    aligned.set(pcmBytes.subarray(0, aligned.byteLength));
    const samples = new Float32Array(aligned.buffer);
    return {
      samples,
      durationSec: samples.length / WHISPER_SAMPLE_RATE,
    };
  } finally {
    await client.deleteFile(inName).catch(() => {});
    await client.deleteFile(outName).catch(() => {});
    if (ownClient) {
      client.terminate();
    }
  }
}

export class WhisperWorkerClient {
  private worker: Worker | null = null;
  private reqCounter = 0;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker("/wasm/whisper/worker.js", { type: "module" });
    }
    return this.worker;
  }

  async transcribePcm(
    samples: Float32Array,
    options: {
      modelId?: WhisperModelId;
      language?: string;
      durationSec?: number;
      signal?: AbortSignal;
      onProgress?: (update: WhisperProgressUpdate) => void;
    } = {}
  ): Promise<WhisperTranscriptionResult> {
    const {
      modelId = "onnx-community/whisper-tiny",
      language = "auto",
      durationSec = samples.length / WHISPER_SAMPLE_RATE,
      signal,
      onProgress,
    } = options;

    if (signal?.aborted) {
      throw new Error("Transcription cancelled.");
    }

    const worker = this.ensureWorker();
    const id = ++this.reqCounter;

    // Copy so the caller's Float32Array stays untouched if transferred
    const transferableSamples = new Float32Array(samples);

    return new Promise<WhisperTranscriptionResult>((resolve, reject) => {
      const cleanup = () => {
        worker.removeEventListener("message", onMessage);
        worker.removeEventListener("error", onError);
        signal?.removeEventListener("abort", onAbort);
      };

      const onAbort = () => {
        cleanup();
        this.terminate();
        reject(new Error("Transcription cancelled."));
      };

      const onError = (ev: ErrorEvent) => {
        cleanup();
        this.terminate();
        reject(new Error(ev.message || "Local Whisper worker error."));
      };

      const onMessage = (event: MessageEvent) => {
        const msg = event.data as {
          type?: string;
          id?: number;
          stage?: "loading" | "transcribing";
          file?: string;
          progress?: number | null;
          text?: string;
          chunks?: WhisperChunk[];
          error?: string;
        };

        if (!msg || msg.id !== id) return;

        if (msg.type === "progress") {
          if (msg.stage === "loading") {
            const pct = typeof msg.progress === "number" ? msg.progress : null;
            onProgress?.({
              stage: "loading",
              progress: pct,
              file: msg.file,
              message:
                pct !== null && pct > 0 && pct < 100
                  ? `Loading local Whisper AI model (${pct}% - cached offline after first run)...`
                  : "Initializing local Whisper AI model...",
            });
          } else if (msg.stage === "transcribing") {
            onProgress?.({
              stage: "transcribing",
              progress: 100,
              message: "Transcribing speech locally in your browser...",
            });
          }
          return;
        }

        if (msg.type === "result") {
          cleanup();
          resolve({
            text: msg.text ?? "",
            chunks: Array.isArray(msg.chunks) ? msg.chunks : [],
            durationSec,
          });
          return;
        }

        if (msg.type === "error") {
          cleanup();
          reject(new Error(msg.error || "Whisper transcription failed."));
        }
      };

      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      signal?.addEventListener("abort", onAbort, { once: true });

      worker.postMessage(
        {
          type: "transcribe",
          id,
          audio: transferableSamples,
          modelId,
          language,
        },
        [transferableSamples.buffer]
      );
    });
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
