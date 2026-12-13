"use client";

import type { IsoSceneConfig } from "@/lib/design/iso-scene-types";

interface IsoStyleControlsProps {
  config: IsoSceneConfig;
  onPatch: (partial: Partial<IsoSceneConfig>) => void;
}

const INPUT_CLASS =
  "w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)]";

export function IsoStyleControls({ config, onPatch }: IsoStyleControlsProps) {
  return (
    <div className="space-y-3.5 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
          Plate Framing &amp; Paper
        </span>
        <div
          role="group"
          aria-label="Isometric plate paper theme"
          className="inline-flex rounded-[8px] border border-[var(--rule)] bg-[var(--panel)] p-0.5"
        >
          {(["light", "dark"] as const).map((t) => {
            const active = config.theme === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ theme: t })}
                className={`whitespace-nowrap rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
                }`}
              >
                {t === "light" ? "Warm Paper" : "Espresso Dark"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1">
          <span className="block font-mono text-[10.5px] font-medium uppercase text-[var(--muted-ink)]">
            Figure Tag
          </span>
          <input
            type="text"
            value={config.fig}
            onChange={(e) => onPatch({ fig: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10.5px] font-medium uppercase text-[var(--muted-ink)]">
            Plate Title
          </span>
          <input
            type="text"
            value={config.title}
            onChange={(e) => onPatch({ title: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10.5px] font-medium uppercase text-[var(--muted-ink)]">
            Bottom-Left Hint
          </span>
          <input
            type="text"
            value={config.hint}
            onChange={(e) => onPatch({ hint: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10.5px] font-medium uppercase text-[var(--muted-ink)]">
            Live Readout
          </span>
          <input
            type="text"
            value={config.readout}
            onChange={(e) => onPatch({ readout: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {(
          [
            ["showBasePlate", "Base Plate"],
            ["showRuler", "Ruler Ticks"],
            ["showGridDots", "Dot Grid"],
          ] as const
        ).map(([key, label]) => {
          const active = config[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onPatch({ [key]: !active })}
              className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                active
                  ? "border-[var(--highlight)] bg-[var(--highlight-soft)] text-[var(--highlight)]"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
