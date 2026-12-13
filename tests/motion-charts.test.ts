import { describe, expect, it } from "vitest";
import {
  computeNiceMax,
  computeSeriesSummary,
  easeOutCubic,
  formatChartMetric,
} from "@/lib/design/chart-math";
import {
  DEFAULT_CHART_CONFIG,
  parseChartDataInput,
} from "@/lib/design/chart-parser";
import {
  CHART_VISUAL_PRESETS,
  applyChartPreset,
  getChartPresetById,
  resolveInitialChartPreset,
  toChartVisualRailItems,
} from "@/lib/design/chart-presets";
import { renderChartToSvg } from "@/lib/design/chart-svg";
import {
  CHART_KIND_OPTIONS,
  computeChartCanvasSize,
  sanitizeChartConfig,
} from "@/lib/design/chart-types";

describe("Motion Chart & Data Card Lab engine", () => {
  it("computes nice axis ceilings, series summaries, and clamped configs", () => {
    expect(CHART_KIND_OPTIONS.length).toBe(8);
    expect(computeChartCanvasSize("16:9")).toEqual({ width: 1280, height: 720 });
    expect(computeChartCanvasSize("1:1")).toEqual({ width: 1080, height: 1080 });
    expect(computeChartCanvasSize("9:16")).toEqual({ width: 720, height: 1280 });

    expect(computeNiceMax(52)).toBe(60);
    expect(computeNiceMax(184)).toBe(200);
    expect(computeNiceMax(0)).toBe(100);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(formatChartMetric(42, "$", "K")).toBe("$42K");

    const summary = computeSeriesSummary(DEFAULT_CHART_CONFIG.rows);
    expect(summary.total).toBeGreaterThan(0);
    expect(summary.max).toBe(52);
    expect(summary.deltaPct).toBeGreaterThan(0);

    const clean = sanitizeChartConfig(
      { durationMs: 99999, barRadiusPx: 99, strokeWidthPx: 1, highlightIndex: 99 },
      DEFAULT_CHART_CONFIG
    );
    expect(clean.durationMs).toBe(5000);
    expect(clean.barRadiusPx).toBe(20);
    expect(clean.strokeWidthPx).toBe(2);
    expect(clean.highlightIndex).toBe(DEFAULT_CHART_CONFIG.rows.length - 1);
  });

  it("parses CSV with headers and JSON dataset arrays accurately", () => {
    const fromCsv = parseChartDataInput(
      "Month, Revenue, Bonus\nJan, $12, 4\nFeb, $18, 6\nMar, $29, 9"
    );
    expect(fromCsv.length).toBe(3);
    expect(fromCsv[0]?.label).toBe("Jan");
    expect(fromCsv[0]?.value).toBe(12);
    expect(fromCsv[0]?.secondaryValue).toBe(4);
    expect(fromCsv[2]?.value).toBe(29);

    const fromJson = parseChartDataInput(
      JSON.stringify([
        { label: "Q1", value: 40, secondaryValue: 15 },
        { label: "Q2", value: 65, secondaryValue: 22 },
      ])
    );
    expect(fromJson.length).toBe(2);
    expect(fromJson[1]?.label).toBe("Q2");
    expect(fromJson[1]?.value).toBe(65);
    expect(fromJson[1]?.secondaryValue).toBe(22);
  });

  it("renders valid vector SVGs across all 8 chart kinds and exposes 12 unique presets", () => {
    for (const opt of CHART_KIND_OPTIONS) {
      const svg = renderChartToSvg({ ...DEFAULT_CHART_CONFIG, kind: opt.id });
      expect(svg, `${opt.id} SVG opening tag`).toContain("<svg ");
      expect(svg, `${opt.id} SVG closing tag`).toContain("</svg>");
      expect(svg).toContain(DEFAULT_CHART_CONFIG.title);
    }

    expect(CHART_VISUAL_PRESETS.length).toBe(12);
    expect(new Set(CHART_VISUAL_PRESETS.map((p) => p.id)).size).toBe(12);
    expect(toChartVisualRailItems().length).toBe(12);

    const donut = getChartPresetById("paper-donut");
    expect(donut).toBeDefined();
    const applied = applyChartPreset(DEFAULT_CHART_CONFIG, donut!);
    expect(applied.kind).toBe("donut-ring");

    expect(resolveInitialChartPreset("blueprint-area").id).toBe("blueprint-area");
    expect(resolveInitialChartPreset("nope").id).toBe(
      CHART_VISUAL_PRESETS[0]!.id
    );
  });
});
