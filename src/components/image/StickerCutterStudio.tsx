"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { StickerControls } from "@/components/image/StickerControls";
import { renderStickerToCanvas } from "@/lib/image/sticker-renderer";
import {
  DEFAULT_STICKER_CONFIG,
  sanitizeStickerConfig,
  type StickerConfig,
} from "@/lib/image/sticker-types";
import { createDemoStickerCanvas } from "@/lib/media/sample-canvas";

export function StickerCutterStudio() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [config, setConfig] = useState<StickerConfig>(DEFAULT_STICKER_CONFIG);
  const [sourceName, setSourceName] = useState<string>("dittoh-op1-sticker.png");
  const [sourceEpoch, setSourceEpoch] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Loaded OP-1 starter sticker. Drop any photo or PNG to cut your own."
  );

  const patchConfig = useCallback((partial: Partial<StickerConfig>) => {
    setConfig((prev) => sanitizeStickerConfig({ ...prev, ...partial }));
  }, []);

  const resetToStarter = useCallback(() => {
    sourceCanvasRef.current = createDemoStickerCanvas(680);
    setSourceName("dittoh-op1-sticker.png");
    setSourceEpoch((prev) => prev + 1);
    setStatusMessage(
      "Loaded OP-1 starter sticker. Drop any photo or PNG to cut your own."
    );
  }, []);

  // Zero-blank-canvas starter render on first mount
  useEffect(() => {
    if (!sourceCanvasRef.current) {
      resetToStarter();
    }
  }, [resetToStarter]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const source = sourceCanvasRef.current;
    if (!canvas || !source) {
      return;
    }
    renderStickerToCanvas(canvas, source, config, {
      includeBackdrop: true,
      outputSizePx: 880,
    });
  }, [config, sourceEpoch]);

  return (
    <StudioShell
      toolId="image-sticker"
      sectionLabel="Image & Cutout"
      sectionHref="/tools#image"
      title="Sticker & Stamp Cutter Lab"
      description="Wrap any cutout or photo in smooth anti-aliased vinyl borders, perforated stamp teeth, holographic foil, and peel lift without uploading a byte."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <StickerControls config={config} onPatch={patchConfig} />
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                {sourceName}
              </span>
              <span className="font-mono text-[10.5px] text-[var(--quiet-ink)]">
                {config.mode.toUpperCase()} · {config.finish.toUpperCase()}
              </span>
            </div>

            <div className="relative mx-auto flex aspect-square max-w-[560px] items-center justify-center overflow-hidden rounded-[10px] border border-[var(--rule)]">
              <canvas
                ref={previewCanvasRef}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="mt-3 text-center font-mono text-[11px] text-[var(--muted-ink)]">
              {statusMessage}
            </p>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
