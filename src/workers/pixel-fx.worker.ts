import { buildDieCutStickerRgba } from "@/lib/image/diecut-outline";
import {
  renderPrintFxRgba,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import {
  getSharedPixelWasmEngine,
  type DieCutWasmOptions,
} from "@/lib/wasm/pixel-engine";

export type PixelWorkerBackend = "wasm" | "js";

export interface PixelPrintFxRequest {
  id: number;
  kind: "print-fx";
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
  options: PrintFxOptions;
}

export interface PixelDieCutRequest {
  id: number;
  kind: "diecut";
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
  options: DieCutWasmOptions;
}

export type PixelWorkerRequest = PixelPrintFxRequest | PixelDieCutRequest;

export type PixelWorkerResponse =
  | {
      id: number;
      ok: true;
      rgbaBuffer: ArrayBuffer;
      backend: PixelWorkerBackend;
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

interface WorkerScopeLike {
  onmessage: ((event: MessageEvent<PixelWorkerRequest>) => void) | null;
  postMessage: (
    message: PixelWorkerResponse,
    transfer?: Transferable[]
  ) => void;
}

const workerScope = globalThis as unknown as WorkerScopeLike;

function toOwnedBuffer(bytes: Uint8ClampedArray): ArrayBuffer {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return bytes.buffer;
  }
  return bytes.slice().buffer;
}

workerScope.onmessage = async (event: MessageEvent<PixelWorkerRequest>) => {
  const req = event.data;

  try {
    const engine = await getSharedPixelWasmEngine();
    const src = new Uint8ClampedArray(req.rgbaBuffer);

    let out: Uint8ClampedArray;
    let backend: PixelWorkerBackend;

    if (req.kind === "diecut") {
      if (engine) {
        out = engine.buildDieCutSticker(src, req.width, req.height, req.options);
        backend = "wasm";
      } else {
        out = buildDieCutStickerRgba(src, req.width, req.height, req.options);
        backend = "js";
      }
    } else if (engine) {
      out = engine.renderPrintFx(src, req.width, req.height, req.options);
      backend = "wasm";
    } else {
      out = renderPrintFxRgba(src, req.width, req.height, req.options);
      backend = "js";
    }

    const ownedOut = toOwnedBuffer(out);
    workerScope.postMessage(
      {
        id: req.id,
        ok: true,
        rgbaBuffer: ownedOut,
        backend,
      },
      [ownedOut]
    );
  } catch (err) {
    workerScope.postMessage({
      id: req.id,
      ok: false,
      error:
        err instanceof Error ? err.message : "Pixel FX worker execution failed.",
    });
  }
};
