"use client";

import { STICKER_FINISH_OPTIONS } from "@/lib/image/sticker-finishes";
import { STICKER_SHAPES } from "@/lib/image/sticker-shapes";
import {
  STICKER_BORDER_SWATCHES,
  type StickerConfig,
  type StickerCutMode,
  type StickerPreviewBackdrop,
} from "@/lib/image/sticker-types";

interface StickerControlsProps {
  config: StickerConfig;
  onPatch: (partial: Partial<StickerConfig>) => void;
}

const CUT_MODES: ReadonlyArray<{
  id: StickerCutMode;
  label: string;
  note: string;
}> = [
  { id: "die-cut", label: "Die-Cut", note: "Follows silhouette" },
  { id: "stamp", label: "Stamp", note: "Perforated teeth" },
  { id: "shaped", label: "Shaped", note: "Geometric cutter" },
];

const BACKDROPS: ReadonlyArray<{
  id: StickerPreviewBackdrop;
  label: string;
}> = [
  { id: "checker", label: "Alpha" },
  { id: "paper", label: "Paper" },
  { id: "dark", label: "Dark" },
  { id: "cork", label: "Cork" },
];

export function StickerControls({ config, onPatch }: StickerControlsProps) {
  return (
    <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="space-y-2">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Cut Mode
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {CUT_MODES.map((m) => {
            const active = config.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                title={m.note}
                onClick={() => onPatch({ mode: m.id })}
                className={`rounded-[8px] border px-2.5 py-2 text-center transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <span className="block text-xs font-semibold">{m.label}</span>
                <span
                  className={`mt-0.5 block font-mono text-[9.5px] ${
                    active ? "text-[var(--paper)]/75" : "text-[var(--muted-ink)]"
                  }`}
                >
                  {m.note}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {config.mode === "shaped" && (
        <div className="space-y-2 border-t border-[var(--rule)] pt-3">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Cutter Shape
          </span>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-4">
            {STICKER_SHAPES.map((shape) => {
              const active = config.shape === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ shape: shape.id })}
                  className={`rounded-[8px] border px-2 py-1.5 text-center transition-colors ${
                    active
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  <span className="block font-mono text-[11px] font-semibold">
                    {shape.glyph}
                  </span>
                  <span className="block truncate text-[10px]">
                    {shape.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Material Finish
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {STICKER_FINISH_OPTIONS.map((fin) => {
            const active = config.finish === fin.id;
            return (
              <button
                key={fin.id}
                type="button"
                aria-pressed={active}
                title={fin.tagline}
                onClick={() => onPatch({ finish: fin.id })}
                className={`rounded-[8px] border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <span className="block text-xs font-semibold">{fin.label}</span>
                <span
                  className={`block truncate font-mono text-[9.5px] ${
                    active ? "text-[var(--paper)]/75" : "text-[var(--muted-ink)]"
                  }`}
                >
                  {fin.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--rule)] pt-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Vinyl Stock Color
          </span>
          <span className="font-mono text-[10px] text-[var(--muted-ink)]">
            {config.borderHex.toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {STICKER_BORDER_SWATCHES.map((swatch) => {
            const active =
              config.borderHex.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={`Set vinyl color to ${swatch.label}`}
                aria-pressed={active}
                onClick={() => onPatch({ borderHex: swatch.hex })}
                data-theme-preserve="true"
                className={`h-7 w-7 rounded-full border transition-transform hover:scale-105 ${
                  active
                    ? "border-[var(--highlight)] ring-2 ring-[var(--highlight)] ring-offset-1"
                    : "border-[var(--rule-strong)]"
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          <label
            title="Custom border hex"
            className="inline-flex h-7 cursor-pointer items-center rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2 font-mono text-[10px] text-[var(--ink)]"
          >
            <input
              type="color"
              aria-label="Custom vinyl stock color"
              value={config.borderHex}
              onChange={(e) => onPatch({ borderHex: e.target.value })}
              className="mr-1 h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            Hex
          </label>
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Stage Surface (Export stays transparent)
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {BACKDROPS.map((b) => {
            const active = config.previewBackdrop === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ previewBackdrop: b.id })}
                className={`rounded-full border px-2 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
