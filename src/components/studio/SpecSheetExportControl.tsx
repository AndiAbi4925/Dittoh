"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_SPEC_SHEET_PREFS,
  type SpecSheetOrientation,
  type SpecSheetPaper,
  type SpecSheetTheme,
} from "@/lib/export/spec-sheet-types";

export interface SpecSheetExportSelection {
  paper: SpecSheetPaper;
  orientation: SpecSheetOrientation;
  theme: SpecSheetTheme;
}

export interface SpecSheetExportControlProps {
  onExport: (prefs: SpecSheetExportSelection) => Promise<void> | void;
  busy?: boolean;
  label?: string;
  align?: "left" | "right";
  className?: string;
}

export function SpecSheetExportControl({
  onExport,
  busy = false,
  label = "Spec Sheet PDF",
  align = "right",
  className = "",
}: SpecSheetExportControlProps) {
  const [open, setOpen] = useState(false);
  const [paper, setPaper] = useState<SpecSheetPaper>(
    DEFAULT_SPEC_SHEET_PREFS.paper
  );
  const [orientation, setOrientation] = useState<SpecSheetOrientation>(
    DEFAULT_SPEC_SHEET_PREFS.orientation
  );
  const [theme, setTheme] = useState<SpecSheetTheme>(
    DEFAULT_SPEC_SHEET_PREFS.theme
  );
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleRun = async () => {
    setOpen(false);
    await onExport({ paper, orientation, theme });
  };

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        disabled={busy}
        aria-busy={busy}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:opacity-50"
      >
        {busy ? "Pressing PDF..." : label}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Printable editorial spec sheet options"
          className={`dittoh-fade-group dittoh-shadow-md absolute top-full z-40 mt-2 w-64 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-3.5 text-left ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--rule)] pb-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
              Print Spec Sheet
            </span>
            <span className="font-mono text-[10px] text-[var(--muted-ink)]">
              300 DPI Press
            </span>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                Paper Size
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "a4", label: "A4 (ISO)" },
                    { id: "letter", label: "US Letter" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={paper === item.id}
                    onClick={() => setPaper(item.id)}
                    className={`whitespace-nowrap rounded-[2px] border px-2 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                      paper === item.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                Orientation
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "portrait", label: "Portrait" },
                    { id: "landscape", label: "Landscape" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={orientation === item.id}
                    onClick={() => setOrientation(item.id)}
                    className={`whitespace-nowrap rounded-[2px] border px-2 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                      orientation === item.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                Paper Stock
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "paper", label: "Warm Paper" },
                    { id: "archival", label: "Archival White" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={theme === item.id}
                    onClick={() => setTheme(item.id)}
                    className={`whitespace-nowrap rounded-[2px] border px-2 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                      theme === item.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleRun()}
              className="dittoh-btn dittoh-shadow-accent w-full border border-[var(--highlight)] bg-[var(--highlight)] px-3 py-2 font-sans text-xs font-semibold text-[var(--pure-white)] hover:opacity-90"
            >
              Download {paper.toUpperCase()} Spec PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
