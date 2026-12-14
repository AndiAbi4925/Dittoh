"use client";

import { useEffect, useRef, useState } from "react";
import {
  copyDittohShareUrl,
  downloadDittohRecipeFile,
} from "@/lib/tools/recipe-browser";
import {
  parseDittohRecipe,
  type RecipeStudioKind,
} from "@/lib/tools/recipe-codec";

export interface RecipeShareControlProps<T> {
  studioId: RecipeStudioKind;
  label: string;
  payload: T;
  onImportPayload: (payload: T, label: string) => void;
  onNotice?: (message: string) => void;
  align?: "left" | "right";
}

export function RecipeShareControl<T>({
  studioId,
  label,
  payload,
  onImportPayload,
  onNotice,
  align = "right",
}: RecipeShareControlProps<T>) {
  const [open, setOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleCopyLink = async () => {
    const res = await copyDittohShareUrl(studioId, label, payload);
    if (!res.ok) {
      onNotice?.(res.error);
      return;
    }
    setCopiedUrl(true);
    onNotice?.("Copied zero-backend #recipe= link to clipboard.");
    window.setTimeout(() => setCopiedUrl(false), 1800);
    setOpen(false);
  };

  const handleSaveFile = () => {
    const bytes = downloadDittohRecipeFile(studioId, label, payload);
    onNotice?.(`Saved local .dittoh.json recipe (${bytes} bytes).`);
    setOpen(false);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseDittohRecipe<T>(text, studioId);
      if (!parsed.ok) {
        onNotice?.(parsed.error);
        return;
      }
      onImportPayload(parsed.recipe.payload, parsed.recipe.label);
      onNotice?.(`Loaded recipe "${parsed.recipe.label}" locally.`);
      setOpen(false);
    } catch {
      onNotice?.("Could not read recipe file.");
    }
  };

  return (
    <div ref={rootRef} className="relative inline-block">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.dittoh.json,application/json"
        className="sr-only"
        onChange={(e) => {
          void handleImportFile(e.target.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
      >
        {copiedUrl ? "Link Copied" : "Recipe / Share"}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Shareable link and .dittoh recipe actions"
          className={`dittoh-fade-group dittoh-shadow-md absolute top-full z-40 mt-2 w-60 rounded-[10px] border border-[var(--rule-strong)] bg-[var(--card)] p-2.5 text-left ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <span className="block px-2 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            Zero-Backend Recipes
          </span>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="flex w-full items-center justify-between whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--highlight)] hover:text-[var(--highlight)]"
            >
              <span>Copy Share Link</span>
              <span className="font-mono text-[10px] text-[var(--muted-ink)]">
                #recipe=
              </span>
            </button>
            <button
              type="button"
              onClick={handleSaveFile}
              className="flex w-full items-center justify-between whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 font-sans text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              <span>Save Recipe File</span>
              <span className="font-mono text-[10px] text-[var(--muted-ink)]">
                .dittoh.json
              </span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-between whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 font-sans text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              <span>Load Recipe File</span>
              <span className="font-mono text-[10px] text-[var(--muted-ink)]">
                Import
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
