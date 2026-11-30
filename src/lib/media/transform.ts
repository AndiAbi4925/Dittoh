import type { AspectCropPreset, ImageFramingState } from "@/lib/ascii/types";
import type { DecodedImagePayload } from "@/lib/media/types";

export const DEFAULT_IMAGE_FRAMING: ImageFramingState = {
  rotationDeg: 0,
  flipHorizontal: false,
  aspectCrop: "original",
};

const ASPECT_RATIO_VALUE: Record<Exclude<AspectCropPreset, "original">, number> = {
  "1:1": 1,
  "4:5": 4 / 5,
  "16:9": 16 / 9,
  "9:16": 9 / 16,
};

export function isDefaultFraming(framing: ImageFramingState): boolean {
  return (
    framing.rotationDeg === 0 &&
    !framing.flipHorizontal &&
    framing.aspectCrop === "original"
  );
}

/**
 * Pure RGBA pixel transform applying rotation (90° increments), horizontal flip,
 * and centered aspect-ratio crop without requiring DOM APIs.
 */
export function transformDecodedImage(
  decoded: DecodedImagePayload,
  framing: ImageFramingState
): DecodedImagePayload {
  if (isDefaultFraming(framing)) {
    return decoded;
  }

  let curW = decoded.width;
  let curH = decoded.height;
  let curRgba = decoded.rgba;

  // 1. Rotate & horizontal flip
  if (framing.rotationDeg !== 0 || framing.flipHorizontal) {
    const swapDims = framing.rotationDeg === 90 || framing.rotationDeg === 270;
    const nextW = swapDims ? curH : curW;
    const nextH = swapDims ? curW : curH;
    const out = new Uint8ClampedArray(nextW * nextH * 4);

    for (let y = 0; y < curH; y += 1) {
      for (let x = 0; x < curW; x += 1) {
        let dx: number;
        let dy: number;

        switch (framing.rotationDeg) {
          case 90:
            dx = curH - 1 - y;
            dy = x;
            break;
          case 180:
            dx = curW - 1 - x;
            dy = curH - 1 - y;
            break;
          case 270:
            dx = y;
            dy = curW - 1 - x;
            break;
          default:
            dx = x;
            dy = y;
            break;
        }

        if (framing.flipHorizontal) {
          dx = nextW - 1 - dx;
        }

        const srcIdx = (y * curW + x) * 4;
        const dstIdx = (dy * nextW + dx) * 4;
        out[dstIdx] = curRgba[srcIdx] ?? 0;
        out[dstIdx + 1] = curRgba[srcIdx + 1] ?? 0;
        out[dstIdx + 2] = curRgba[srcIdx + 2] ?? 0;
        out[dstIdx + 3] = curRgba[srcIdx + 3] ?? 255;
      }
    }

    curW = nextW;
    curH = nextH;
    curRgba = out;
  }

  // 2. Centered aspect ratio crop
  if (framing.aspectCrop !== "original") {
    const targetRatio = ASPECT_RATIO_VALUE[framing.aspectCrop];
    const currentRatio = curW / curH;

    let cropW = curW;
    let cropH = curH;
    if (currentRatio > targetRatio) {
      cropW = Math.max(1, Math.round(curH * targetRatio));
    } else if (currentRatio < targetRatio) {
      cropH = Math.max(1, Math.round(curW / targetRatio));
    }

    const offsetX = Math.floor((curW - cropW) / 2);
    const offsetY = Math.floor((curH - cropH) / 2);

    if (cropW !== curW || cropH !== curH) {
      const cropped = new Uint8ClampedArray(cropW * cropH * 4);
      for (let y = 0; y < cropH; y += 1) {
        const srcRowStart = ((offsetY + y) * curW + offsetX) * 4;
        const dstRowStart = y * cropW * 4;
        cropped.set(
          curRgba.subarray(srcRowStart, srcRowStart + cropW * 4),
          dstRowStart
        );
      }
      curW = cropW;
      curH = cropH;
      curRgba = cropped;
    }
  }

  return {
    ...decoded,
    width: curW,
    height: curH,
    rgba: curRgba,
  };
}
