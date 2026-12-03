export type VideoAspectPreset = "original" | "16:9" | "9:16" | "1:1" | "4:5";
export type VideoReframeStyle = "blur-fill" | "solid-black" | "solid-white" | "crop";
export type AudioOutputFormat = "mp3" | "wav" | "m4a" | "ogg" | "flac";

export function computeTargetVideoBitrateKbps(
  targetMb: number,
  durationSec: number,
  audioKbps: number
): number {
  const safeDuration = Math.max(1, durationSec);
  const safeTargetMb = Math.max(0.5, targetMb);
  // Reserve 8% container + mux overhead so final file stays reliably under target
  const totalKbps = (safeTargetMb * 8192 * 0.92) / safeDuration;
  return Math.max(160, Math.round(totalKbps - Math.max(0, audioKbps)));
}

export function buildVideoCompressArgs(options: {
  inputFile: string;
  outputFile?: string;
  targetMb: number;
  durationSec: number;
  maxHeight?: number;
  audioKbps?: number;
  mute?: boolean;
}): string[] {
  const audioKbps = options.mute ? 0 : (options.audioKbps ?? 96);
  const videoKbps = computeTargetVideoBitrateKbps(
    options.targetMb,
    options.durationSec,
    audioKbps
  );

  const args = ["-i", options.inputFile];

  if (options.maxHeight && options.maxHeight > 0) {
    const h = Math.max(240, Math.round(options.maxHeight / 2) * 2);
    args.push("-vf", `scale=-2:'min(${h},ih)'`);
  }

  args.push(
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-b:v",
    `${videoKbps}k`,
    "-maxrate",
    `${Math.round(videoKbps * 1.25)}k`,
    "-bufsize",
    `${Math.round(videoKbps * 2)}k`,
    "-pix_fmt",
    "yuv420p"
  );

  if (options.mute) {
    args.push("-an");
  } else {
    args.push("-c:a", "aac", "-b:a", `${audioKbps}k`);
  }

  args.push("-movflags", "+faststart", options.outputFile ?? "compressed.mp4");
  return args;
}

export function buildVideoTrimArgs(options: {
  inputFile: string;
  outputFile?: string;
  startSec: number;
  endSec: number;
  exactCut?: boolean;
  mute?: boolean;
}): string[] {
  const start = Math.max(0, options.startSec);
  const duration = Math.max(0.2, options.endSec - start);

  if (!options.exactCut && !options.mute) {
    return [
      "-ss",
      start.toFixed(3),
      "-i",
      options.inputFile,
      "-t",
      duration.toFixed(3),
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      options.outputFile ?? "trimmed.mp4",
    ];
  }

  const args = [
    "-ss",
    start.toFixed(3),
    "-i",
    options.inputFile,
    "-t",
    duration.toFixed(3),
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
  ];

  if (options.mute) {
    args.push("-an");
  } else {
    args.push("-c:a", "aac", "-b:a", "128k");
  }

  args.push("-movflags", "+faststart", options.outputFile ?? "trimmed.mp4");
  return args;
}

const ASPECT_DIMENSIONS: Record<Exclude<VideoAspectPreset, "original">, { w: number; h: number }> = {
  "16:9": { w: 1280, h: 720 },
  "9:16": { w: 720, h: 1280 },
  "1:1": { w: 720, h: 720 },
  "4:5": { w: 720, h: 900 },
};

export function buildVideoReframeArgs(options: {
  inputFile: string;
  outputFile?: string;
  aspect: Exclude<VideoAspectPreset, "original">;
  style: VideoReframeStyle;
  startSec?: number;
  endSec?: number;
  mute?: boolean;
}): string[] {
  const { w, h } = ASPECT_DIMENSIONS[options.aspect];
  const args: string[] = [];

  if (options.startSec !== undefined && options.startSec > 0) {
    args.push("-ss", options.startSec.toFixed(3));
  }
  args.push("-i", options.inputFile);
  if (
    options.endSec !== undefined &&
    options.startSec !== undefined &&
    options.endSec > options.startSec
  ) {
    args.push("-t", Math.max(0.2, options.endSec - options.startSec).toFixed(3));
  }

  if (options.style === "blur-fill") {
    args.push(
      "-filter_complex",
      `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=16:2[bg];[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "24",
      "-pix_fmt",
      "yuv420p"
    );
  } else if (options.style === "crop") {
    args.push(
      "-vf",
      `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "24",
      "-pix_fmt",
      "yuv420p"
    );
  } else {
    const padColor = options.style === "solid-white" ? "white" : "black";
    args.push(
      "-vf",
      `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:${padColor}`,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "24",
      "-pix_fmt",
      "yuv420p"
    );
  }

  if (options.mute) {
    args.push("-an");
  } else {
    args.push("-c:a", "aac", "-b:a", "128k");
  }

  args.push("-movflags", "+faststart", options.outputFile ?? "reframed.mp4");
  return args;
}

export function buildVideoToGifArgs(options: {
  inputFile: string;
  outputFile?: string;
  startSec: number;
  endSec: number;
  fps: number;
  widthPx: number;
}): string[] {
  const start = Math.max(0, options.startSec);
  const duration = Math.max(0.2, Math.min(20, options.endSec - start));
  const fps = Math.max(4, Math.min(24, Math.round(options.fps)));
  const width = Math.max(160, Math.min(960, Math.round(options.widthPx)));

  return [
    "-ss",
    start.toFixed(3),
    "-t",
    duration.toFixed(3),
    "-i",
    options.inputFile,
    "-vf",
    `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff:max_colors=128[p];[s1][p]paletteuse=dither=floyd_steinberg`,
    "-loop",
    "0",
    options.outputFile ?? "clip.gif",
  ];
}

export function buildAudioProcessArgs(options: {
  inputFile: string;
  outputFile: string;
  format: AudioOutputFormat;
  startSec?: number;
  endSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  targetLufs?: -14 | -16 | -23 | null;
  volumePercent?: number;
  bitrateKbps?: number;
}): string[] {
  const args: string[] = [];
  const start = Math.max(0, options.startSec ?? 0);
  const duration =
    options.endSec !== undefined && options.endSec > start
      ? options.endSec - start
      : undefined;

  if (start > 0) {
    args.push("-ss", start.toFixed(3));
  }
  args.push("-i", options.inputFile);
  if (duration !== undefined) {
    args.push("-t", Math.max(0.1, duration).toFixed(3));
  }

  args.push("-vn");

  const filters: string[] = [];
  const vol = (options.volumePercent ?? 100) / 100;
  if (Math.abs(vol - 1) > 0.01) {
    filters.push(`volume=${vol.toFixed(2)}`);
  }
  if (options.targetLufs) {
    filters.push(`loudnorm=I=${options.targetLufs}:TP=-1.5:LRA=11`);
  }
  if (options.fadeInSec && options.fadeInSec > 0) {
    filters.push(`afade=t=in:st=0:d=${options.fadeInSec.toFixed(2)}`);
  }
  if (options.fadeOutSec && options.fadeOutSec > 0 && duration !== undefined) {
    const fadeStart = Math.max(0, duration - options.fadeOutSec);
    filters.push(
      `afade=t=out:st=${fadeStart.toFixed(2)}:d=${options.fadeOutSec.toFixed(2)}`
    );
  }

  if (filters.length > 0) {
    args.push("-af", filters.join(","));
  }

  const bitrate = `${options.bitrateKbps ?? 192}k`;
  switch (options.format) {
    case "mp3":
      args.push("-c:a", "libmp3lame", "-b:a", bitrate);
      break;
    case "wav":
      args.push("-c:a", "pcm_s16le");
      break;
    case "m4a":
      args.push("-c:a", "aac", "-b:a", bitrate);
      break;
    case "ogg":
      args.push("-c:a", "libvorbis", "-b:a", bitrate);
      break;
    case "flac":
      args.push("-c:a", "flac");
      break;
  }

  args.push(options.outputFile);
  return args;
}

export function buildCaptionBurnMuxArgs(options: {
  framePattern?: string;
  audioSourceFile?: string;
  fps: number;
  outputFile?: string;
}): string[] {
  const safeFps = Math.max(10, Math.min(30, Math.round(options.fps)));
  const args = [
    "-framerate",
    String(safeFps),
    "-i",
    options.framePattern ?? "cap_%05d.jpg",
  ];

  if (options.audioSourceFile) {
    args.push("-i", options.audioSourceFile);
  }

  args.push(
    "-map",
    "0:v:0",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-crf",
    "22",
    "-pix_fmt",
    "yuv420p"
  );

  if (options.audioSourceFile) {
    args.push("-map", "1:a?", "-c:a", "aac", "-b:a", "128k", "-shortest");
  }

  args.push("-movflags", "+faststart", options.outputFile ?? "captioned.mp4");
  return args;
}

export function resolveAudioMimeType(format: AudioOutputFormat): string {
  switch (format) {
    case "mp3":
      return "audio/mpeg";
    case "wav":
      return "audio/wav";
    case "m4a":
      return "audio/mp4";
    case "ogg":
      return "audio/ogg";
    case "flac":
      return "audio/flac";
  }
}
