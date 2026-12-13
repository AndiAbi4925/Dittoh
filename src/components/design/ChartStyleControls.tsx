"use client";

import {
  CHART_KIND_OPTIONS,
  CHART_THEMES,
  type ChartAspectId,
  type ChartConfig,
  type ChartThemeId,
} from "@/lib/design/chart-types";

interface ChartStyleControlsProps {
  config: ChartConfig;
  onPatch: (partial: Partial<ChartConfig>) => void;
}

const ASPECTS: ReadonlyArray<{ id: ChartAspectId; label: string; note: string }> =
  [
    { id: "16:9", label: "16:9", note: "Deck / YT" },
    { id: "1:1", label: "1:1", note: "Carousel" },
    { id: "9:16", label: "9:16", note: "Reels" },
  ];

const INPUT_CLASS =
  "w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none";

export function ChartStyleControls({
  config,
  onPatch,
}: ChartStyleControlsProps) {
  return (
    <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="space-y-2">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Chart Visualization (8 types)
        </span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {CHART_KIND_OPTIONS.map((opt) => {
            const active = config.kind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ kind: opt.id })}
                className={`rounded-[8px] border px-2 py-1.5 text-center transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <span className="block font-mono text-[10.5px] font-bold">
                  {opt.glyph}
                </span>
                <span className="block truncate text-[10px]">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-[var(--rule)] pt-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Editorial Theme
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(CHART_THEMES) as ChartThemeId[]).map((tid) => {
              const t = CHART_THEMES[tid];
              const active = config.theme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ theme: tid })}
                  className={`flex items-center gap-1.5 rounded-[8px] border px-2 py-1.5 font-mono text-[10.5px] font-medium transition-colors ${
                    active
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    data-theme-preserve="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: t.accent }}
                  />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Aspect Ratio
          </span>
          <div className="grid grid-cols-3 gap-1">
            {ASPECTS.map((asp) => {
              const active = config.aspect === asp.id;
              return (
                <button
                  key={asp.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ aspect: asp.id })}
                  className={`rounded-[8px] border px-1.5 py-1.5 text-center transition-colors ${
                    active
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  <span className="block font-mono text-[11px] font-bold">
                    {asp.label}
                  </span>
                  <span
                    className={`block font-mono text-[9px] ${
                      active ? "text-[var(--paper)]/75" : "text-[var(--muted-ink)]"
                    }`}
                  >
                    {asp.note}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Headlines & Units
        </span>
        <input
          type="text"
          aria-label="Chart title"
          maxLength={64}
          value={config.title}
          onChange={(e) => onPatch({ title: e.target.value })}
          placeholder="Chart title"
          className={`${INPUT_CLASS} font-semibold`}
        />
        <input
          type="text"
          aria-label="Chart subtitle"
          maxLength={96}
          value={config.subtitle}
          onChange={(e) => onPatch({ subtitle: e.target.value })}
          placeholder="Optional context subtitle"
          className={INPUT_CLASS}
        />
        <div className="grid grid-cols-4 gap-2">
          <input
            type="text"
            aria-label="Unit prefix"
            maxLength={6}
            value={config.unitPrefix}
            onChange={(e) => onPatch({ unitPrefix: e.target.value })}
            placeholder="$"
            className={`${INPUT_CLASS} font-mono`}
          />
          <input
            type="text"
            aria-label="Unit suffix"
            maxLength={8}
            value={config.unitSuffix}
            onChange={(e) => onPatch({ unitSuffix: e.target.value })}
            placeholder="K / %"
            className={`${INPUT_CLASS} font-mono`}
          />
          <input
            type="text"
            aria-label="Source attribution"
            maxLength={64}
            value={config.sourceNote}
            onChange={(e) => onPatch({ sourceNote: e.target.value })}
            placeholder="Source · Q4"
            className={`${INPUT_CLASS} col-span-2 font-mono`}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 border-t border-[var(--rule)] pt-3">
        {(
          [
            { key: "showValues", label: "Value Labels" },
            { key: "showGrid", label: "Gridlines" },
            { key: "transparentBg", label: "Alpha Card" },
          ] as const
        ).map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-center justify-between rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1.5 text-[10.5px] font-medium text-[var(--ink)]"
          >
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={config[item.key]}
              onChange={(e) => onPatch({ [item.key]: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--highlight)]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
