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
import { RecipeShareControl } from "@/components/studio/RecipeShareControl";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import { readRecipeFromWindowHash } from "@/lib/tools/recipe-browser";
import {
  canvasToSpecSheetPngBytes,
  downloadSpecSheetPdf,
} from "@/lib/export/spec-sheet-canvas";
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
  const [isPressingPdf, setIsPressingPdf] = useState(false);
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

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const res = readRecipeFromWindowHash<Partial<IsoSceneConfig>>("design-isometric");
      if (res && res.ok) {
        const next = sanitizeIsoSceneConfig(res.recipe.payload, DEFAULT_ISO_SCENE);
        setConfig(next);
        setSelectedPartId(next.parts[0]?.id ?? null);
        setStatusMessage(`Hydrated shared recipe "${res.recipe.label}" locally.`);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleDownloadSvg = useCallback(() => {
    const svg = renderIsoSceneToSvg(config);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const stem = sanitizePdfStem(config.title || "dittoh-isometric");
    const name = `${stem}.svg`;
    triggerBlobDownload(blob, name);
    setStatusMessage(`Saved standalone Vector SVG (${formatBytes(blob.size)}).`);
  }, [config]);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    const out = document.createElement("canvas");
    try {
      await renderIsoSvgToCanvas(out, config, { quality: "2K" });
      const blob = await canvasToPngBlob(out, "2K");
      if (!blob) return [];
      const stem = sanitizePdfStem(config.title || "dittoh-isometric");
      return [new File([blob], `${stem}-2k.png`, { type: "image/png" })];
    } finally {
      out.width = 0;
      out.height = 0;
    }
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

  const handleExportSpecPdf = useCallback(
    async (prefs: SpecSheetExportSelection) => {
      setIsPressingPdf(true);
      const out = document.createElement("canvas");
      try {
        await renderIsoSvgToCanvas(out, config, { quality: "2K" });
        const pngBytes = await canvasToSpecSheetPngBytes(out);
        const bytes = await downloadSpecSheetPdf(
          {
            ...prefs,
            plateCode: config.fig || "FIG 01",
            studioName: "Isometric Diagram & Exploded Plate Lab",
            title: config.title || "Exploded Isometric Assembly",
            subtitle: `${config.parts.length} parts | Azimuth ${config.azimuth} deg | Elevation ${config.elevation} deg | Explode ${config.explodePct}%`,
            pngBytes,
            meta: [
              { label: "Projection", value: `Az ${config.azimuth} deg / El ${config.elevation} deg` },
              { label: "Explode State", value: `${config.explodePct}% separation` },
              { label: "Parts Count", value: `${config.parts.length} isometric primitives` },
              { label: "Canvas Scale", value: `${config.scalePct}% framing` },
              { label: "Color Theme", value: config.theme.toUpperCase() },
              { label: "Local Engine", value: "Pure SVG Math (0 KB uploaded)" },
            ],
            swatches: [
              { label: "Paper", hex: "#f7f2ea" },
              { label: "Ink", hex: "#1f1a14" },
              { label: "Signal", hex: "#d65530" },
              { label: "Cobalt", hex: "#2b7cd3" },
              { label: "Mint", hex: "#2d7a4f" },
            ],
          },
          config.title || "dittoh-isometric"
        );
        setStatusMessage(
          `Saved ${prefs.paper.toUpperCase()} ${prefs.orientation} editorial spec sheet PDF (${formatBytes(bytes)}).`
        );
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Could not generate Spec Sheet PDF."
        );
      } finally {
        out.width = 0;
        out.height = 0;
        setIsPressingPdf(false);
      }
    },
    [config]
  );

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
          <StudioPlateFrame
            plateCode={`CH 03 · ${config.fig || "FIG 01"}`}
            title="Isometric Drafting Stage"
            channel="green"
            hint="4-tone local vector press · 0 KB uploaded"
            readout={`AZ ${config.azimuth}° · EL ${config.elevation}° · EXPL ${config.explodePct}% · ${config.parts.length} PARTS`}
            topActions={
              <>
                <SpecSheetExportControl
                  busy={isPressingPdf}
                  onExport={handleExportSpecPdf}
                />
                <RecipeShareControl
                  studioId="design-isometric"
                  label={config.title || "Isometric Assembly"}
                  payload={config}
                  onImportPayload={(incoming) => {
                    const next = sanitizeIsoSceneConfig(incoming, DEFAULT_ISO_SCENE);
                    setConfig(next);
                    setSelectedPartId(next.parts[0]?.id ?? null);
                  }}
                  onNotice={setStatusMessage}
                />
              </>
            }
            footer={
              <div className="flex flex-col items-center gap-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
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
                    onPrepareHandoff={handlePrepareHandoff}
                    handoffTargets={handoffTargets}
                  />
                  <AnimateReplayPill
                    playing={isAnimating}
                    onToggle={() => setIsAnimating((prev) => !prev)}
                    idleLabel="Explode · Space"
                    playingLabel="Exploding..."
                  />
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                  >
                    Vector SVG
                  </button>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => void handleRecordWebm()}
                    className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--ink)] px-3.5 py-2 font-mono text-[11px] font-semibold text-[var(--paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {isRecording ? "Recording..." : "Explode WebM"}
                  </button>
                </div>
                <p
                  role="status"
                  className="text-center font-mono text-[11px] font-medium text-[var(--muted-ink)]"
                >
                  {statusMessage}
                </p>
              </div>
            }
          >
            <IsoInteractiveStage
              config={config}
              selectedPartId={selectedPartId}
              onSelectPart={setSelectedPartId}
              onOrbitDelta={handleOrbitDelta}
              isAnimating={isAnimating}
            />
          </StudioPlateFrame>
        </div>
      </div>
    </StudioShell>
  );
}
