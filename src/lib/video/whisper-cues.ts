import type { CaptionCue } from "@/lib/video/subtitle-engine";

export interface WhisperChunk {
  text: string;
  timestamp: [number | null, number | null];
}

export type WhisperModelId =
  | "onnx-community/whisper-tiny"
  | "onnx-community/whisper-tiny.en";

export interface WhisperLanguageOption {
  code: string;
  label: string;
}

export const WHISPER_LANGUAGE_OPTIONS: readonly WhisperLanguageOption[] = [
  { code: "auto", label: "Auto-Detect (99+ Languages)" },
  { code: "english", label: "English" },
  { code: "indonesian", label: "Indonesian (Bahasa)" },
  { code: "spanish", label: "Spanish" },
  { code: "french", label: "French" },
  { code: "german", label: "German" },
  { code: "japanese", label: "Japanese" },
  { code: "korean", label: "Korean" },
  { code: "chinese", label: "Chinese" },
  { code: "portuguese", label: "Portuguese" },
  { code: "arabic", label: "Arabic" },
  { code: "hindi", label: "Hindi" },
] as const;

const BLANK_MARKER_REGEX = /^\[(?:blank_audio|silence|no\s*speech)\]$/i;

function cleanWhisperText(raw: string): string {
  return raw
    .replace(/\[(?:blank_audio|silence)\]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Converts Whisper segment chunks (with [startSec, endSec] timestamps) into
 * crisp kinetic subtitle cues split cleanly to `wordsPerCue` words per cue.
 */
export function convertWhisperChunksToCues(
  chunks: readonly WhisperChunk[],
  options: {
    wordsPerCue?: number;
    totalDurationSec?: number;
    fallbackText?: string;
  } = {}
): CaptionCue[] {
  const wordsPerCue = Math.max(2, Math.min(10, Math.round(options.wordsPerCue ?? 5)));
  const maxDur = Math.max(0.5, options.totalDurationSec ?? 0);
  const cues: CaptionCue[] = [];

  const validChunks = chunks
    .map((chunk) => ({
      text: cleanWhisperText(chunk.text ?? ""),
      start: chunk.timestamp?.[0] ?? null,
      end: chunk.timestamp?.[1] ?? null,
    }))
    .filter((chunk) => chunk.text.length > 0 && !BLANK_MARKER_REGEX.test(chunk.text));

  if (validChunks.length === 0) {
    const fallback = cleanWhisperText(options.fallbackText ?? "");
    if (!fallback) return [];
    validChunks.push({
      text: fallback,
      start: 0,
      end: maxDur > 0.5 ? maxDur : 4,
    });
  }

  let prevEnd = 0;

  for (let idx = 0; idx < validChunks.length; idx++) {
    const chunk = validChunks[idx];
    if (!chunk) continue;

    const nextChunk = validChunks[idx + 1];
    const rawStart = chunk.start !== null && Number.isFinite(chunk.start)
      ? Math.max(0, chunk.start)
      : prevEnd;
    const startSec = Math.max(prevEnd, rawStart);

    let endSec: number;
    if (chunk.end !== null && Number.isFinite(chunk.end) && chunk.end > startSec) {
      endSec = chunk.end;
    } else if (
      nextChunk &&
      nextChunk.start !== null &&
      Number.isFinite(nextChunk.start) &&
      nextChunk.start > startSec
    ) {
      endSec = nextChunk.start;
    } else if (maxDur > startSec + 0.25) {
      endSec = maxDur;
    } else {
      endSec = startSec + Math.max(1.2, chunk.text.split(/\s+/).length * 0.35);
    }

    const words = chunk.text.split(/\s+/).filter(Boolean);
    if (words.length <= wordsPerCue) {
      const safeEnd = Math.max(startSec + 0.25, endSec);
      cues.push({
        id: `ai-${cues.length + 1}`,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(safeEnd.toFixed(2)),
        text: words.join(" "),
      });
      prevEnd = safeEnd;
      continue;
    }

    // Split longer Whisper phrase into snappy wordsPerCue sub-cues weighted by character count
    const phrases: string[] = [];
    for (let w = 0; w < words.length; w += wordsPerCue) {
      phrases.push(words.slice(w, w + wordsPerCue).join(" "));
    }

    const span = Math.max(0.4 * phrases.length, endSec - startSec);
    const totalChars = phrases.reduce((sum, p) => sum + p.length, 0) || 1;
    let cursor = startSec;

    for (let pIdx = 0; pIdx < phrases.length; pIdx++) {
      const phrase = phrases[pIdx] ?? "";
      const isLast = pIdx === phrases.length - 1;
      const share = (phrase.length / totalChars) * span;
      const cueStart = cursor;
      const cueEnd = isLast
        ? Math.max(cueStart + 0.25, startSec + span)
        : Math.max(cueStart + 0.25, cursor + share);
      cues.push({
        id: `ai-${cues.length + 1}`,
        startSec: Number(cueStart.toFixed(2)),
        endSec: Number(cueEnd.toFixed(2)),
        text: phrase,
      });
      cursor = cueEnd;
    }
    prevEnd = cursor;
  }

  return cues;
}

/**
 * Mixes multi-channel audio buffers into a single normalized mono Float32Array.
 */
export function mixDownToMono(channels: readonly Float32Array[]): Float32Array {
  const first = channels[0];
  if (!first) return new Float32Array(0);
  if (channels.length === 1) return first;

  const length = first.length;
  const mono = new Float32Array(length);
  const inv = 1 / channels.length;

  for (let c = 0; c < channels.length; c++) {
    const ch = channels[c];
    if (!ch) continue;
    const n = Math.min(length, ch.length);
    for (let i = 0; i < n; i++) {
      mono[i] = (mono[i] ?? 0) + (ch[i] ?? 0) * inv;
    }
  }

  return mono;
}

/**
 * Fast linear PCM resampler targeting Whisper's required 16,000 Hz mono rate.
 */
export function resampleMonoPcm(
  samples: Float32Array,
  fromSampleRate: number,
  targetSampleRate = 16000
): Float32Array {
  if (samples.length === 0 || fromSampleRate <= 0 || targetSampleRate <= 0) {
    return new Float32Array(0);
  }
  if (fromSampleRate === targetSampleRate) {
    return samples;
  }

  const ratio = fromSampleRate / targetSampleRate;
  const outLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(outLength);

  for (let i = 0; i < outLength; i++) {
    const srcPos = i * ratio;
    const left = Math.floor(srcPos);
    const right = Math.min(samples.length - 1, left + 1);
    const frac = srcPos - left;
    const a = samples[left] ?? 0;
    const b = samples[right] ?? a;
    out[i] = a + (b - a) * frac;
  }

  return out;
}
