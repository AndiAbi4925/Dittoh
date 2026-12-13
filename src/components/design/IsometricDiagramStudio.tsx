"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { IsoInteractiveStage } from "@/components/design/IsoInteractiveStage";
import { IsoPartsEditor } from "@/components/design/IsoPartsEditor";
import { IsoStyleControls } from "@/components/design/IsoStyleControls";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  recordIsoExplodeWebm,
  renderIsoSvgToCanvas,
} from "@/lib/design/iso-canvas-export";
import {
  applyIsoPreset,
  DEFAULT_ISO_SCENE,
  getIsoPresetById,
  resolveInitialIsoPreset,
  toIsoVisualRailItems,
} from "@/lib/design/iso-presets";
import {
  sanitizeIsoSceneConfig,
  type IsoSceneConfig,
} from "@/lib/design/iso-scene-types";
import { renderIsoSceneToSvg } from "@/lib/design/iso-svg-export";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
} from "@/lib/media/canvas-export";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

export function IsometricDiagramStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialIsoPreset(searchParams.get("preset")),
    [searchParams]
  );

  const [config, setConfig] = useState<IsoSceneConfig>(() =>
    applyIsoPreset(initialPreset)
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [selectedPartId, setSelectedPartId] = useState<string | null>(
    initialPreset.scene.parts[0]?.id ?? null
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("4K");
  const [isExporting, setIsExporting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [handoffFiles, setHandoffFiles] = useState<File[]>([]);
  const [statusMessage, setStatusMessage] = useState(
    "Ready. Drag the plate to orbit, adjust OP-1 dials, or export crisp Vector SVG, 4K PNG, and WebM."
  );

  const presetItems = useMemo(() => toIsoVisualRailItems(), []);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return ["design-mockup", "image-halftone", "image-sticker", "pdf-from-image"]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const patchConfig = useCallback((partial: Partial<IsoSceneConfig>) => {
    setConfig((prev) =>
      sanitizeIsoSceneConfig({ ...prev, ...partial }, DEFAULT_ISO_SCENE)
    );
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getIsoPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    const next = applyIsoPreset(preset);
    setConfig(next);
    setSelectedPartId(next.parts[0]?.id ?? null);
    setStatusMessage(`Loaded ${preset.label} starter assembly.`);
  }, []);

  const handleOrbitDelta = useCallback((dAz: number, dEl: number) => {
    setConfig((prev) =>
      sanitizeIsoSceneConfig(
        {
          ...prev,
          azimuth: prev.azimuth + dAz,
          elevation: prev.elevation + dEl,
        },
        DEFAULT_ISO_SCENE
      )
    );
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setIsAnimating((prev) => !prev);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleDownloadSvg = useCallback(() => {
    const svg = renderIsoSceneToSvg(config);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const stem = sanitizePdfStem(config.title || "dittoh-isometric");
    const name = `${stem}.svg`;
    triggerBlobDownload(blob, name);
    setStatusMessage(`Saved standalone Vector SVG (${formatBytes(blob.size)}).`);
  }, [config]);

  const handleDownloadPng = useCallback(async () => {
    setIsExporting(true);
    const out = document.createElement("canvas");
    try {
      await renderIsoSvgToCanvas(out, config, { quality: exportQuality });
      const blob = await canvasToPngBlob(out, exportQuality);
      if (!blob) return;
      const stem = sanitizePdfStem(config.title || "dittoh-isometric");
      const name = `${stem}-${exportQuality.toLowerCase()}.png`;
      triggerBlobDownload(blob, name);
      setHandoffFiles([new File([blob], name, { type: "image/png" })]);
      setStatusMessage(`Saved ${exportQuality} plate PNG (${formatBytes(blob.size)}).`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not export PNG."
      );
    } finally {
      out.width = 0;
      out.height = 0;
      setIsExporting(false);
    }
  }, [config, exportQuality]);

  const handleCopyPng = useCallback(async () => {
    const out = document.createElement("canvas");
    try {
      await renderIsoSvgToCanvas(out, config, { quality: "2K" });
      const ok = await copyCanvasToClipboard(out);
      if (ok) {
        setCopiedPng(true);
        setStatusMessage("Copied isometric plate PNG to clipboard.");
        window.setTimeout(() => setCopiedPng(false), 1800);
      } else {
        setStatusMessage("Clipboard image write unavailable in this browser.");
      }
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }, [config]);

  const handleRecordWebm = useCallback(async () => {
    if (isRecording) return;
    setIsRecording(true);
    setIsAnimating(false);
    setStatusMessage("Recording 2.4s exploded isometric loop (WebM)...");
    try {
      const blob = await recordIsoExplodeWebm(config, 2400, 24);
      const stem = sanitizePdfStem(config.title || "dittoh-isometric");
      const name = `${stem}-explode.webm`;
      triggerBlobDownload(blob, name);
      setHandoffFiles([new File([blob], name, { type: blob.type })]);
      setStatusMessage(`Saved explode animation WebM (${formatBytes(blob.size)}).`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record WebM loop."
      );
    } finally {
      setIsRecording(false);
    }
  }, [config, isRecording]);

  return (
    <StudioShell
      toolId="design-isometric"
      sectionLabel="Design & Print"
      sectionHref="/tools#design"
      title="Isometric Diagram & Exploded Plate Lab"
      description="Build crisp Anatomy-style technical illustrations, exploded architecture stacks, and hardware plates with 4-tone shading, OP-1 camera dials, and Vector SVG, 4K PNG, or WebM export locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Starter Assemblies"
            presets={presetItems}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
          />

          <Op1EncoderStrip
            heading="Camera & Explode"
            dials={[
              {
                label: "AZIM",
                value: config.azimuth,
                min: 15,
                max: 75,
                step: 1,
                defaultValue: 44,
                unit: "deg",
                channel: "orange",
                onChange: (v) => patchConfig({ azimuth: v }),
              },
              {
                label: "ELEV",
                value: config.elevation,
                min: 16,
                max: 48,
                step: 1,
                defaultValue: 29,
                unit: "deg",
                channel: "blue",
                onChange: (v) => patchConfig({ elevation: v }),
              },
              {
                label: "EXPL",
                value: config.explodePct,
                min: 0,
                max: 100,
                step: 2,
                defaultValue: 36,
                unit: "%",
                channel: "green",
                onChange: (v) => patchConfig({ explodePct: v }),
              },
              {
                label: "ZOOM",
                value: config.scalePct,
                min: 75,
                max: 130,
                step: 5,
                defaultValue: 100,
                unit: "%",
                channel: "ochre",
                onChange: (v) => patchConfig({ scalePct: v }),
              },
            ]}
          />

          <IsoPartsEditor
            config={config}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            onChangeConfig={(next) =>
              setConfig(sanitizeIsoSceneConfig(next, DEFAULT_ISO_SCENE))
            }
          />

          <IsoStyleControls config={config} onPatch={patchConfig} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AnimateReplayPill
              playing={isAnimating}
              onToggle={() => setIsAnimating((prev) => !prev)}
              idleLabel="Explode Loop · Space"
              playingLabel="Exploding..."
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Export Vector SVG
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => void handleRecordWebm()}
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
              >
                {isRecording ? "Recording..." : "Record Explode WebM"}
              </button>
            </div>
          </div>

          <IsoInteractiveStage
            config={config}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            onOrbitDelta={handleOrbitDelta}
            isAnimating={isAnimating}
          />

          <div className="flex flex-col items-center gap-3 pt-1">
            <BottomExportDock
              primaryLabel={`Download ${exportQuality} PNG`}
              onDownload={handleDownloadPng}
              downloading={isExporting}
              onCopy={handleCopyPng}
              copied={copiedPng}
              copyLabel="Copy PNG"
              quality={exportQuality}
              onQualityChange={setExportQuality}
              showQualitySwitch
              sourceToolId="design-isometric"
              handoffFiles={handoffFiles}
              handoffTargets={handoffTargets}
            />
            <p
              role="status"
              className="text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
            >
              {statusMessage}
            </p>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
