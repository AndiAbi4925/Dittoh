import { buildDieCutStickerRgba } from "@/lib/image/diecut-outline";
import {
  renderPrintFxRgba,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";
import type { DieCutWasmOptions } from "@/lib/wasm/pixel-engine";
import type {
  PixelWorkerBackend,
  PixelWorkerRequest,
  PixelWorkerResponse,
} from "@/workers/pixel-fx.worker";

export interface PixelRenderResult {
  rgba: Uint8ClampedArray;
  backend: PixelWorkerBackend;
}

interface PendingJob {
  resolve: (result: PixelRenderResult) => void;
  reject: (err: Error) => void;
  fallback: () => PixelRenderResult;
}

/**
 * Off-main-thread Web Worker client backed by Rust/WASM (`dittoh_pixel.wasm`),
 * with transparent pure-TypeScript fallback if Workers or WASM are unavailable.
 */
export class PixelWorkerClient {
  private worker: Worker | null = null;
  private workerUnavailable = false;
  private nextId = 1;
  private pending = new Map<number, PendingJob>();

  private ensureWorker(): Worker | null {
    if (typeof Worker === "undefined" || this.workerUnavailable) {
      return null;
    }
    if (this.worker) {
      return this.worker;
    }

    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../../workers/pixel-fx.worker.ts", import.meta.url),
        { type: "module" }
      );
    } catch {
      this.workerUnavailable = true;
      return null;
    }

    worker.onmessage = (event: MessageEvent<PixelWorkerResponse>) => {
      const payload = event.data;
      const entry = this.pending.get(payload.id);
      if (!entry) {
        return;
      }
      this.pending.delete(payload.id);

      if (!payload.ok) {
        try {
          entry.resolve(entry.fallback());
        } catch (err) {
          entry.reject(
            err instanceof Error ? err : new Error(payload.error)
          );
        }
        return;
      }

      entry.resolve({
        rgba: new Uint8ClampedArray(payload.rgbaBuffer),
        backend: payload.backend,
      });
    };

    worker.onerror = () => {
      this.workerUnavailable = true;
      const queued = Array.from(this.pending.values());
      this.pending.clear();
      if (this.worker) {
        this.worker.terminate();
        this.worker = null;
      }
      for (const entry of queued) {
        try {
          entry.resolve(entry.fallback());
        } catch (err) {
          entry.reject(
            err instanceof Error ? err : new Error("Pixel worker fallback failed.")
          );
        }
      }
    };

    this.worker = worker;
    return worker;
  }

  public async renderPrintFx(
    sourceRgba: Uint8ClampedArray,
    width: number,
    height: number,
    options: PrintFxOptions
  ): Promise<PixelRenderResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return {
        rgba: renderPrintFxRgba(sourceRgba, width, height, options),
        backend: "js",
      };
    }

    const id = this.nextId++;
    const copy = sourceRgba.slice();
    const request: PixelWorkerRequest = {
      id,
      kind: "print-fx",
      rgbaBuffer: copy.buffer,
      width,
      height,
      options,
    };

    return new Promise<PixelRenderResult>((resolve, reject) => {
      this.pending.set(id, {
        resolve,
        reject,
        fallback: () => ({
          rgba: renderPrintFxRgba(sourceRgba, width, height, options),
          backend: "js",
        }),
      });
      worker.postMessage(request, [request.rgbaBuffer]);
    });
  }

  public async buildDieCutSticker(
    sourceRgba: Uint8ClampedArray,
    width: number,
    height: number,
    options: DieCutWasmOptions
  ): Promise<PixelRenderResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return {
        rgba: buildDieCutStickerRgba(sourceRgba, width, height, options),
        backend: "js",
      };
    }

    const id = this.nextId++;
    const copy = sourceRgba.slice();
    const request: PixelWorkerRequest = {
      id,
      kind: "diecut",
      rgbaBuffer: copy.buffer,
      width,
      height,
      options,
    };

    return new Promise<PixelRenderResult>((resolve, reject) => {
      this.pending.set(id, {
        resolve,
        reject,
        fallback: () => ({
          rgba: buildDieCutStickerRgba(sourceRgba, width, height, options),
          backend: "js",
        }),
      });
      worker.postMessage(request, [request.rgbaBuffer]);
    });
  }

  public dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const entry of this.pending.values()) {
      entry.reject(new Error("Pixel worker disposed."));
    }
    this.pending.clear();
  }
}
