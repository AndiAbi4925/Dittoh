import { hexToRgb } from "@/lib/design/colour-engine";
import { buildDieCutStickerRgba } from "@/lib/image/diecut-outline";
import { parseHexToRgb } from "@/lib/media/colors";
import {
  renderPrintFxRgba,
  type PrintFxMode,
  type PrintFxOptions,
} from "@/lib/media/halftone-engine";

export interface DieCutWasmOptions {
  borderWidthPx: number;
  borderHex: string;
  edgeStrokeHex?: string;
  alphaThreshold?: number;
}

export const PIXEL_WASM_URL = "/wasm/pixel/dittoh_pixel.wasm";
export const EXPECTED_PIXEL_WASM_ABI = 1;
export const MAX_WASM_PIXEL_BYTES = 64 * 1024 * 1024;

interface PixelWasmExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  wasm_abi_version: () => number;
  wasm_alloc: (len: number) => number;
  wasm_dealloc: (ptr: number, len: number) => void;
  render_print_fx_rgba: (
    srcPtr: number,
    outPtr: number,
    width: number,
    height: number,
    mode: number,
    cellSize: number,
    contrast: number,
    ink1Rgb: number,
    ink2Rgb: number,
    paperRgb: number,
    misalignPx: number,
    grainAmount: number,
    cosA: number,
    sinA: number,
    useAngle: number
  ) => void;
  build_diecut_sticker_rgba: (
    srcPtr: number,
    outPtr: number,
    width: number,
    height: number,
    borderWidthPx: number,
    borderRgb: number,
    edgeRgb: number,
    hasEdge: number,
    alphaThreshold: number
  ) => void;
}

const PRINT_FX_MODE_CODE: Record<PrintFxMode, number> = {
  halftone: 0,
  risograph: 1,
  "bayer-dither": 2,
  atkinson: 3,
  stipple: 4,
};

function packRgb(r: number, g: number, b: number): number {
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
}

function isValidExports(exports: WebAssembly.Exports): exports is PixelWasmExports {
  return (
    exports.memory instanceof WebAssembly.Memory &&
    typeof exports.wasm_abi_version === "function" &&
    typeof exports.wasm_alloc === "function" &&
    typeof exports.wasm_dealloc === "function" &&
    typeof exports.render_print_fx_rgba === "function" &&
    typeof exports.build_diecut_sticker_rgba === "function"
  );
}

function toArrayBuffer(bytes: ArrayBuffer | Uint8Array): ArrayBuffer {
  if (bytes instanceof ArrayBuffer) {
    return bytes;
  }
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return bytes.buffer;
  }
  return bytes.slice().buffer;
}

export class PixelWasmEngine {
  private readonly exports: PixelWasmExports;
  private bufferCap = 0;
  private srcPtr = 0;
  private outPtr = 0;
  private disposed = false;

  private constructor(exports: PixelWasmExports) {
    this.exports = exports;
  }

  public static async fromBytes(
    bytes: ArrayBuffer | Uint8Array
  ): Promise<PixelWasmEngine> {
    const { instance } = await WebAssembly.instantiate(toArrayBuffer(bytes), {});
    if (!isValidExports(instance.exports)) {
      throw new Error("Invalid dittoh_pixel.wasm export table.");
    }
    const abi = instance.exports.wasm_abi_version();
    if (abi !== EXPECTED_PIXEL_WASM_ABI) {
      throw new Error(
        `Unexpected dittoh_pixel.wasm ABI version ${abi} (expected ${EXPECTED_PIXEL_WASM_ABI}).`
      );
    }
    return new PixelWasmEngine(instance.exports);
  }

  public static async fromUrl(
    url: string = PIXEL_WASM_URL
  ): Promise<PixelWasmEngine> {
    if (typeof fetch !== "function" || typeof WebAssembly === "undefined") {
      throw new Error("WebAssembly streaming fetch is unavailable in this environment.");
    }

    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url} (HTTP ${response.status}).`);
    }

    let instance: WebAssembly.Instance;
    if (
      typeof WebAssembly.instantiateStreaming === "function" &&
      (response.headers.get("content-type") ?? "").includes("application/wasm")
    ) {
      const instantiated = await WebAssembly.instantiateStreaming(response, {});
      instance = instantiated.instance;
    } else {
      const bytes = await response.arrayBuffer();
      const instantiated = await WebAssembly.instantiate(bytes, {});
      instance = instantiated.instance;
    }

    if (!isValidExports(instance.exports)) {
      throw new Error("Invalid dittoh_pixel.wasm export table.");
    }
    const abi = instance.exports.wasm_abi_version();
    if (abi !== EXPECTED_PIXEL_WASM_ABI) {
      throw new Error(
        `Unexpected dittoh_pixel.wasm ABI version ${abi} (expected ${EXPECTED_PIXEL_WASM_ABI}).`
      );
    }
    return new PixelWasmEngine(instance.exports);
  }

  private ensureScratchBuffers(byteLen: number): boolean {
    if (
      this.disposed ||
      byteLen <= 0 ||
      byteLen > MAX_WASM_PIXEL_BYTES
    ) {
      return false;
    }
    if (byteLen <= this.bufferCap && this.srcPtr !== 0 && this.outPtr !== 0) {
      return true;
    }
    this.releaseScratchBuffers();
    const nextSrc = this.exports.wasm_alloc(byteLen);
    if (nextSrc === 0) {
      return false;
    }
    const nextOut = this.exports.wasm_alloc(byteLen);
    if (nextOut === 0) {
      this.exports.wasm_dealloc(nextSrc, byteLen);
      return false;
    }
    this.srcPtr = nextSrc;
    this.outPtr = nextOut;
    this.bufferCap = byteLen;
    return true;
  }

  private releaseScratchBuffers(): void {
    if (this.srcPtr !== 0 && this.bufferCap > 0) {
      this.exports.wasm_dealloc(this.srcPtr, this.bufferCap);
    }
    if (this.outPtr !== 0 && this.bufferCap > 0) {
      this.exports.wasm_dealloc(this.outPtr, this.bufferCap);
    }
    this.srcPtr = 0;
    this.outPtr = 0;
    this.bufferCap = 0;
  }

  public renderPrintFx(
    sourceRgba: Uint8ClampedArray,
    width: number,
    height: number,
    options: PrintFxOptions
  ): Uint8ClampedArray {
    const safeW = Math.floor(width);
    const safeH = Math.floor(height);
    const byteLen = safeW * safeH * 4;

    if (
      this.disposed ||
      safeW <= 0 ||
      safeH <= 0 ||
      !Number.isSafeInteger(byteLen) ||
      sourceRgba.length < byteLen ||
      !this.ensureScratchBuffers(byteLen)
    ) {
      return renderPrintFxRgba(sourceRgba, width, height, options);
    }

    const srcView = new Uint8Array(
      this.exports.memory.buffer,
      this.srcPtr,
      byteLen
    );
    srcView.set(sourceRgba.subarray(0, byteLen));

    const ink1 = hexToRgb(options.inkPrimaryHex);
    const ink2 = hexToRgb(options.inkSecondaryHex);
    const paper = hexToRgb(options.paperHex);
    const angleDeg = options.dotAngleDeg ?? 0;
    const useAngle = options.mode === "halftone" && angleDeg !== 0;
    const rad = useAngle ? (angleDeg * Math.PI) / 180 : 0;

    this.exports.render_print_fx_rgba(
      this.srcPtr,
      this.outPtr,
      safeW,
      safeH,
      PRINT_FX_MODE_CODE[options.mode],
      options.cellSize,
      options.contrast,
      packRgb(ink1.r, ink1.g, ink1.b),
      packRgb(ink2.r, ink2.g, ink2.b),
      packRgb(paper.r, paper.g, paper.b),
      options.misalignPx,
      options.grainAmount,
      useAngle ? Math.cos(rad) : 1,
      useAngle ? Math.sin(rad) : 0,
      useAngle ? 1 : 0
    );

    const outCopy = new Uint8ClampedArray(byteLen);
    outCopy.set(
      new Uint8Array(this.exports.memory.buffer, this.outPtr, byteLen)
    );
    return outCopy;
  }

  public buildDieCutSticker(
    sourceRgba: Uint8ClampedArray,
    width: number,
    height: number,
    options: DieCutWasmOptions
  ): Uint8ClampedArray {
    const safeW = Math.floor(width);
    const safeH = Math.floor(height);
    const byteLen = safeW * safeH * 4;

    if (
      this.disposed ||
      safeW <= 0 ||
      safeH <= 0 ||
      !Number.isSafeInteger(byteLen) ||
      sourceRgba.length < byteLen ||
      !this.ensureScratchBuffers(byteLen)
    ) {
      return buildDieCutStickerRgba(sourceRgba, width, height, options);
    }

    const srcView = new Uint8Array(
      this.exports.memory.buffer,
      this.srcPtr,
      byteLen
    );
    srcView.set(sourceRgba.subarray(0, byteLen));

    const borderRgb = parseHexToRgb(options.borderHex) ?? {
      r: 251,
      g: 248,
      b: 243,
      a: 255,
    };
    const edgeRgb = options.edgeStrokeHex
      ? parseHexToRgb(options.edgeStrokeHex)
      : null;

    this.exports.build_diecut_sticker_rgba(
      this.srcPtr,
      this.outPtr,
      safeW,
      safeH,
      options.borderWidthPx,
      packRgb(borderRgb.r, borderRgb.g, borderRgb.b),
      edgeRgb ? packRgb(edgeRgb.r, edgeRgb.g, edgeRgb.b) : 0,
      edgeRgb ? 1 : 0,
      Math.max(0, Math.min(255, Math.round(options.alphaThreshold ?? 32)))
    );

    const outCopy = new Uint8ClampedArray(byteLen);
    outCopy.set(
      new Uint8Array(this.exports.memory.buffer, this.outPtr, byteLen)
    );
    return outCopy;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.releaseScratchBuffers();
    this.disposed = true;
  }
}

let sharedEnginePromise: Promise<PixelWasmEngine | null> | null = null;

/**
 * Lazily loads the shared Rust/WASM pixel engine singleton.
 * Returns null if WebAssembly or fetch is unavailable so callers fall back to pure TypeScript.
 */
export function getSharedPixelWasmEngine(
  url: string = PIXEL_WASM_URL
): Promise<PixelWasmEngine | null> {
  if (!sharedEnginePromise) {
    sharedEnginePromise = PixelWasmEngine.fromUrl(url).catch(() => null);
  }
  return sharedEnginePromise;
}

export function resetSharedPixelWasmEngineForTest(): void {
  sharedEnginePromise = null;
}
