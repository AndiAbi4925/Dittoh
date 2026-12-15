"use client";

import { useState } from "react";
import {
  parseIsoSceneJson,
  serializeIsoSceneJson,
} from "@/lib/design/iso-scene-json";
import type {
  IsoPartKind,
  IsoSceneConfig,
  IsoScenePart,
} from "@/lib/design/iso-scene-types";

interface IsoPartsEditorProps {
  config: IsoSceneConfig;
  selectedPartId: string | null;
  onSelectPart: (id: string | null) => void;
  onChangeConfig: (next: IsoSceneConfig) => void;
}

const PART_KINDS: ReadonlyArray<{ id: IsoPartKind; label: string }> = [
  { id: "slab", label: "Slab" },
  { id: "cylinder", label: "Cylinder" },
  { id: "knob", label: "Knob" },
  { id: "dial", label: "Dial" },
];

const INPUT_CLASS =
  "w-full rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)]";

export function IsoPartsEditor({
  config,
  selectedPartId,
  onSelectPart,
  onChangeConfig,
}: IsoPartsEditorProps) {
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const openJsonMode = () => {
    setJsonText(serializeIsoSceneJson(config));
    setJsonError(null);
    setJsonMode(true);
  };

  const applyJson = () => {
    const res = parseIsoSceneJson(jsonText, config);
    if (res.error) {
      setJsonError(res.error);
      return;
    }
    setJsonError(null);
    onChangeConfig(res.config);
    setJsonMode(false);
  };

  const updatePart = (id: string, patch: Partial<IsoScenePart>) => {
    onChangeConfig({
      ...config,
      parts: config.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const addPart = (kind: IsoPartKind) => {
    if (config.parts.length >= 20) return;
    const idx = config.parts.length + 1;
    const existingIds = new Set(config.parts.map((p) => p.id));
    let seq = idx;
    while (existingIds.has(`part-${kind}-${seq}`)) {
      seq += 1;
    }
    const maxZ = config.parts.reduce((m, p) => Math.max(m, p.z + p.h), 0);
    const created: IsoScenePart = {
      id: `part-${kind}-${seq}`,
      kind,
      label: `${kind.toUpperCase()} ${idx}`,
      x: -24 + (idx % 3) * 14,
      y: -16 + (idx % 2) * 10,
      z: Math.min(90, maxZ + 2),
      w: kind === "slab" ? 54 : 24,
      d: kind === "slab" ? 36 : 24,
      h: kind === "slab" ? 10 : 14,
      r: kind === "slab" ? 3 : 12,
      explodeZ: Math.min(90, 16 + idx * 10),
      lit: idx % 2 === 1,
      tone: "hi",
      showDots: kind === "slab",
    };
    onChangeConfig({
      ...config,
      parts: [...config.parts, created],
    });
    onSelectPart(created.id);
  };

  const removePart = (id: string) => {
    if (config.parts.length <= 1) return;
    const nextParts = config.parts.filter((p) => p.id !== id);
    const nextWires = config.wires.filter(
      (w) => w.fromPartId !== id && w.toPartId !== id
    );
    onChangeConfig({ ...config, parts: nextParts, wires: nextWires });
    if (selectedPartId === id) {
      onSelectPart(nextParts[0]?.id ?? null);
    }
  };

  return (
    <div className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
          Parts List ({config.parts.length})
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {!jsonMode &&
            PART_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => addPart(k.id)}
                className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-[10.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
              >
                + {k.label}
              </button>
            ))}
          <button
            type="button"
            onClick={() => (jsonMode ? setJsonMode(false) : openJsonMode())}
            className="whitespace-nowrap rounded-[2px] border border-[var(--rule-strong)] bg-[var(--panel)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            {jsonMode ? "Visual Editor" : "JSON Spec"}
          </button>
        </div>
      </div>

      {jsonMode ? (
        <div className="space-y-2">
          <textarea
            aria-label="Isometric scene JSON specification"
            rows={12}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-2.5 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)]"
          />
          {jsonError && (
            <p role="alert" className="font-mono text-xs text-[var(--highlight)]">
              {jsonError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applyJson}
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-3.5 py-1.5 text-xs text-[var(--pure-white)]"
            >
              Apply JSON
            </button>
            <button
              type="button"
              onClick={() => setJsonMode(false)}
              className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
          {config.parts.map((part) => {
            const selected = part.id === selectedPartId;
            return (
              <div
                key={part.id}
                className={`space-y-2 rounded-[4px] border p-2.5 transition-colors ${
                  selected
                    ? "border-[var(--highlight)] bg-[var(--panel)]"
                    : "border-[var(--rule)] bg-[var(--paper)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPart(selected ? null : part.id)}
                    className="min-w-0 flex-1 truncate text-left font-mono text-xs font-semibold text-[var(--ink)]"
                  >
                    {part.label || part.id}
                  </button>
                  <span className="whitespace-nowrap rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                    {part.kind}
                  </span>
                  <button
                    type="button"
                    aria-pressed={Boolean(part.lit)}
                    onClick={() => updatePart(part.id, { lit: !part.lit })}
                    className={`whitespace-nowrap rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      part.lit
                        ? "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--pure-white)]"
                        : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                    }`}
                  >
                    {part.lit ? "Lit" : "Dim"}
                  </button>
                  {config.parts.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove ${part.label || part.id}`}
                      onClick={() => removePart(part.id)}
                      className="whitespace-nowrap rounded-[4px] border border-[var(--rule)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted-ink)] hover:border-[var(--highlight)] hover:text-[var(--highlight)]"
                    >
                      x
                    </button>
                  )}
                </div>

                {selected && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <label className="col-span-2 space-y-1">
                      <span className="block font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                        Label
                      </span>
                      <input
                        type="text"
                        value={part.label}
                        onChange={(e) =>
                          updatePart(part.id, { label: e.target.value })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                        Kind
                      </span>
                      <select
                        value={part.kind}
                        onChange={(e) =>
                          updatePart(part.id, {
                            kind: e.target.value as IsoPartKind,
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        {PART_KINDS.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                        Z Base
                      </span>
                      <input
                        type="number"
                        value={part.z}
                        onChange={(e) =>
                          updatePart(part.id, { z: Number(e.target.value) })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                        Height
                      </span>
                      <input
                        type="number"
                        value={part.h}
                        onChange={(e) =>
                          updatePart(part.id, { h: Number(e.target.value) })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                        Explode Z
                      </span>
                      <input
                        type="number"
                        value={part.explodeZ}
                        onChange={(e) =>
                          updatePart(part.id, {
                            explodeZ: Number(e.target.value),
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
