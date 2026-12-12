"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { BackgroundRemovalPanel } from "@/components/studio/BackgroundRemovalPanel";
import {
  DEFAULT_ENABLED_RAW_FORMATS,
  DEFAULT_MAX_IMAGE_SIZE_MB,
} from "@/lib/constants";
import { compositeRgbaBackground } from "@/lib/media/colors";
import { LocalWorkerProcessor } from "@/lib/media/local-processor";
import type {
  BackgroundFillOption,
  BackgroundRemovalResult,
  DecodedImagePayload,
} from "@/lib/media/types";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

const INITIAL_FILL: BackgroundFillOption = {
  mode: "transparent",
  customHex: "#ffffff",
};

export function BackgroundRemoverStudio() {
  const processorRef = useRef<LocalWorkerProcessor | null>(null);
  const [sourceName, setSourceName] = useState("dittoh-cutout.png");
  const [decoded, setDecoded] = useState<DecodedImagePayload | null>(null);
  const [cutout, setCutout] = useState<BackgroundRemovalResult | null>(null);
  const [useCutout, setUseCutout] = useState(true);
  const [fill, setFill] = useState<BackgroundFillOption>(INITIAL_FILL);
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<"png" | "webp" | "jpeg">("png");
  const [lastFile, setLastFile] = useState<File | null>(null);

  const getProcessor = () => {
    if (!processorRef.current) {
      processorRef.current = new LocalWorkerProcessor();
    }
    return processorRef.current;
  };

  useEffect(() => {
    return () => {
      processorRef.current?.dispose();
      processorRef.current = null;
    };
  }, []);

  const loadImageFile = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setIsBusy(true);
    setError(null);
    setCutout(null);
    setLastFile(null);
    setSourceName(first.name);

    try {
      const processor = getProcessor();
      const payload = await processor.decodeFile(
        first,
        {
          maxImageSizeMb: DEFAULT_MAX_IMAGE_SIZE_MB,
          enabledRawFormats: DEFAULT_ENABLED_RAW_FORMATS,
        },
        {
          onProgress: (p) => setStatusMessage(p.message),
        }
      );
      setDecoded(payload);
      setStatusMessage(
        `Loaded ${payload.width}x${payload.height}. Click Remove Background with AI or paint manually.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not decode this image."
      );
    } finally {
      setIsBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("image-bg-remove");
      if (active && staged.length > 0) {
        await loadImageFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRunCutout = async () => {
    if (!decoded) return;
    setIsBusy(true);
    setError(null);
    try {
      const processor = getProcessor();
      const result = await processor.removeBackground(decoded, {
        onProgress: (p) => setStatusMessage(p.message),
      });
      setCutout(result);
      setUseCutout(true);
      setStatusMessage(
        `AI cutout ready (${result.inferenceMs} ms). Refine edges with the brush or export below.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Background removal failed."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleExport = async () => {
    if (!decoded) return;
    const rgba =
      cutout && useCutout
        ? compositeRgbaBackground(cutout.foregroundRgba, fill)
        : decoded.rgba;

    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (exportFormat === "jpeg") {
      ctx.fillStyle = fill.mode === "transparent" ? "#ffffff" : fill.customHex || "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const imgData = new ImageData(
      new Uint8ClampedArray(rgba),
      decoded.width,
      decoded.height
    );
    ctx.putImageData(imgData, 0, 0);

    const mime =
      exportFormat === "png"
        ? "image/png"
        : exportFormat === "webp"
          ? "image/webp"
          : "image/jpeg";
    const ext = exportFormat === "jpeg" ? "jpg" : exportFormat;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, exportFormat === "png" ? undefined : 0.92)
    );
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) return;

    const outName = `${sanitizePdfStem(sourceName, "dittoh")}-cutout.${ext}`;
    triggerBlobDownload(blob, outName);
    setLastFile(new File([blob], outName, { type: mime }));
  };

  const handoffTargets = [
    "image-sticker",
    "image-compress",
    "pdf-from-image",
    "ascii-photo",
  ]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="image-bg-remove"
      sectionLabel="Image Studio"
      sectionHref="/tools"
      title="AI Background Remover"
      description="Remove photo backgrounds locally using self-hosted U-2-Net ONNX AI, refine with manual brush and magic wand, and export transparent PNG or WebP."
    >
      <div className="space-y-6">
        <PdfDropzone
          accept="image/png,image/jpeg,image/webp,image/heic,.dng,.cr2,.nef,.arw"
          label={
            decoded
              ? `Loaded: ${sourceName} (${decoded.width}x${decoded.height})`
              : "Drop a photo (PNG, JPG, WebP, HEIC, or Camera RAW)"
          }
          hint="Runs locally on your device via ONNX Runtime Web - zero uploads"
          buttonLabel={decoded ? "Replace Photo" : "Choose Photo"}
          onFiles={(files) => void loadImageFile(files)}
        />

        {statusMessage && (
          <div className="rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-4 py-2.5 font-mono text-xs text-[#000000]">
            {statusMessage}
          </div>
        )}

        {error && (
          <p className="border border-[#d71921] bg-[#f4f4f4] p-3 font-mono text-xs text-[#d71921]">
            {error}
          </p>
        )}

        {decoded && (
          <div className="space-y-6">
            <BackgroundRemovalPanel
              decoded={decoded}
              cutout={cutout}
              useCutout={useCutout}
              fill={fill}
              isBusy={isBusy}
              onRunCutout={() => void handleRunCutout()}
              onApplyManualCutout={(next) => {
                setCutout(next);
                setUseCutout(true);
              }}
              onToggleUseCutout={setUseCutout}
              onChangeFill={setFill}
              onResetCutout={() => {
                setCutout(null);
                setUseCutout(false);
              }}
            />

            <div className="flex flex-col justify-between gap-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-[#000000]">
                  Export format:
                </span>
                {(["png", "webp", "jpeg"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`dittoh-btn border px-2.5 py-1.5 font-mono text-xs uppercase ${
                      exportFormat === fmt
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {fmt === "jpeg" ? "JPG" : fmt}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleExport()}
                className="dittoh-btn border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                Download Cutout ({exportFormat.toUpperCase()})
              </button>
            </div>

            {lastFile && (
              <div className="space-y-3">
                <p className="font-mono text-xs text-[#000000]">
                  Saved {lastFile.name} ({formatBytes(lastFile.size)})
                </p>
                <HandoffBar
                  files={[lastFile]}
                  sourceToolId="image-bg-remove"
                  targets={handoffTargets}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
