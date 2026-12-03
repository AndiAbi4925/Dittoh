export interface CaptionCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export type CaptionStylePreset =
  | "kinetic-pop"
  | "minimal-swiss"
  | "bold-outline"
  | "mono-terminal"
  | "broadcast-bar";

export type CaptionPosition = "bottom" | "center" | "top";

export interface CaptionStyleConfig {
  preset: CaptionStylePreset;
  position: CaptionPosition;
  fontSizeScale: number;
  accentHex: string;
  uppercase: boolean;
}

export function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalMs = Math.round(safe * 1000);
  const hh = Math.floor(totalMs / 3_600_000);
  const mm = Math.floor((totalMs % 3_600_000) / 60_000);
  const ss = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function formatVttTimestamp(seconds: number): string {
  return formatSrtTimestamp(seconds).replace(",", ".");
}

export function formatAssTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalCs = Math.round(safe * 100);
  const hh = Math.floor(totalCs / 360_000);
  const mm = Math.floor((totalCs % 360_000) / 6000);
  const ss = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function parseTimestampToSeconds(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  const parts = cleaned.split(":");
  if (parts.length === 3) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    const s = Number(parts[2]);
    if ([h, m, s].some(Number.isNaN)) return null;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const m = Number(parts[0]);
    const s = Number(parts[1]);
    if ([m, s].some(Number.isNaN)) return null;
    return m * 60 + s;
  }
  return null;
}

export function parseSubtitlesText(raw: string): CaptionCue[] {
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/^WEBVTT[^\n]*\n+/i, "")
    .trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const cues: CaptionCue[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block) continue;
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const timeLineIndex = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIndex === -1) continue;

    const timeLine = lines[timeLineIndex];
    if (!timeLine) continue;
    const [startRaw, endRawPart] = timeLine.split("-->");
    const endRaw = endRawPart?.trim().split(/\s+/)[0] ?? "";
    const startSec = parseTimestampToSeconds(startRaw ?? "");
    const endSec = parseTimestampToSeconds(endRaw);
    if (startSec === null || endSec === null) continue;

    const text = lines.slice(timeLineIndex + 1).join(" ").trim();
    if (!text) continue;

    cues.push({
      id: `cue-${i + 1}-${Math.round(startSec * 100)}`,
      startSec,
      endSec: Math.max(startSec + 0.1, endSec),
      text,
    });
  }

  return cues.sort((a, b) => a.startSec - b.startSec);
}

export function exportCuesAsSrt(cues: readonly CaptionCue[]): string {
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text}`
    )
    .join("\n\n");
}

export function exportCuesAsVtt(cues: readonly CaptionCue[]): string {
  const body = cues
    .map(
      (cue) =>
        `${formatVttTimestamp(cue.startSec)} --> ${formatVttTimestamp(cue.endSec)}\n${cue.text}`
    )
    .join("\n\n");
  return `WEBVTT\n\n${body}`;
}

export function exportCuesAsAss(cues: readonly CaptionCue[]): string {
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1080",
    "PlayResY: 1920",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Default,Arial,56,&H00FFFFFF,&H002119D7,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,3,0,2,40,40,120,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ].join("\n");

  const lines = cues.map(
    (cue) =>
      `Dialogue: 0,${formatAssTimestamp(cue.startSec)},${formatAssTimestamp(cue.endSec)},Default,,0,0,0,,${cue.text.replace(/\n/g, "\\N")}`
  );

  return `${header}\n${lines.join("\n")}`;
}

export function exportCuesAsPlainText(cues: readonly CaptionCue[]): string {
  return cues.map((c) => c.text).join("\n");
}

/**
 * Splits a pasted script into evenly paced or speech-aligned 3-6 word cues.
 */
export function buildAutoTimedCuesFromScript(
  script: string,
  durationSec: number,
  options: { wordsPerCue?: number; speechWindows?: Array<{ startSec: number; endSec: number }> } = {}
): CaptionCue[] {
  const words = script.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const safeDuration = Math.max(1, durationSec);
  const wordsPerCue = Math.max(2, Math.min(10, options.wordsPerCue ?? 5));
  const phrases: string[] = [];

  for (let i = 0; i < words.length; i += wordsPerCue) {
    phrases.push(words.slice(i, i + wordsPerCue).join(" "));
  }

  const windows = options.speechWindows;
  if (windows && windows.length === phrases.length) {
    return phrases.map((text, idx) => {
      const win = windows[idx];
      const startSec = win ? win.startSec : (idx / phrases.length) * safeDuration;
      const endSec = win ? win.endSec : ((idx + 1) / phrases.length) * safeDuration;
      return {
        id: `auto-${idx + 1}`,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(Math.max(startSec + 0.2, endSec).toFixed(2)),
        text,
      };
    });
  }

  const totalChars = phrases.reduce((sum, p) => sum + p.length, 0) || 1;
  let cursor = 0;
  return phrases.map((text, idx) => {
    const share = (text.length / totalChars) * safeDuration;
    const startSec = cursor;
    const endSec = Math.min(safeDuration, cursor + Math.max(0.4, share));
    cursor = endSec;
    return {
      id: `auto-${idx + 1}`,
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(endSec.toFixed(2)),
      text,
    };
  });
}

/**
 * Lightweight client-side voice activity detector (RMS energy with hangover)
 * so spoken phrases in any local video automatically map to time windows.
 */
export function detectSpeechSegmentsFromPcm(
  samples: Float32Array,
  sampleRate: number,
  options: { frameMs?: number; minSpeechSec?: number; minSilenceSec?: number } = {}
): Array<{ startSec: number; endSec: number }> {
  if (samples.length === 0 || sampleRate <= 0) return [];

  const frameSize = Math.max(128, Math.round((sampleRate * (options.frameMs ?? 50)) / 1000));
  const frameEnergies: number[] = [];
  let sumEnergy = 0;

  for (let i = 0; i < samples.length; i += frameSize) {
    const end = Math.min(samples.length, i + frameSize);
    let sq = 0;
    for (let j = i; j < end; j++) {
      const s = samples[j] ?? 0;
      sq += s * s;
    }
    const rms = Math.sqrt(sq / Math.max(1, end - i));
    frameEnergies.push(rms);
    sumEnergy += rms;
  }

  const avgRms = sumEnergy / Math.max(1, frameEnergies.length);
  const threshold = Math.max(0.012, avgRms * 0.72);
  const frameSec = frameSize / sampleRate;
  const minSpeechFrames = Math.max(1, Math.round((options.minSpeechSec ?? 0.35) / frameSec));
  const maxGapFrames = Math.max(1, Math.round((options.minSilenceSec ?? 0.4) / frameSec));

  const segments: Array<{ startSec: number; endSec: number }> = [];
  let activeStart: number | null = null;
  let silentStreak = 0;

  for (let i = 0; i < frameEnergies.length; i++) {
    const rms = frameEnergies[i] ?? 0;
    if (rms >= threshold) {
      if (activeStart === null) activeStart = i;
      silentStreak = 0;
    } else if (activeStart !== null) {
      silentStreak += 1;
      if (silentStreak >= maxGapFrames) {
        const endFrame = i - silentStreak + 1;
        if (endFrame - activeStart >= minSpeechFrames) {
          segments.push({
            startSec: Number((activeStart * frameSec).toFixed(2)),
            endSec: Number((endFrame * frameSec).toFixed(2)),
          });
        }
        activeStart = null;
        silentStreak = 0;
      }
    }
  }

  if (activeStart !== null && frameEnergies.length - activeStart >= minSpeechFrames) {
    segments.push({
      startSec: Number((activeStart * frameSec).toFixed(2)),
      endSec: Number((frameEnergies.length * frameSec).toFixed(2)),
    });
  }

  return segments;
}

export function findActiveCue(
  cues: readonly CaptionCue[],
  timeSec: number
): CaptionCue | null {
  for (const cue of cues) {
    if (timeSec >= cue.startSec && timeSec <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

/**
 * Renders styled or kinetic word-by-word captions directly onto a 2D canvas
 * frame for both real-time preview and 100% offline MP4 burn-in.
 */
export function drawCaptionOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cue: CaptionCue | null,
  timeSec: number,
  style: CaptionStyleConfig
): void {
  if (!cue || !cue.text.trim()) return;

  const displayText = style.uppercase ? cue.text.toUpperCase() : cue.text;
  const words = displayText.split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const baseSize = Math.max(
    18,
    Math.round(Math.min(width, height) * 0.055 * style.fontSizeScale)
  );
  const fontFamily =
    style.preset === "mono-terminal"
      ? '"JetBrains Mono", ui-monospace, monospace'
      : '"Space Grotesk", system-ui, sans-serif';
  const weight =
    style.preset === "minimal-swiss" ? "600" : "800";

  ctx.save();
  ctx.font = `${weight} ${baseSize}px ${fontFamily}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const maxLineWidth = width * 0.84;
  const spaceWidth = ctx.measureText(" ").width;

  // Wrap words into max 2-3 clean lines
  const lines: Array<Array<{ word: string; globalIndex: number; width: number }>> = [];
  let currentLine: Array<{ word: string; globalIndex: number; width: number }> = [];
  let currentW = 0;

  for (let i = 0; i < words.length; i++) {
    const word = words[i] ?? "";
    const w = ctx.measureText(word).width;
    if (currentLine.length > 0 && currentW + spaceWidth + w > maxLineWidth) {
      lines.push(currentLine);
      currentLine = [{ word, globalIndex: i, width: w }];
      currentW = w;
    } else {
      currentLine.push({ word, globalIndex: i, width: w });
      currentW += (currentLine.length > 1 ? spaceWidth : 0) + w;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const lineHeight = Math.round(baseSize * 1.32);
  const blockHeight = lines.length * lineHeight;

  let blockTop = height - blockHeight - Math.round(height * 0.1);
  if (style.position === "top") {
    blockTop = Math.round(height * 0.1);
  } else if (style.position === "center") {
    blockTop = Math.round((height - blockHeight) / 2);
  }

  // Estimate active word index across cue duration for kinetic pop
  const cueDur = Math.max(0.1, cue.endSec - cue.startSec);
  const progress = Math.max(0, Math.min(0.999, (timeSec - cue.startSec) / cueDur));
  const activeWordIndex = Math.floor(progress * words.length);

  if (style.preset === "broadcast-bar") {
    const padY = Math.round(baseSize * 0.35);
    ctx.fillStyle = "rgba(0, 0, 0, 0.84)";
    ctx.fillRect(0, blockTop - padY, width, blockHeight + padY * 2);
    ctx.fillStyle = style.accentHex || "#d71921";
    ctx.fillRect(0, blockTop - padY, 6, blockHeight + padY * 2);
  }

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (!line) continue;
    const totalLineW =
      line.reduce((acc, item) => acc + item.width, 0) +
      Math.max(0, line.length - 1) * spaceWidth;
    let x = Math.round((width - totalLineW) / 2);
    const cy = blockTop + li * lineHeight + Math.round(lineHeight / 2);

    if (style.preset === "minimal-swiss" || style.preset === "mono-terminal") {
      const padX = Math.round(baseSize * 0.35);
      const padY = Math.round(baseSize * 0.22);
      ctx.fillStyle =
        style.preset === "mono-terminal"
          ? "rgba(0, 0, 0, 0.92)"
          : "rgba(0, 0, 0, 0.78)";
      ctx.fillRect(
        x - padX,
        cy - Math.round(baseSize * 0.55) - padY,
        totalLineW + padX * 2,
        Math.round(baseSize * 1.1) + padY * 2
      );
      if (style.preset === "mono-terminal") {
        ctx.strokeStyle = style.accentHex || "#d71921";
        ctx.lineWidth = 2;
        ctx.strokeRect(
          x - padX,
          cy - Math.round(baseSize * 0.55) - padY,
          totalLineW + padX * 2,
          Math.round(baseSize * 1.1) + padY * 2
        );
      }
    }

    for (const item of line) {
      const isActive = item.globalIndex === activeWordIndex;

      if (style.preset === "kinetic-pop") {
        if (isActive) {
          const padX = Math.round(baseSize * 0.18);
          const padY = Math.round(baseSize * 0.14);
          ctx.fillStyle = style.accentHex || "#d71921";
          ctx.fillRect(
            x - padX,
            cy - Math.round(baseSize * 0.52) - padY,
            item.width + padX * 2,
            Math.round(baseSize * 1.04) + padY * 2
          );
        }
        ctx.lineWidth = Math.max(3, Math.round(baseSize * 0.12));
        ctx.strokeStyle = "#000000";
        ctx.lineJoin = "round";
        ctx.strokeText(item.word, x, cy);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(item.word, x, cy);
      } else if (style.preset === "bold-outline") {
        ctx.lineWidth = Math.max(4, Math.round(baseSize * 0.16));
        ctx.strokeStyle = "#000000";
        ctx.lineJoin = "round";
        ctx.strokeText(item.word, x, cy);
        ctx.fillStyle = isActive ? style.accentHex || "#facc15" : "#ffffff";
        ctx.fillText(item.word, x, cy);
      } else {
        ctx.fillStyle =
          isActive && style.preset === "mono-terminal"
            ? style.accentHex || "#d71921"
            : "#ffffff";
        ctx.fillText(item.word, x, cy);
      }

      x += item.width + spaceWidth;
    }
  }

  ctx.restore();
}
