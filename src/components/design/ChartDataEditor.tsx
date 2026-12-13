"use client";

import type { ChartConfig, ChartDataRow } from "@/lib/design/chart-types";

export interface ChartDataEditorProps {
  config: ChartConfig;
  onPatch: (partial: Partial<ChartConfig>) => void;
}

export function ChartDataEditor({ config, onPatch }: ChartDataEditorProps) {
  const showSecondary =
    config.kind === "stacked-bar" || config.kind === "multi-line";

  const updateRow = (idx: number, patch: Partial<ChartDataRow>) => {
    const next = config.rows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onPatch({ rows: next });
  };

  const addRow = () => {
    if (config.rows.length >= 12) return;
    const nextIdx = config.rows.length + 1;
    const next: ChartDataRow = {
      id: `row-${Date.now()}-${nextIdx}`,
      label: `P${nextIdx}`,
      value: 30,
      secondaryValue: 12,
    };
    onPatch({ rows: [...config.rows, next] });
  };

  const removeRow = (idx: number) => {
    if (config.rows.length <= 2) return;
    const next = config.rows.filter((_, i) => i !== idx);
    onPatch({
      rows: next,
      highlightIndex: Math.min(config.highlightIndex, next.length - 1),
    });
  };

  return (
    <div className="space-y-3 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Dataset Rows ({config.rows.length} / 12)
        </span>
        <button
          type="button"
          disabled={config.rows.length >= 12}
          onClick={addRow}
          className="rounded-full border border-[var(--highlight)] bg-[var(--highlight-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--highlight)] hover:opacity-90 disabled:opacity-40"
        >
          + Add Row
        </button>
      </div>

      <div className="space-y-1.5">
        <div
          className={`grid items-center gap-1.5 px-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--quiet-ink)] ${
            showSecondary
              ? "grid-cols-[24px_1fr_72px_72px_36px]"
              : "grid-cols-[24px_1fr_88px_36px]"
          }`}
        >
          <span>Pin</span>
          <span>Label</span>
          <span>Value</span>
          {showSecondary && <span>Series 2</span>}
          <span />
        </div>

        <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
          {config.rows.map((row, idx) => {
            const isHighlighted = config.highlightIndex === idx;
            return (
              <div
                key={row.id}
                className={`grid items-center gap-1.5 ${
                  showSecondary
                    ? "grid-cols-[24px_1fr_72px_72px_36px]"
                    : "grid-cols-[24px_1fr_88px_36px]"
                }`}
              >
                <button
                  type="button"
                  title="Spotlight this bar/point"
                  aria-label={`Highlight row ${idx + 1}`}
                  aria-pressed={isHighlighted}
                  onClick={() => onPatch({ highlightIndex: idx })}
                  className={`mx-auto h-4 w-4 rounded-full border transition-colors ${
                    isHighlighted
                      ? "border-[var(--highlight)] bg-[var(--highlight)]"
                      : "border-[var(--rule-strong)] bg-[var(--paper)] hover:border-[var(--ink)]"
                  }`}
                />
                <input
                  type="text"
                  maxLength={18}
                  aria-label={`Row ${idx + 1} label`}
                  value={row.label}
                  onChange={(e) => updateRow(idx, { label: e.target.value })}
                  className="w-full rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label={`Row ${idx + 1} value`}
                  value={row.value}
                  onChange={(e) =>
                    updateRow(idx, { value: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
                {showSecondary && (
                  <input
                    type="number"
                    min={0}
                    step="any"
                    aria-label={`Row ${idx + 1} secondary value`}
                    value={row.secondaryValue}
                    onChange={(e) =>
                      updateRow(idx, {
                        secondaryValue: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                  />
                )}
                <button
                  type="button"
                  disabled={config.rows.length <= 2}
                  aria-label={`Delete row ${idx + 1}`}
                  onClick={() => removeRow(idx)}
                  className="rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] py-1 font-mono text-[10px] text-[var(--highlight)] disabled:opacity-35"
                >
                  Del
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
