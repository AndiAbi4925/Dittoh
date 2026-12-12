"use client";

export interface VisualPresetItem {
  id: string;
  label: string;
  glyph: string;
  bgHex: string;
  fgHex: string;
  accentHex?: string;
  subtitle?: string;
  monoGlyph?: boolean;
}

interface VisualPresetRailProps {
  title?: string;
  presets: readonly VisualPresetItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  columns?: 2 | 3;
  scrollable?: boolean;
  className?: string;
}

export function VisualPresetRail({
  title = "Visual Presets",
  presets,
  selectedId,
  onSelect,
  columns = 2,
  scrollable = false,
  className = "",
}: VisualPresetRailProps) {
  const gridColsClass = columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";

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

      <div
        className={`flex gap-2 overflow-x-auto pb-1 lg:grid ${gridColsClass} lg:overflow-visible lg:pb-0 ${
          scrollable ? "lg:max-h-[540px] lg:overflow-y-auto lg:pr-1" : ""
        }`}
      >
        {presets.map((preset) => {
          const active = preset.id === selectedId;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.subtitle ?? preset.label}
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
                className={`relative flex h-12 w-full items-center justify-center overflow-hidden rounded-[6px] px-1 transition-transform group-hover:scale-[1.02] ${
                  preset.monoGlyph
                    ? "font-mono text-xs font-semibold tracking-tight"
                    : "font-editorial text-sm"
                }`}
                style={{
                  backgroundColor: preset.bgHex,
                  color: preset.fgHex,
                }}
              >
                <span className="truncate">{preset.glyph}</span>
                {preset.accentHex && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: preset.accentHex }}
                  />
                )}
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
