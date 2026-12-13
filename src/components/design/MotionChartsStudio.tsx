"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { ChartDataEditor } from "@/components/design/ChartDataEditor";
import { ChartStyleControls } from "@/components/design/ChartStyleControls";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import { DEFAULT_CHART_CONFIG } from "@/lib/design/chart-parser";
import {
  applyChartPreset,
  getChartPresetById,
  resolveInitialChartPreset,
  toChartVisualRailItems,
} from "@/lib/design/chart-presets";
import { renderMotionChartToCanvas } from "@/lib/design/chart-renderer";
import {
  sanitizeChartConfig,
  type ChartConfig,
} from "@/lib/design/chart-types";

export function MotionChartsStudio() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(
    () => resolveInitialChartPreset(searchParams.get("preset")),
    [searchParams]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.id
  );
  const [config, setConfig] = useState<ChartConfig>(() =>
    applyChartPreset(DEFAULT_CHART_CONFIG, initialPreset)
  );
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const railPresets = useMemo(() => toChartVisualRailItems(), []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getChartPresetById(presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setConfig((prev) => applyChartPreset(prev, preset));
  }, []);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Edit rows inline, paste CSV/JSON, or export 4K PNG, SVG, and WebM."
  );

  const patchConfig = useCallback((partial: Partial<ChartConfig>) => {
    setConfig((prev) =>
      sanitizeChartConfig({ ...prev, ...partial }, DEFAULT_CHART_CONFIG)
    );
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    if (!isAnimating) {
      renderMotionChartToCanvas(canvas, config, { phase01: 1 });
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const holdMs = 700;
    const cycleMs = config.durationMs + holdMs;

    const tick = (now: number) => {
      const elapsed = (now - start) % cycleMs;
      const phase01 = Math.min(1, elapsed / config.durationMs);
      renderMotionChartToCanvas(canvas, config, { phase01 });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, isAnimating]);

  return (
    <StudioShell
      toolId="design-charts"
      sectionLabel="Design & Data"
      sectionHref="/tools#design"
      title="Motion Chart & Data Card Lab"
      description="Turn inline rows, CSV, or JSON into animated 16:9, 1:1, and 9:16 trend bars, area curves, donut rings, progress gauges, and headline KPI cards locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Chart Presets"
            presets={railPresets}
            selectedId={selectedPresetId}
            onSelect={handleSelectPreset}
            columns={3}
            scrollable
          />
          <Op1EncoderStrip
            heading="Chart Encoders"
            dials={[
              {
                label: "SPEED",
                channel: "orange",
                value: config.durationMs,
                min: 800,
                max: 5000,
                step: 100,
                defaultValue: DEFAULT_CHART_CONFIG.durationMs,
                unit: "ms",
                onChange: (next) => patchConfig({ durationMs: next }),
              },
              {
                label: "RADIUS",
                channel: "blue",
                value: config.barRadiusPx,
                min: 0,
                max: 20,
                step: 1,
                defaultValue: DEFAULT_CHART_CONFIG.barRadiusPx,
                unit: "px",
                onChange: (next) => patchConfig({ barRadiusPx: next }),
              },
              {
                label: "STROKE",
                channel: "green",
                value: config.strokeWidthPx,
                min: 2,
                max: 10,
                step: 1,
                defaultValue: DEFAULT_CHART_CONFIG.strokeWidthPx,
                unit: "px",
                onChange: (next) => patchConfig({ strokeWidthPx: next }),
              },
              {
                label: "FONT",
                channel: "ochre",
                value: config.fontScalePct,
                min: 85,
                max: 125,
                step: 2,
                defaultValue: DEFAULT_CHART_CONFIG.fontScalePct,
                unit: "%",
                onChange: (next) => patchConfig({ fontScalePct: next }),
              },
            ]}
          />
          <ChartStyleControls config={config} onPatch={patchConfig} />
          <ChartDataEditor
            config={config}
            onPatch={(partial) => {
              patchConfig(partial);
              if (partial.rows) {
                setStatusMessage(`Updated dataset (${partial.rows.length} rows).`);
              }
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                Live Chart Stage · {config.aspect}
              </span>
              <span className="font-mono text-[10.5px] text-[var(--quiet-ink)]">
                {config.kind.toUpperCase()} · {config.theme.toUpperCase()}
              </span>
            </div>

            <div className="relative flex items-center justify-center overflow-hidden rounded-[12px] border border-[var(--rule)] bg-[var(--subtle)] p-2">
              <canvas
                ref={previewCanvasRef}
                className="h-auto max-h-[580px] w-full object-contain"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <AnimateReplayPill
                  playing={isAnimating}
                  onToggle={() => setIsAnimating((prev) => !prev)}
                  idleLabel="Animate · 60fps"
                  playingLabel="Animating"
                />
              </div>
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
