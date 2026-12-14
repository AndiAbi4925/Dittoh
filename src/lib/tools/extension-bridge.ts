import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";

export const DITTOH_EXT_MESSAGE_TYPE = "DITTOH_EXT_CAPTURE" as const;
export const DITTOH_EXT_CUSTOM_EVENT = "dittoh:extension-capture" as const;
export const MAX_EXTENSION_CAPTURE_BYTES = 15 * 1024 * 1024;

const ALLOWED_CAPTURE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export interface ExtensionCapturePayload {
  type: typeof DITTOH_EXT_MESSAGE_TYPE;
  dataUrl: string;
  fileName: string;
  targetToolId: string;
  sourceUrl?: string;
}

export interface ParsedExtensionCapture {
  ok: true;
  payload: ExtensionCapturePayload;
}

export interface ExtensionCaptureError {
  ok: false;
  error: string;
}

export function parseExtensionCapturePayload(
  raw: unknown
): ParsedExtensionCapture | ExtensionCaptureError {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid message payload." };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.type !== DITTOH_EXT_MESSAGE_TYPE) {
    return { ok: false, error: "Unrecognized message type." };
  }
  if (typeof obj.dataUrl !== "string" || !obj.dataUrl.startsWith("data:image/")) {
    return { ok: false, error: "Capture must be an image data URL." };
  }
  const mimeMatch = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(obj.dataUrl);
  if (!mimeMatch || !ALLOWED_CAPTURE_MIMES.has(mimeMatch[1]!.toLowerCase())) {
    return { ok: false, error: "Only PNG, JPEG, and WebP captures are accepted." };
  }
  const approxBytes = Math.floor((obj.dataUrl.length * 3) / 4);
  if (approxBytes > MAX_EXTENSION_CAPTURE_BYTES) {
    return { ok: false, error: "Capture exceeds 15 MB local limit." };
  }
  const targetToolId =
    typeof obj.targetToolId === "string" && obj.targetToolId.trim()
      ? obj.targetToolId.trim().slice(0, 48)
      : "design-mockup";
  const fileName =
    typeof obj.fileName === "string" && obj.fileName.trim()
      ? obj.fileName.trim().slice(0, 80)
      : "dittoh-tab-capture.png";

  return {
    ok: true,
    payload: {
      type: DITTOH_EXT_MESSAGE_TYPE,
      dataUrl: obj.dataUrl,
      fileName,
      targetToolId,
      sourceUrl:
        typeof obj.sourceUrl === "string"
          ? obj.sourceUrl.slice(0, 240)
          : undefined,
    },
  };
}

export function dataUrlToCaptureFile(
  dataUrl: string,
  fileName: string
): File {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) {
    throw new Error("Malformed base64 data URL.");
  }
  const header = dataUrl.slice(0, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  const mime = mimeMatch ? mimeMatch[1]!.toLowerCase() : "image/png";

  let bytes: Uint8Array;
  if (typeof atob === "function") {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
  } else {
    bytes = new Uint8Array(Buffer.from(b64, "base64"));
  }

  return new File([bytes as BlobPart], fileName, { type: mime });
}

export function stageExtensionCapture(payload: ExtensionCapturePayload): File {
  const file = dataUrlToCaptureFile(payload.dataUrl, payload.fileName);
  stageHandoffFiles([file], {
    sourceToolId: "chrome-extension",
    targetToolId: payload.targetToolId,
  });
  return file;
}
