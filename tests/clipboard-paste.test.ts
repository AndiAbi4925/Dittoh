import { describe, expect, it } from "vitest";
import {
  extractMediaFileFromClipboardData,
  normalizeClipboardMediaFile,
} from "@/lib/media/clipboard";

describe("Safari and Finder clipboard paste extraction", () => {
  it("extracts Finder-copied image and RAW files even when MIME type is empty", () => {
    const finderPng = new File([new Uint8Array([1, 2, 3])], "star.png", {
      type: "",
    });
    const fakeData = {
      files: [finderPng],
      items: [],
    } as unknown as DataTransfer;

    const extracted = extractMediaFileFromClipboardData(fakeData);
    expect(extracted).toBe(finderPng);

    const finderRaw = new File([new Uint8Array([1, 2, 3])], "DSC0123.ARW", {
      type: "application/octet-stream",
    });
    const fakeRawData = {
      files: [finderRaw],
      items: [],
    } as unknown as DataTransfer;
    expect(extractMediaFileFromClipboardData(fakeRawData)).toBe(finderRaw);
  });

  it("extracts screenshot blobs from clipboardData.items and normalizes unnamed files", async () => {
    const blobFile = new File([new Uint8Array([0x89, 0x50])], "image.png", {
      type: "image/png",
    });
    const fakeData = {
      files: [],
      items: [
        {
          kind: "file",
          type: "image/png",
          getAsFile: () => blobFile,
        },
      ],
    } as unknown as DataTransfer;

    const extracted = extractMediaFileFromClipboardData(fakeData);
    expect(extracted).toBe(blobFile);

    const unnamed = new File([new Uint8Array([0xff, 0xd8])], "", {
      type: "image/jpeg",
    });
    const normalized = await normalizeClipboardMediaFile(unnamed);
    expect(normalized.name).toBe("pasted-image.jpg");
    expect(normalized.type).toBe("image/jpeg");
  });

  it("returns null for plain text clipboard contents", () => {
    const textOnly = {
      files: [],
      items: [
        {
          kind: "string",
          type: "text/plain",
          getAsFile: () => null,
        },
      ],
    } as unknown as DataTransfer;

    expect(extractMediaFileFromClipboardData(textOnly)).toBeNull();
  });
});
