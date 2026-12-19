import { convertRgbaToAsciiGrid } from "@/lib/ascii/engine";
import type { AsciiConversionSettings, AsciiGridResult } from "@/lib/ascii/types";
import type {
  AsciiWorkerRequest,
  AsciiWorkerResponse,
} from "@/workers/ascii-render.worker";

interface PendingRequest {
  resolve: (grid: AsciiGridResult) => void;
  reject: (err: Error) => void;
  fallback: () => AsciiGridResult;
}

export class AsciiWorkerClient {
  private worker: Worker | null = null;
  private workerUnavailable = false;
  private nextId = 1;
  private pending = new Map<number, PendingRequest>();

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
        new URL("../../workers/ascii-render.worker.ts", import.meta.url),
        { type: "module" }
      );
    } catch {
      this.workerUnavailable = true;
      return null;
    }

    worker.onmessage = (event: MessageEvent<AsciiWorkerResponse>) => {
      const payload = event.data;
      const entry = this.pending.get(payload.id);
      if (!entry) {
        return;
      }
      this.pending.delete(payload.id);

      if (!payload.ok) {
        entry.reject(new Error(payload.error));
        return;
      }

      entry.resolve({
        columns: payload.columns,
        rows: payload.rows,
        lines: payload.lines,
        cellRgba: new Uint8ClampedArray(payload.cellRgbaBuffer),
        backgroundColorHex: payload.backgroundColorHex,
        defaultForegroundHex: payload.defaultForegroundHex,
        renderMs: payload.renderMs,
        autoContrastBackgroundApplied: payload.autoContrastBackgroundApplied,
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
        } catch (fallbackErr) {
          entry.reject(
            fallbackErr instanceof Error
              ? fallbackErr
              : new Error("ASCII render failed.")
          );
        }
      }
    };

    this.worker = worker;
    return worker;
  }

  public async render(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    settings: AsciiConversionSettings
  ): Promise<AsciiGridResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return convertRgbaToAsciiGrid(rgba, width, height, settings);
    }

    const id = this.nextId++;
    const rgbaCopy = rgba.slice();
    const request: AsciiWorkerRequest = {
      id,
      rgbaBuffer: rgbaCopy.buffer,
      width,
      height,
      settings,
    };

    return new Promise<AsciiGridResult>((resolve, reject) => {
      this.pending.set(id, {
        resolve,
        reject,
        fallback: () => convertRgbaToAsciiGrid(rgba, width, height, settings),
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
      entry.reject(new Error("ASCII worker disposed."));
    }
    this.pending.clear();
  }
}
