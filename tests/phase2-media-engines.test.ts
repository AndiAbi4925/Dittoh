import { describe, expect, it } from "vitest";
import {
  inspectImageMetadata,
  scrubImageMetadataLossless,
} from "@/lib/media/exif-scrubber";
import {
  buildAudioProcessArgs,
  buildCaptionBurnMuxArgs,
  buildVideoCompressArgs,
  buildVideoReframeArgs,
  buildVideoToGifArgs,
  buildVideoTrimArgs,
  computeTargetVideoBitrateKbps,
} from "@/lib/video/ffmpeg-studio-recipes";
import {
  buildAutoTimedCuesFromScript,
  detectSpeechSegmentsFromPcm,
  exportCuesAsAss,
  exportCuesAsSrt,
  exportCuesAsVtt,
  findActiveCue,
  parseSubtitlesText,
} from "@/lib/video/subtitle-engine";

function buildMinimalJpegWithExifAndComment(): Uint8Array {
  // Minimal Exif APP1 with little-endian TIFF header + IFD0 Camera Make "Canon" + Comment segment + SOS + EOI
  const makeValue = Buffer.from("Canon\0", "ascii");
  // TIFF header (8) + IFD0 count (2) + 1 entry (12) + next IFD (4) = 26 bytes, Make string at offset 26
  const tiff = Buffer.alloc(26 + makeValue.length);
  tiff.write("II", 0, "ascii");
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8); // 1 tag
  tiff.writeUInt16LE(0x010f, 10); // Make
  tiff.writeUInt16LE(2, 12); // ASCII
  tiff.writeUInt32LE(makeValue.length, 14);
  tiff.writeUInt32LE(26, 18); // offset from TIFF start
  tiff.writeUInt32LE(0, 22); // next IFD
  makeValue.copy(tiff, 26);

  const exifHeader = Buffer.from("Exif\0\0", "ascii");
  const app1Payload = Buffer.concat([exifHeader, tiff]);
  const app1 = Buffer.alloc(4 + app1Payload.length);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  app1.writeUInt16BE(app1Payload.length + 2, 2);
  app1Payload.copy(app1, 4);

  const comPayload = Buffer.from("Private note", "ascii");
  const comSeg = Buffer.alloc(4 + comPayload.length);
  comSeg[0] = 0xff;
  comSeg[1] = 0xfe;
  comSeg.writeUInt16BE(comPayload.length + 2, 2);
  comPayload.copy(comSeg, 4);

  const soi = Buffer.from([0xff, 0xd8]);
  const sosAndEoi = Buffer.from([0xff, 0xda, 0x00, 0x02, 0xaa, 0xbb, 0xff, 0xd9]);
  return new Uint8Array(Buffer.concat([soi, app1, comSeg, sosAndEoi]));
}

function buildMinimalPngWithTextChunk(): Uint8Array {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(12 + 13);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write("IHDR", 4, "ascii");

  const txtData = Buffer.from("Author\0SecretName", "ascii");
  const textChunk = Buffer.alloc(12 + txtData.length);
  textChunk.writeUInt32BE(txtData.length, 0);
  textChunk.write("tEXt", 4, "ascii");
  txtData.copy(textChunk, 8);

  const iend = Buffer.alloc(12);
  iend.writeUInt32BE(0, 0);
  iend.write("IEND", 4, "ascii");

  return new Uint8Array(Buffer.concat([sig, ihdr, textChunk, iend]));
}

describe("Phase 2 local media, EXIF, caption, and FFmpeg engines", () => {
  it("inspects JPEG EXIF tags and losslessly strips APP1/COM segments", () => {
    const jpeg = buildMinimalJpegWithExifAndComment();
    const report = inspectImageMetadata(jpeg);

    expect(report.format).toBe("jpeg");
    expect(report.hasExif).toBe(true);
    expect(report.metadataSegmentsFound).toBe(2);
    expect(report.tags.some((t) => t.label === "Camera Make" && t.value === "Canon")).toBe(
      true
    );

    const scrubbed = scrubImageMetadataLossless(jpeg);
    expect(scrubbed.lossless).toBe(true);
    expect(scrubbed.removedSegments).toBe(2);
    expect(scrubbed.scrubbedBytes).toBeLessThan(jpeg.byteLength);

    const after = inspectImageMetadata(scrubbed.bytes);
    expect(after.hasExif).toBe(false);
    expect(after.metadataSegmentsFound).toBe(0);
  });

  it("inspects and losslessly removes PNG tEXt metadata chunks", () => {
    const png = buildMinimalPngWithTextChunk();
    const before = inspectImageMetadata(png);
    expect(before.format).toBe("png");
    expect(before.metadataSegmentsFound).toBe(1);

    const scrubbed = scrubImageMetadataLossless(png);
    expect(scrubbed.lossless).toBe(true);
    expect(scrubbed.removedSegments).toBe(1);
    expect(inspectImageMetadata(scrubbed.bytes).metadataSegmentsFound).toBe(0);
  });

  it("parses and exports SRT, VTT, and ASS captions and auto-times scripts", () => {
    const srtSample = `1\n00:00:00,500 --> 00:00:02,250\nHello Dittoh Studio\n\n2\n00:00:02,500 --> 00:00:05,000\nLocal captions work offline`;
    const cues = parseSubtitlesText(srtSample);
    expect(cues).toHaveLength(2);
    expect(cues[0]?.startSec).toBeCloseTo(0.5, 2);
    expect(findActiveCue(cues, 1.0)?.text).toBe("Hello Dittoh Studio");

    expect(exportCuesAsSrt(cues)).toContain("00:00:00,500 --> 00:00:02,250");
    expect(exportCuesAsVtt(cues)).toContain("WEBVTT");
    expect(exportCuesAsAss(cues)).toContain("[V4+ Styles]");

    const timed = buildAutoTimedCuesFromScript(
      "Create crisp kinetic captions locally without uploading a single frame",
      10,
      { wordsPerCue: 4 }
    );
    expect(timed.length).toBe(3);
    expect(timed[0]?.startSec).toBe(0);
    expect(timed[timed.length - 1]?.endSec).toBeLessThanOrEqual(10);
  });

  it("detects speech windows from raw PCM samples locally", () => {
    const sampleRate = 8000;
    const pcm = new Float32Array(sampleRate * 4); // 4 seconds
    // Speech burst from 0.5s to 1.5s and 2.5s to 3.5s
    for (let i = Math.floor(0.5 * sampleRate); i < Math.floor(1.5 * sampleRate); i++) {
      pcm[i] = Math.sin(i * 0.2) * 0.4;
    }
    for (let i = Math.floor(2.5 * sampleRate); i < Math.floor(3.5 * sampleRate); i++) {
      pcm[i] = Math.sin(i * 0.2) * 0.4;
    }
    const windows = detectSpeechSegmentsFromPcm(pcm, sampleRate);
    expect(windows.length).toBe(2);
    expect(windows[0]?.startSec).toBeGreaterThanOrEqual(0.4);
    expect(windows[1]?.startSec).toBeGreaterThanOrEqual(2.3);
  });

  it("builds valid FFmpeg recipes for target-MB compression, trim, reframe, GIF, audio LUFS, and caption burn", () => {
    const kbps = computeTargetVideoBitrateKbps(10, 60, 96);
    expect(kbps).toBeGreaterThan(1000);
    expect(kbps).toBeLessThan(1400);

    const compress = buildVideoCompressArgs({
      inputFile: "in.mp4",
      targetMb: 9.5,
      durationSec: 45,
      maxHeight: 720,
    });
    expect(compress).toContain("libx264");
    expect(compress).toContain("+faststart");

    const copyTrim = buildVideoTrimArgs({
      inputFile: "in.mp4",
      startSec: 2,
      endSec: 8,
      exactCut: false,
    });
    expect(copyTrim).toContain("copy");

    const reframe = buildVideoReframeArgs({
      inputFile: "in.mp4",
      aspect: "9:16",
      style: "blur-fill",
    });
    expect(reframe.join(" ")).toContain("boxblur");

    const gif = buildVideoToGifArgs({
      inputFile: "in.mp4",
      startSec: 0,
      endSec: 4,
      fps: 12,
      widthPx: 480,
    });
    expect(gif.join(" ")).toContain("palettegen");

    const audio = buildAudioProcessArgs({
      inputFile: "in.mp4",
      outputFile: "out.mp3",
      format: "mp3",
      startSec: 1,
      endSec: 10,
      fadeInSec: 1,
      fadeOutSec: 1,
      targetLufs: -14,
    });
    expect(audio).toContain("-vn");
    expect(audio.join(" ")).toContain("loudnorm=I=-14");
    expect(audio.join(" ")).toContain("afade=t=in");

    const mux = buildCaptionBurnMuxArgs({
      audioSourceFile: "src.mp4",
      fps: 15,
    });
    expect(mux).toContain("-shortest");
    expect(mux).toContain("1:a?");
  });
});
