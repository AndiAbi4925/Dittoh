import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/security-headers";
import {
  WHISPER_LANGUAGE_OPTIONS,
  convertWhisperChunksToCues,
  mixDownToMono,
  resampleMonoPcm,
} from "@/lib/video/whisper-cues";

describe("Local Whisper AI auto-caption alignment and audio resampling", () => {
  it("splits long Whisper chunks into kinetic cues with clean non-overlapping timestamps", () => {
    const cues = convertWhisperChunksToCues(
      [
        { text: " [BLANK_AUDIO] ", timestamp: [0, 0.5] },
        {
          text: "Welcome to Dittoh creative studio right in your browser today",
          timestamp: [0.5, 4.5],
        },
        {
          text: "No uploads needed.",
          timestamp: [4.6, null],
        },
      ],
      { wordsPerCue: 4, totalDurationSec: 6.2 }
    );

    expect(cues).toHaveLength(4);
    expect(cues[0]?.text).toBe("Welcome to Dittoh creative");
    expect(cues[0]?.startSec).toBe(0.5);
    expect(cues[1]?.text).toBe("studio right in your");
    expect(cues[2]?.text).toBe("browser today");
    expect(cues[3]?.text).toBe("No uploads needed.");
    expect(cues[3]?.startSec).toBeGreaterThanOrEqual(4.6);
    expect(cues[3]?.endSec).toBe(6.2);

    // Ensure monotonic non-overlapping progression
    for (let i = 1; i < cues.length; i++) {
      expect(cues[i]!.startSec).toBeGreaterThanOrEqual(cues[i - 1]!.endSec);
    }
  });

  it("falls back to full text when Whisper returns empty chunks", () => {
    const cues = convertWhisperChunksToCues([], {
      wordsPerCue: 3,
      totalDurationSec: 3,
      fallbackText: "Fast local captions",
    });
    expect(cues).toHaveLength(1);
    expect(cues[0]?.text).toBe("Fast local captions");
    expect(cues[0]?.startSec).toBe(0);
    expect(cues[0]?.endSec).toBe(3);
  });

  it("mixes stereo channels to mono and resamples 48 kHz PCM down to 16 kHz", () => {
    const left = new Float32Array([1, 1, 1, 1, 1, 1]);
    const right = new Float32Array([-1, 0, 1, -1, 0, 1]);
    const mono = mixDownToMono([left, right]);
    expect(mono[0]).toBeCloseTo(0, 5);
    expect(mono[1]).toBeCloseTo(0.5, 5);
    expect(mono[2]).toBeCloseTo(1, 5);

    const tone48k = new Float32Array(4800);
    for (let i = 0; i < tone48k.length; i++) {
      tone48k[i] = Math.sin((2 * Math.PI * 440 * i) / 48000);
    }
    const down16k = resampleMonoPcm(tone48k, 48000, 16000);
    expect(down16k.length).toBe(1600);
    expect(WHISPER_LANGUAGE_OPTIONS.some((o) => o.code === "indonesian")).toBe(true);
    expect(WHISPER_LANGUAGE_OPTIONS.some((o) => o.code === "auto")).toBe(true);
  });

  it("ships self-hosted Whisper Transformers.js runtime files and permits HF CDN in CSP", () => {
    const whisperDir = path.join(process.cwd(), "public/wasm/whisper");
    for (const file of [
      "worker.js",
      "transformers.min.js",
      "ort-wasm-simd-threaded.jsep.mjs",
      "ort-wasm-simd-threaded.jsep.wasm",
    ]) {
      expect(
        fs.existsSync(path.join(whisperDir, file)),
        `Missing public/wasm/whisper/${file}`
      ).toBe(true);
    }

    const csp = buildContentSecurityPolicy({ isProduction: true });
    expect(csp).toContain("https://huggingface.co");
    expect(csp).toContain("https://*.hf.co");
    expect(csp).not.toContain("'unsafe-eval'");
  });
});
