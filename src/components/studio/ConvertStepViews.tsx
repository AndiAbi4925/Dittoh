"use client";

import Link from "next/link";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiControlsPanel } from "@/components/studio/AsciiControlsPanel";
import { AsciiExportPanel } from "@/components/studio/AsciiExportPanel";
import { AsciiMotionPanel } from "@/components/studio/AsciiMotionPanel";
import { AsciiPresetsHistoryPanel } from "@/components/studio/AsciiPresetsHistoryPanel";
import { AsciiPreviewCanvas } from "@/components/studio/AsciiPreviewCanvas";
import { BackgroundRemovalPanel } from "@/components/studio/BackgroundRemovalPanel";
import { useConverterSession } from "@/components/studio/ConverterSessionContext";
import { MediaDropzone } from "@/components/studio/MediaDropzone";
import {
  MissingPhotoCard,
  StepStatusBanners,
} from "@/components/studio/StepProgressHeader";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import { resolvePresetRamp } from "@/lib/ascii/presets";
import {
  ASCII_VISUAL_PRESETS,
  applyAsciiVisualPreset,
  getAsciiVisualPresetById,
  toAsciiVisualRailItems,
} from "@/lib/ascii/visual-presets";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";

const STEP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface StepPhotoViewProps {
  initialSample?: string;
}

export function StepPhotoView({ initialSample }: StepPhotoViewProps) {
  const autoLoadedRef = useRef<string | null>(null);
  const {
    maxImageSizeMb,
    enabledRawFormats,
    fileName,
    fileSizeBytes,
    decoded,
    framing,
    isBusy,
    handleFileSelected,
    handleSampleSelected,
    rotatePhotoCw,
    toggleFlipHorizontal,
    setAspectCrop,
    resetFraming,
    handleClear,
  } = useConverterSession();

  useEffect(() => {
    const staged = consumeHandoffFiles("ascii-photo");
    const firstStaged = staged[0];
    if (firstStaged && !isBusy) {
      const frame = window.requestAnimationFrame(() => {
        void handleFileSelected(firstStaged);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (
      (initialSample === "sphere" || initialSample === "monolith") &&
      !decoded &&
      !isBusy &&
      autoLoadedRef.current !== initialSample
    ) {
      autoLoadedRef.current = initialSample;
      const frame = window.requestAnimationFrame(() => {
        void handleSampleSelected(initialSample);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [decoded, handleFileSelected, handleSampleSelected, initialSample, isBusy]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: STEP_EASE }}
      className="mx-auto max-w-3xl space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2.5">
          <StickerRibbon as="h1" channel="orange" size="sm" tiltDeg={-1.2}>
            Choose a photo
          </StickerRibbon>
          <p className="text-sm text-[var(--muted-ink)]">
            Step 1 of 4. Pick, drop, or paste an image from your clipboard, or start with a sample.
          </p>
        </div>
        <Link
          href="/video"
          className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 text-xs text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
        >
          Convert Video Instead
        </Link>
      </div>

      <StepStatusBanners />

      <MediaDropzone
        maxImageSizeMb={maxImageSizeMb}
        enabledRawFormats={enabledRawFormats}
        disabled={isBusy}
        fileName={fileName}
        fileSizeBytes={fileSizeBytes}
        decoded={decoded}
        framing={framing}
        onFileSelected={(file) => void handleFileSelected(file)}
        onSampleSelected={(variant) => void handleSampleSelected(variant)}
        onRotateCw={rotatePhotoCw}
        onToggleFlipH={toggleFlipHorizontal}
        onAspectCropChange={setAspectCrop}
        onResetFraming={resetFraming}
        onClear={handleClear}
      />

      {decoded && (
        <div className="flex flex-col gap-3 border-t border-[var(--rule)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/convert/style"
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
          >
            Skip to Style
          </Link>
          <Link
            href="/convert/background"
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-8 py-4 text-sm text-[var(--pure-white)] hover:opacity-90"
          >
            Next: Remove Background
          </Link>
        </div>
      )}
    </motion.div>
  );
}

export function StepBackgroundView() {
  const {
    decoded,
    fileName,
    cutout,
    useCutout,
    fill,
    isBusy,
    handleRunCutout,
    applyManualCutout,
    setUseCutout,
    setFill,
    resetCutout,
  } = useConverterSession();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: STEP_EASE }}
      className="space-y-6"
    >
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
          Background
        </h1>
        <p className="text-sm text-[var(--muted-ink)]">
          Step 2 of 4. Remove the background automatically or with magic-assisted manual tools, or skip as is.
        </p>
      </div>

      <StepStatusBanners />

      {!decoded ? (
        <MissingPhotoCard />
      ) : (
        <>
          <BackgroundRemovalPanel
            key={`${fileName ?? "photo"}-${decoded.width}x${decoded.height}`}
            decoded={decoded}
            cutout={cutout}
            useCutout={useCutout}
            fill={fill}
            isBusy={isBusy}
            onRunCutout={() => void handleRunCutout()}
            onApplyManualCutout={applyManualCutout}
            onToggleUseCutout={setUseCutout}
            onChangeFill={setFill}
            onResetCutout={resetCutout}
          />

          <div className="flex flex-col gap-3 border-t border-[var(--rule)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/convert/photo"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
            >
              Back to Photo
            </Link>
            <Link
              href="/convert/style"
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-8 py-4 text-sm text-[var(--pure-white)] hover:opacity-90"
            >
              {cutout ? "Next: Style" : "Skip & Choose Style"}
            </Link>
          </div>
        </>
      )}
    </motion.div>
  );
}

export function StepStyleView() {
  const {
    activeBufferPayload,
    fileName,
    activeGrid,
    settings,
    settingsEpoch,
    canUndoSettings,
    canRedoSettings,
    isRendering,
    renderError,
    exportWidthPx,
    savedPresets,
    history,
    historyEnabled,
    setSettings,
    undoSettings,
    redoSettings,
    shuffleSettings,
    applyRecipe,
    resetSettings,
    applySettings,
    savePreset,
    deletePreset,
    toggleHistoryEnabled,
    clearHistory,
  } = useConverterSession();

  const [selectedVisualId, setSelectedVisualId] = useState<string>(
    ASCII_VISUAL_PRESETS[0]!.id
  );
  const asciiRailItems = useMemo(() => toAsciiVisualRailItems(), []);

  const handleSelectVisualPreset = (id: string) => {
    const preset = getAsciiVisualPresetById(id);
    if (!preset) return;
    setSelectedVisualId(preset.id);
    applySettings(applyAsciiVisualPreset(settings, preset));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!(event.metaKey || event.ctrlKey) || event.altKey) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey && canUndoSettings) {
        event.preventDefault();
        undoSettings();
      } else if (
        ((key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey)) &&
        canRedoSettings
      ) {
        event.preventDefault();
        redoSettings();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canRedoSettings, canUndoSettings, redoSettings, undoSettings]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: STEP_EASE }}
      className="space-y-6"
    >
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
          Customize style
        </h1>
        <p className="text-sm text-[var(--muted-ink)]">
          Step 3 of 4. Try a one-click recipe or dial in character set, palettes, dithering, and backdrop effects.
        </p>
      </div>

      {!activeBufferPayload ? (
        <MissingPhotoCard />
      ) : (
        <>
          {renderError && (
            <div
              role="alert"
              className="rounded-[4px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-4 py-3 text-sm text-[var(--highlight-ink)]"
            >
              {renderError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <AsciiPreviewCanvas
                grid={activeGrid}
                settings={settings}
                isRendering={isRendering}
                fileName={fileName ?? "dittoh-image"}
                exportWidthPx={exportWidthPx}
                compareImage={activeBufferPayload}
              />

              <AsciiPresetsHistoryPanel
                savedPresets={savedPresets}
                history={history}
                historyEnabled={historyEnabled}
                onSavePreset={savePreset}
                onApplyPreset={applySettings}
                onDeletePreset={deletePreset}
                onToggleHistoryEnabled={toggleHistoryEnabled}
                onClearHistory={clearHistory}
                onApplyHistoryEntry={(entry) => applySettings(entry.settings)}
              />
            </div>

            <div className="lg:col-span-3">
              <AsciiControlsPanel
                settings={settings}
                settingsEpoch={settingsEpoch}
                onChange={setSettings}
                onReset={resetSettings}
                onUndo={undoSettings}
                onRedo={redoSettings}
                canUndo={canUndoSettings}
                canRedo={canRedoSettings}
                onShuffle={shuffleSettings}
                onApplyRecipe={applyRecipe}
              />
            </div>

            <div className="lg:col-span-3">
              <VisualPresetRail
                title="19 Glyph Presets"
                presets={asciiRailItems}
                selectedId={selectedVisualId}
                onSelect={handleSelectVisualPreset}
                scrollable
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[var(--rule)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/convert/background"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
            >
              Back to Background
            </Link>
            <Link
              href="/convert/export"
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-8 py-4 text-sm text-[var(--pure-white)] hover:opacity-90"
            >
              Next: Save &amp; Copy
            </Link>
          </div>
        </>
      )}
    </motion.div>
  );
}

export function StepExportView() {
  const router = useRouter();
  const {
    activeBufferPayload,
    fileName,
    activeGrid,
    settings,
    isRendering,
    exportWidthPx,
    setExportWidthPx,
    handleExport,
    isExporting,
    exportNotice,
    handleClear,
  } = useConverterSession();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: STEP_EASE }}
      className="mx-auto max-w-4xl space-y-6"
    >
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
          Save your art
        </h1>
        <p className="text-sm text-[var(--muted-ink)]">
          Step 4 of 4. Copy text or PNG, preview in Terminal or Poster frames, or download in 8 formats.
        </p>
      </div>

      {!activeBufferPayload ? (
        <MissingPhotoCard />
      ) : (
        <>
          <AsciiExportPanel
            grid={activeGrid}
            settings={settings}
            exportWidthPx={exportWidthPx}
            onChangeExportWidthPx={setExportWidthPx}
            onExport={handleExport}
            isExporting={isExporting}
            exportNotice={exportNotice}
            sourceImage={activeBufferPayload}
          />

          <AsciiPreviewCanvas
            grid={activeGrid}
            settings={settings}
            isRendering={isRendering}
            fileName={fileName ?? "dittoh-image"}
            exportWidthPx={exportWidthPx}
            compareImage={activeBufferPayload}
            enableContextFrames
          />

          <AsciiMotionPanel
            grid={activeGrid}
            fileName={fileName ?? "dittoh-image"}
            fontSizePx={settings.fontSizePx}
            characterSpacingPx={settings.characterSpacingPx}
            ramp={resolvePresetRamp(settings.presetId, settings.customCharacters)}
            effects={settings.effects}
            sourceImage={activeBufferPayload}
          />

          <div className="flex flex-col gap-3 border-t border-[var(--rule)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/convert/style"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
            >
              Back to Style
            </Link>
            <button
              type="button"
              onClick={() => {
                handleClear();
                router.push("/convert/photo");
              }}
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--panel)] px-7 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--subtle)]"
            >
              Convert Another Photo
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}
