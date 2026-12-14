import { describe, expect, it } from "vitest";
import {
  audiogramDimensions,
  extractPeaksFromChannel,
  generateDemoSpeechPeaks,
} from "@/lib/audio/audiogram-engine";
import {
  AUDIOGRAM_PRESETS,
  AUDIOGRAM_THEMES,
  DEFAULT_AUDIOGRAM_CONFIG,
  getAudiogramPresetById,
  resolveInitialAudiogramPreset,
  sanitizeAudiogramConfig,
  toAudiogramVisualRailItems,
} from "@/lib/audio/audiogram-types";

describe("Podcast Audiogram & Waveform Engine", () => {
  it("extracts normalized [0.06, 1] waveform peaks from raw PCM Float32 channels", () => {
    const pcm = new Float32Array(4096);
    for (let i = 0; i < pcm.length; i += 1) {
      pcm[i] = Math.sin(i * 0.08) * (0.2 + 0.8 * (i / pcm.length));
    }

    const peaks = extractPeaksFromChannel(pcm, 120);
    expect(peaks).toHaveLength(120);
    for (const amp of peaks) {
      expect(Number.isFinite(amp)).toBe(true);
      expect(amp).toBeGreaterThanOrEqual(0.06);
      expect(amp).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...peaks)).toBeCloseTo(1, 2);
  });

  it("falls back to deterministic demo speech cadence on empty PCM input", () => {
    const a = extractPeaksFromChannel(new Float32Array(0), 64);
    const b = generateDemoSpeechPeaks(64);
    expect(a).toEqual(b);
    expect(a).toHaveLength(64);
  });

  it("maps aspect ratios to crisp social export dimensions", () => {
    expect(audiogramDimensions("1:1")).toEqual({ width: 1080, height: 1080 });
    expect(audiogramDimensions("9:16")).toEqual({ width: 720, height: 1280 });
    expect(audiogramDimensions("16:9")).toEqual({ width: 1280, height: 720 });
  });

  it("clamps invalid audiogram config values and resolves presets cleanly", () => {
    const safe = sanitizeAudiogramConfig(
      {
        barCount: 5,
        gainPct: 999,
        barRadiusPx: -10,
        durationSec: 60,
        showTitle: "A".repeat(120),
      },
      DEFAULT_AUDIOGRAM_CONFIG
    );
    expect(safe.barCount).toBe(20);
    expect(safe.gainPct).toBe(200);
    expect(safe.barRadiusPx).toBe(0);
    expect(safe.durationSec).toBe(20);
    expect(safe.showTitle.length).toBe(64);

    expect(Object.keys(AUDIOGRAM_THEMES)).toHaveLength(4);
    expect(AUDIOGRAM_PRESETS).toHaveLength(6);
    expect(getAudiogramPresetById("noir-reel")?.config.aspect).toBe("9:16");
    expect(resolveInitialAudiogramPreset("sage-ring").id).toBe("sage-ring");
    expect(resolveInitialAudiogramPreset("missing").id).toBe("warm-square");

    const rail = toAudiogramVisualRailItems();
    expect(rail).toHaveLength(6);
    for (const item of rail) {
      expect(item.glyph.length).toBeGreaterThanOrEqual(2);
    }
  });
});
