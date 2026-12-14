import {
  AUDIOGRAM_THEMES,
  type AudiogramAspectId,
  type AudiogramConfig,
} from "@/lib/audio/audiogram-types";

export function audiogramDimensions(aspect: AudiogramAspectId): {
  width: number;
  height: number;
} {
  if (aspect === "9:16") return { width: 720, height: 1280 };
  if (aspect === "16:9") return { width: 1280, height: 720 };
  return { width: 1080, height: 1080 };
}

/**
 * Downsamples raw PCM audio samples into normalized [0, 1] RMS/peak buckets.
 */
export function extractPeaksFromChannel(
  samples: Float32Array,
  bucketCount = 240
): number[] {
  const count = Math.max(16, Math.min(512, Math.round(bucketCount)));
  if (samples.length === 0) {
    return generateDemoSpeechPeaks(count);
  }
  const stride = Math.max(1, Math.floor(samples.length / count));
  const raw: number[] = [];
  let maxVal = 0.0001;

  for (let i = 0; i < count; i += 1) {
    const start = i * stride;
    const end = Math.min(samples.length, start + stride);
    let peak = 0;
    for (let j = start; j < end; j += 1) {
      const amp = Math.abs(samples[j] ?? 0);
      if (amp > peak) peak = amp;
    }
    raw.push(peak);
    if (peak > maxVal) maxVal = peak;
  }

  return raw.map((v) => Math.max(0.06, Math.min(1, v / maxVal)));
}

/**
 * Deterministic speech-cadence demo envelope so the studio opens live immediately.
 */
export function generateDemoSpeechPeaks(bucketCount = 240): number[] {
  const out: number[] = [];
  for (let i = 0; i < bucketCount; i += 1) {
    const t = i / Math.max(1, bucketCount - 1);
    const phrase =
      0.55 +
      0.45 * Math.sin(t * Math.PI * 6.5) * Math.cos(t * Math.PI * 1.8);
    const syllable = Math.abs(Math.sin(t * Math.PI * 31 + 0.7));
    const micro = 0.25 + 0.75 * Math.abs(Math.cos(t * Math.PI * 67));
    const amp = Math.max(0.08, Math.min(1, phrase * syllable * micro + 0.14));
    out.push(Number(amp.toFixed(4)));
  }
  return out;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const cr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, cr);
  ctx.fill();
}

export function renderAudiogramToCanvas(
  canvas: HTMLCanvasElement,
  config: AudiogramConfig,
  peaks: readonly number[],
  phase01: number
): void {
  const { width, height } = audiogramDimensions(config.aspect);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = AUDIOGRAM_THEMES[config.theme];
  const p = Math.max(0, Math.min(1, phase01));
  const pad = Math.round(Math.min(width, height) * 0.075);

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle editorial outer card
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  ctx.fillStyle = palette.card;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  const innerPad = Math.round(Math.min(cardW, cardH) * 0.08);
  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2;

  // Header metadata row
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(contentX + 7, cardY + innerPad + 8, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.muted;
  ctx.font = `600 ${Math.round(Math.min(width, height) * 0.022)}px ui-monospace, monospace`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    config.showTitle.toUpperCase(),
    contentX + 22,
    cardY + innerPad + 8
  );

  // Episode Title
  const titleSize = Math.round(Math.min(width, height) * 0.048);
  ctx.fillStyle = palette.ink;
  ctx.font = `400 ${titleSize}px Georgia, serif`;
  ctx.textBaseline = "top";
  const titleLines = wrapLines(ctx, config.episodeTitle, contentW, 3);
  let cursorY = cardY + innerPad + 36;
  for (const line of titleLines) {
    ctx.fillText(line, contentX, cursorY);
    cursorY += titleSize * 1.18;
  }

  // Speaker subtitle
  ctx.fillStyle = palette.muted;
  ctx.font = `600 ${Math.round(Math.min(width, height) * 0.021)}px ui-monospace, monospace`;
  ctx.fillText(config.speakerLabel, contentX, cursorY + 8);

  // Waveform zone
  const waveTop = cursorY + Math.round(height * 0.06);
  const waveBottom = cardY + cardH - innerPad - Math.round(height * 0.17);
  const waveH = Math.max(120, waveBottom - waveTop);
  const waveCy = waveTop + waveH / 2;

  const sourcePeaks = peaks.length > 0 ? peaks : generateDemoSpeechPeaks(160);
  const barCount = config.barCount;
  const gain = config.gainPct / 100;

  // Compute live frame heights around playhead window
  const amps: number[] = [];
  for (let i = 0; i < barCount; i += 1) {
    const frac = i / Math.max(1, barCount - 1);
    const windowPos = (frac * 0.55 + p * 0.45) % 1;
    const peakIdx = Math.floor(windowPos * (sourcePeaks.length - 1));
    const base = sourcePeaks[peakIdx] ?? 0.3;
    const shimmer = 0.85 + 0.15 * Math.sin(p * Math.PI * 16 + i * 0.65);
    amps.push(Math.max(0.08, Math.min(1, base * gain * shimmer)));
  }

  if (config.style === "ring") {
    const cx = cardX + cardW / 2;
    const baseR = Math.min(contentW, waveH) * 0.28;
    const maxSpike = Math.min(contentW, waveH) * 0.18;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, waveCy, baseR - 10, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < barCount; i += 1) {
      const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
      const len = Math.max(10, amps[i]! * maxSpike);
      const isPlayed = i / barCount <= p;
      ctx.strokeStyle = isPlayed ? palette.accent : palette.ink;
      ctx.lineWidth = Math.max(3, Math.round(contentW / (barCount * 2.4)));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * baseR, waveCy + Math.sin(angle) * baseR);
      ctx.lineTo(
        cx + Math.cos(angle) * (baseR + len),
        waveCy + Math.sin(angle) * (baseR + len)
      );
      ctx.stroke();
    }
  } else if (config.style === "pulse") {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < barCount; i += 1) {
      const x = contentX + (i / Math.max(1, barCount - 1)) * contentW;
      const sign = i % 2 === 0 ? -1 : 1;
      const y = waveCy + sign * amps[i]! * (waveH * 0.42);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Baseline guide
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, waveCy);
    ctx.lineTo(contentX + contentW, waveCy);
    ctx.stroke();
  } else {
    const gap = Math.max(3, Math.round(contentW / (barCount * 3.1)));
    const barW = Math.max(3, (contentW - gap * (barCount - 1)) / barCount);

    for (let i = 0; i < barCount; i += 1) {
      const x = contentX + i * (barW + gap);
      const barH = Math.max(12, amps[i]! * (waveH * 0.88));
      const isPlayed = i / Math.max(1, barCount - 1) <= p;
      ctx.fillStyle = isPlayed ? palette.accent : palette.track;

      if (config.style === "mirror") {
        drawRoundedRect(ctx, x, waveCy - barH / 2, barW, barH, config.barRadiusPx);
      } else {
        drawRoundedRect(
          ctx,
          x,
          waveTop + waveH - barH,
          barW,
          barH,
          config.barRadiusPx
        );
      }
    }
  }

  // Caption & Progress Footer
  const captionY = waveBottom + Math.round(height * 0.028);
  const capSize = Math.round(Math.min(width, height) * 0.025);
  ctx.fillStyle = palette.ink;
  ctx.font = `500 ${capSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = "top";
  const capLines = wrapLines(ctx, config.captionText, contentW, 2);
  capLines.forEach((line, idx) => {
    ctx.fillText(line, contentX, captionY + idx * (capSize * 1.35));
  });

  if (config.showProgressBar) {
    const barY = cardY + cardH - innerPad - 12;
    ctx.fillStyle = palette.track;
    drawRoundedRect(ctx, contentX, barY, contentW, 6, 3);
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, contentX, barY, Math.max(12, contentW * p), 6, 3);

    const curSec = (config.durationSec * p).toFixed(1);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.018)}px ui-monospace, monospace`;
    ctx.fillText(
      `00:${curSec.padStart(4, "0")} / 00:${String(config.durationSec).padStart(2, "0")}.0`,
      contentX,
      barY - 22
    );
  }
}
