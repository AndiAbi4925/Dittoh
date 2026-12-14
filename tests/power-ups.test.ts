import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { packNamedEntriesToZip } from "@/lib/image/batch-zip-export";
import {
  classifyCacheBucket,
  formatStorageMb,
  inspectLocalOfflineStorage,
} from "@/lib/pwa/storage-inspector";
import {
  clearHandoffFiles,
  consumeHandoffFiles,
  peekHandoffFiles,
  stageHandoffFiles,
} from "@/lib/tools/artifact-handoff";

describe("Dittoh v4.1 power-ups: Batch ZIP, Offline Storage Inspector, and Handoff Bus", () => {
  it("packs multiple rendered assets into a valid ZIP and deduplicates colliding filenames", async () => {
    const zipBlob = await packNamedEntriesToZip([
      { filename: "sticker.png", data: new Uint8Array([1, 2, 3, 4]) },
      { filename: "sticker.png", data: new Uint8Array([5, 6, 7, 8]) },
      { filename: "stamp.png", data: new Uint8Array([9, 10]) },
    ]);

    const arrayBuf = await zipBlob.arrayBuffer();
    const archive = await JSZip.loadAsync(arrayBuf);
    const names = Object.keys(archive.files).sort();
    expect(names).toEqual(["stamp.png", "sticker-2.png", "sticker.png"]);

    const firstBytes = await archive.file("sticker.png")?.async("uint8array");
    expect(Array.from(firstBytes ?? [])).toEqual([1, 2, 3, 4]);
  });

  it("formats storage sizes cleanly and classifies shell vs WASM/ONNX cache buckets", async () => {
    expect(formatStorageMb(0)).toBe("0.0 MB");
    expect(formatStorageMb(45 * 1024)).toBe("45 KB");
    expect(formatStorageMb(49.4 * 1024 * 1024)).toBe("49.4 MB");

    expect(classifyCacheBucket("dittoh-shell-v18")).toBe("shell");
    expect(classifyCacheBucket("dittoh-wasm-v1")).toBe("wasm");
    expect(classifyCacheBucket("whisper-onnx-models")).toBe("wasm");
    expect(classifyCacheBucket("custom-bucket")).toBe("other");

    const snap = await inspectLocalOfflineStorage();
    expect(snap.supported).toBe(false);
    expect(snap.buckets).toEqual([]);
  });

  it("stages, targets, and consumes in-memory cross-studio handoff files cleanly", () => {
    clearHandoffFiles();
    const sample = new File(["hello"], "cutout.png", { type: "image/png" });
    stageHandoffFiles([sample], {
      sourceToolId: "image-bg-remove",
      targetToolId: "image-sticker",
    });

    expect(peekHandoffFiles("design-mockup")).toEqual([]);
    expect(peekHandoffFiles("image-sticker")).toHaveLength(1);

    const consumed = consumeHandoffFiles("image-sticker");
    expect(consumed).toHaveLength(1);
    expect(consumed[0]?.name).toBe("cutout.png");
    expect(peekHandoffFiles("image-sticker")).toEqual([]);
  });
});
