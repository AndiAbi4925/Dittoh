"use client";

export interface VisualPresetItem {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  subtitle?: string;
}

interface VisualPresetRailProps {
  title?: string;
  presets: readonly VisualPresetItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export function VisualPresetRail({
  title = "Visual Presets",
  presets,
  selectedId,
  onSelect,
  className = "",
}: VisualPresetRailProps) {
  return (
    <aside
      aria-label={title}
      className={`rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-3.5 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--muted-ink)]">
          {title}
        </span>
        <span className="font-mono text-[10px] text-[var(--quiet-ink)]">
          {presets.length}
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0">
        {presets.map((preset) => {
          const active = preset.id === selectedId;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(preset.id)}
              className={`group flex w-24 shrink-0 flex-col items-center gap-1.5 rounded-[8px] border bg-[var(--card)] p-1.5 text-center transition-colors lg:w-auto ${
                active
                  ? "border-[var(--highlight)] ring-1 ring-[var(--highlight)]"
                  : "border-[var(--rule)] hover:border-[var(--ink)]"
              }`}
            >
              <div
                data-theme-preserve="true"
                className="flex h-12 w-full items-center justify-center rounded-[6px] font-editorial text-sm transition-transform group-hover:scale-[1.02]"
                style={{
                  backgroundColor: preset.bgHex,
                  color: preset.fgHex,
                }}
              >
                {preset.glyph}
              </div>
              <span
                className={`w-full truncate text-[11px] font-medium ${
                  active ? "text-[var(--highlight)]" : "text-[var(--muted-ink)]"
                }`}
              >
                {preset.label}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
