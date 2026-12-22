"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { LatexReadableOutputs } from "@/components/docs/LatexReadableOutputs";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { RecipeShareControl } from "@/components/studio/RecipeShareControl";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import {
  VisualPresetRail,
  type VisualPresetItem,
} from "@/components/studio/VisualPresetRail";
import {
  analyzeLatexSymbols,
  extractLatexBlocksFromText,
  latexToCode,
  latexToPlainEnglish,
  latexToUnicode,
  plainMathToLatex,
  prettyFormatLatex,
  stripMathDelimiters,
} from "@/lib/docs/latex-readable";
import {
  composeFormulaCardSvg,
  renderFormulaSvgToCanvas,
  renderLatexDocument,
  type LatexRenderSuccess,
} from "@/lib/docs/latex-svg-engine";
import {
  DEFAULT_FORMULA_CONFIG,
  FORMULA_STARTERS,
  FORMULA_THEMES,
  getFormulaTheme,
  sanitizeFormulaConfig,
  type FormulaAspect,
  type FormulaConfig,
  type FormulaInputMode,
  type FormulaThemeId,
} from "@/lib/docs/latex-types";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  downloadSpecSheetPdf,
  svgStringToSpecSheetPngBytes,
} from "@/lib/export/spec-sheet-canvas";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
} from "@/lib/media/canvas-export";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { readRecipeFromWindowHash } from "@/lib/tools/recipe-browser";
import { getToolById, type ToolDefinition } from "@/lib/tools/registry";

const LATEX_SNIPPETS: readonly { label: string; insert: string }[] = [
  { label: "a/b", insert: String.raw`\frac{a}{b}` },
  { label: "sqrt", insert: String.raw`\sqrt{x}` },
  { label: "x^n", insert: String.raw`x^{n}` },
  { label: "x_i", insert: String.raw`x_{i}` },
  { label: "sum", insert: String.raw`\sum_{i=1}^{n} ` },
  { label: "int", insert: String.raw`\int_{a}^{b} ` },
  { label: "matrix", insert: String.raw`\begin{pmatrix} a & b \\ c & d \end{pmatrix}` },
  { label: "cases", insert: String.raw`\begin{cases} x & x > 0 \\ 0 & x \le 0 \end{cases}` },
  { label: "chem", insert: String.raw`\ce{H2O}` },
  { label: "pm", insert: String.raw`\pm ` },
  { label: "theta", insert: String.raw`\theta` },
  { label: "nabla", insert: String.raw`\nabla ` },
];

const SAMPLE_MARKDOWN_NOTE = [
  "# Gradient Descent Update",
  "",
  "Given loss $\\mathcal{L}(\\theta)$ and learning rate $\\eta > 0$, each step computes:",
  "",
  "$$\\theta_{t+1} = \\theta_t - \\eta \\nabla_{\\theta} \\mathcal{L}(\\theta_t)$$",
  "",
  "And the cosine similarity between embeddings is \\(\\cos(\\theta) = \\frac{u \\cdot v}{\\|u\\| \\|v\\|}\\).",
].join("\n");

const EXPORT_LONG_EDGE: Record<ExportQualityTier, number> = {
  HD: 1600,
  "2K": 2400,
  "4K": 3840,
};

export function LatexFormulaStudio() {
  const searchParams = useSearchParams();
  const initialTexParam = searchParams.get("tex");

  const [inputMode, setInputMode] = useState<FormulaInputMode>("latex");
  const [config, setConfig] = useState<FormulaConfig>(() => {
    if (initialTexParam && initialTexParam.trim()) {
      return sanitizeFormulaConfig({
        ...DEFAULT_FORMULA_CONFIG,
        latex: initialTexParam.trim(),
        title: "Pasted Formula",
        equationNumber: "",
      });
    }
    return DEFAULT_FORMULA_CONFIG;
  });

  const [plainInput, setPlainInput] = useState<string>(
    FORMULA_STARTERS[0]!.plainHint
  );
  const [batchText, setBatchText] = useState<string>(SAMPLE_MARKDOWN_NOTE);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isPressingPdf, setIsPressingPdf] = useState<boolean>(false);
  const [copiedPng, setCopiedPng] = useState<boolean>(false);
  const [copiedSvg, setCopiedSvg] = useState<boolean>(false);
  const [copiedMml, setCopiedMml] = useState<boolean>(false);
  const [draggingFile, setDraggingFile] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Live vector TeX engine ready. Edit LaTeX, convert plain math, or export SVG/PNG/Word MathML locally."
  );

  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const [lastValidLatex, setLastValidLatex] = useState<string>(() =>
    initialTexParam && initialTexParam.trim()
      ? initialTexParam.trim()
      : DEFAULT_FORMULA_CONFIG.latex
  );

  const patchConfig = useCallback((partial: Partial<FormulaConfig>) => {
    setConfig((prev) => {
      const next = sanitizeFormulaConfig(
        { ...prev, ...partial },
        DEFAULT_FORMULA_CONFIG
      );
      if (renderLatexDocument(next.latex, next.displayMode).ok) {
        setLastValidLatex(next.latex);
      }
      return next;
    });
  }, []);

  // Hydrate shared #recipe= hash or dropped .tex / .md file handoff on mount
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const hashRes = readRecipeFromWindowHash<Partial<FormulaConfig>>("docs-latex");
      if (hashRes && hashRes.ok) {
        setConfig(sanitizeFormulaConfig(hashRes.recipe.payload, DEFAULT_FORMULA_CONFIG));
        setStatusMessage(`Hydrated shared formula recipe "${hashRes.recipe.label}".`);
        return;
      }

      const handoff = consumeHandoffFiles("docs-latex");
      if (handoff.length > 0) {
        const first = handoff[0]!;
        void first.text().then((raw: string) => {
          const blocks = extractLatexBlocksFromText(raw);
          if (blocks.length > 0) {
            setBatchText(raw);
            setConfig((prev) =>
              sanitizeFormulaConfig({
                ...prev,
                latex: blocks[0]!.latex,
                title: first.name.replace(/\.[^.]+$/, ""),
              })
            );
            setStatusMessage(
              `Loaded ${blocks.length} formula${blocks.length > 1 ? "s" : ""} from ${first.name}.`
            );
          } else if (raw.trim()) {
            setConfig((prev) =>
              sanitizeFormulaConfig({
                ...prev,
                latex: raw.trim().slice(0, 6000),
                title: first.name.replace(/\.[^.]+$/, ""),
              })
            );
            setStatusMessage(`Loaded LaTeX source from ${first.name}.`);
          }
        });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const liveRender = useMemo(
    () => renderLatexDocument(config.latex, config.displayMode),
    [config.latex, config.displayMode]
  );

  const activeRender: LatexRenderSuccess | null = useMemo(() => {
    if (liveRender.ok) return liveRender;
    const cached = renderLatexDocument(lastValidLatex, config.displayMode);
    if (cached.ok) return cached;
    const fallback = renderLatexDocument(DEFAULT_FORMULA_CONFIG.latex, true);
    return fallback.ok ? fallback : null;
  }, [config.displayMode, lastValidLatex, liveRender]);

  const composedCard = useMemo(() => {
    if (!activeRender) return null;
    return composeFormulaCardSvg(activeRender, config);
  }, [activeRender, config]);

  const previewSvgDataUrl = useMemo(() => {
    if (!composedCard) return "";
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(composedCard.svg)}`;
  }, [composedCard]);

  const cleanedLatex = useMemo(
    () => stripMathDelimiters(config.latex),
    [config.latex]
  );
  const prettyLatex = useMemo(
    () => prettyFormatLatex(config.latex),
    [config.latex]
  );
  const unicodeText = useMemo(
    () => latexToUnicode(config.latex),
    [config.latex]
  );
  const englishText = useMemo(
    () => latexToPlainEnglish(config.latex),
    [config.latex]
  );
  const codeOutput = useMemo(() => latexToCode(config.latex), [config.latex]);
  const symbols = useMemo(() => analyzeLatexSymbols(config.latex), [config.latex]);

  const plainConvertedLatex = useMemo(
    () => plainMathToLatex(plainInput),
    [plainInput]
  );
  const extractedBlocks = useMemo(
    () => extractLatexBlocksFromText(batchText),
    [batchText]
  );

  const railPresets = useMemo<VisualPresetItem[]>(() => {
    return FORMULA_THEMES.map((t) => ({
      id: t.id,
      label: t.label,
      glyph: t.tag,
      bgHex: t.isTransparent ? "#ecebe6" : t.background,
      fgHex: t.foreground,
      accentHex: t.accent,
      monoGlyph: true,
    }));
  }, []);

  const handoffTargets = useMemo<ToolDefinition[]>(() => {
    return [
      "image-sticker",
      "design-mockup",
      "image-halftone",
      "pdf-from-image",
    ]
      .map((id) => getToolById(id))
      .filter((t): t is ToolDefinition => Boolean(t));
  }, []);

  const currentTheme = getFormulaTheme(config.theme);

  const handleInsertSnippet = useCallback((snippet: string) => {
    const el = editorRef.current;
    if (!el) {
      setConfig((prev) => ({ ...prev, latex: `${prev.latex} ${snippet}`.trim() }));
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const nextVal = el.value.slice(0, start) + snippet + el.value.slice(end);
    setConfig((prev) => ({ ...prev, latex: nextVal }));
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  }, []);

  const handleLoadTextFile = useCallback(async (file: File) => {
    try {
      const raw = await file.text();
      const blocks = extractLatexBlocksFromText(raw);
      if (blocks.length > 0) {
        setBatchText(raw);
        setInputMode("markdown-batch");
        patchConfig({
          latex: blocks[0]!.latex,
          title: file.name.replace(/\.[^.]+$/, ""),
        });
        setStatusMessage(
          `Extracted ${blocks.length} equation${blocks.length > 1 ? "s" : ""} from ${file.name}.`
        );
      } else if (raw.trim()) {
        setInputMode("latex");
        patchConfig({
          latex: raw.trim().slice(0, 8000),
          title: file.name.replace(/\.[^.]+$/, ""),
        });
        setStatusMessage(`Loaded LaTeX from ${file.name}.`);
      }
    } catch {
      setStatusMessage("Could not read dropped text file.");
    }
  }, [patchConfig]);

  const handleDownloadPng = useCallback(async () => {
    if (!composedCard || isExporting) return;
    setIsExporting(true);
    const canvas = document.createElement("canvas");
    try {
      await renderFormulaSvgToCanvas(
        canvas,
        composedCard,
        EXPORT_LONG_EDGE[exportQuality]
      );
      const blob = await canvasToPngBlob(canvas, exportQuality);
      if (!blob) throw new Error("Could not encode formula PNG.");
      const stem = sanitizePdfStem(config.title || "dittoh-formula");
      triggerBlobDownload(blob, `${stem}-${exportQuality.toLowerCase()}.png`);
      setStatusMessage(
        `Saved ${exportQuality} formula PNG (${canvas.width}x${canvas.height}, ${formatBytes(blob.size)}).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not export formula PNG."
      );
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      setIsExporting(false);
    }
  }, [composedCard, config.title, exportQuality, isExporting]);

  const handleCopyPng = useCallback(async () => {
    if (!composedCard) return;
    const canvas = document.createElement("canvas");
    try {
      await renderFormulaSvgToCanvas(canvas, composedCard, EXPORT_LONG_EDGE["2K"]);
      const ok = await copyCanvasToClipboard(canvas, "2K");
      if (ok) {
        setCopiedPng(true);
        setStatusMessage("Copied 2K formula PNG to clipboard.");
        window.setTimeout(() => setCopiedPng(false), 1600);
      } else {
        setStatusMessage("Clipboard image write unavailable; use Download PNG.");
      }
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }, [composedCard]);

  const handlePrepareHandoff = useCallback(async (): Promise<File[]> => {
    if (!composedCard) return [];
    const canvas = document.createElement("canvas");
    try {
      await renderFormulaSvgToCanvas(canvas, composedCard, EXPORT_LONG_EDGE["2K"]);
      const blob = await canvasToPngBlob(canvas, "2K");
      if (!blob) return [];
      const stem = sanitizePdfStem(config.title || "dittoh-formula");
      return [
        new File([blob], `${stem}-2k.png`, {
          type: "image/png",
        }),
      ];
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }, [composedCard, config.title]);

  const handleDownloadSvg = useCallback(() => {
    if (!composedCard) return;
    const blob = new Blob([composedCard.svg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const stem = sanitizePdfStem(config.title || "dittoh-formula");
    triggerBlobDownload(blob, `${stem}.svg`);
    setStatusMessage(
      `Saved standalone vector SVG (${composedCard.width}x${composedCard.height}, ${formatBytes(blob.size)}).`
    );
  }, [composedCard, config.title]);

  const handleCopySvg = useCallback(async () => {
    if (!composedCard) return;
    try {
      await navigator.clipboard?.writeText(composedCard.svg);
      setCopiedSvg(true);
      setStatusMessage("Copied standalone Vector SVG markup.");
      window.setTimeout(() => setCopiedSvg(false), 1500);
    } catch {
      setStatusMessage("Clipboard write blocked by browser.");
    }
  }, [composedCard]);

  const handleCopyMathMl = useCallback(async () => {
    if (!activeRender?.mathml) return;
    try {
      await navigator.clipboard?.writeText(activeRender.mathml);
      setCopiedMml(true);
      setStatusMessage("Copied native MathML ready to paste into Word or Pages.");
      window.setTimeout(() => setCopiedMml(false), 1500);
    } catch {
      setStatusMessage("Clipboard write blocked by browser.");
    }
  }, [activeRender]);

  const handleExportSpecPdf = useCallback(
    async (prefs: SpecSheetExportSelection) => {
      if (!composedCard || isPressingPdf) return;
      setIsPressingPdf(true);
      try {
        const aspectRatio = composedCard.width / Math.max(1, composedCard.height);
        const rasterW = 2200;
        const rasterH = Math.max(700, Math.round(rasterW / Math.max(0.5, aspectRatio)));
        const pngBytes = await svgStringToSpecSheetPngBytes(
          composedCard.svg,
          rasterW,
          rasterH
        );
        const bytes = await downloadSpecSheetPdf(
          {
            paper: prefs.paper,
            orientation: prefs.orientation,
            theme: prefs.theme,
            studioName: "LaTeX Formula Converter Studio",
            plateCode: "CH 02 / PLATE TX",
            title: config.title.trim() || "Typeset Formula",
            subtitle: englishText.slice(0, 96) || "Vector Math Specimen",
            notes: cleanedLatex.slice(0, 120),
            pngBytes,
            meta: [
              { label: "THEME", value: currentTheme.label },
              { label: "ASPECT", value: config.aspect.toUpperCase() },
              { label: "SCALE", value: `${config.scalePct}%` },
              { label: "SYMBOLS", value: `${symbols.length} macros` },
            ],
            swatches: currentTheme.isTransparent
              ? [
                  { label: "INK", hex: currentTheme.foreground },
                  { label: "ACCENT", hex: currentTheme.accent },
                ]
              : [
                  { label: "PAPER", hex: currentTheme.background },
                  { label: "INK", hex: currentTheme.foreground },
                  { label: "ACCENT", hex: currentTheme.accent },
                ],
          },
          config.title || "dittoh-formula"
        );
        setStatusMessage(
          `Pressed ${prefs.paper.toUpperCase()} Formula Spec Sheet PDF (${formatBytes(bytes)}).`
        );
      } catch (err) {
        setStatusMessage(
          err instanceof Error ? err.message : "Could not build formula spec PDF."
        );
      } finally {
        setIsPressingPdf(false);
      }
    },
    [
      cleanedLatex,
      composedCard,
      config.aspect,
      config.scalePct,
      config.title,
      currentTheme.accent,
      currentTheme.background,
      currentTheme.foreground,
      currentTheme.isTransparent,
      currentTheme.label,
      englishText,
      isPressingPdf,
      symbols.length,
    ]
  );

  return (
    <StudioShell
      toolId="docs-latex"
      sectionLabel="PDF & Documents"
      sectionHref="/tools#pdf"
      title="LaTeX Formula Converter & Studio"
      description="Turn raw LaTeX or plain math into crisp Vector SVGs, 4K slide cards, readable Unicode, spoken English, Word MathML, and runnable code locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Input Editor, Converters, Presets & OP-1 Dials */}
        <div className="space-y-4 lg:col-span-5">
          {/* Input Mode Switcher & Formula Editor */}
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingFile(true);
            }}
            onDragLeave={() => setDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingFile(false);
              const file = e.dataTransfer.files?.[0];
              if (file) {
                void handleLoadTextFile(file);
              }
            }}
            className={`space-y-3 rounded-[4px] border p-4 transition-colors ${
              draggingFile
                ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
                : "border-[var(--rule)] bg-[var(--card)]"
            }`}
          >
            {/* Mode Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
              <div
                role="tablist"
                aria-label="Formula input mode"
                className="flex flex-wrap gap-1"
              >
                {(
                  [
                    { id: "latex", label: "LaTeX Code" },
                    { id: "plain", label: "Plain Math -> LaTeX" },
                    { id: "markdown-batch", label: "Batch Extract" },
                  ] as const
                ).map((mode) => {
                  const active = inputMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setInputMode(mode.id)}
                      className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                        active
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--subtle)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {inputMode === "latex" && (
                <button
                  type="button"
                  onClick={() => {
                    const formatted = prettyFormatLatex(config.latex);
                    if (formatted) {
                      patchConfig({ latex: formatted });
                      setStatusMessage("Cleaned and indented LaTeX source.");
                    }
                  }}
                  className="rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  Pretty Format
                </button>
              )}
            </div>

            {/* Starter Formula Chips */}
            <div className="space-y-1.5">
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
                Starter Formulas
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FORMULA_STARTERS.map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    onClick={() => {
                      setInputMode("latex");
                      setPlainInput(starter.plainHint);
                      patchConfig({
                        latex: starter.latex,
                        title: starter.title,
                        equationNumber: starter.equationNumber,
                      });
                      setStatusMessage(`Loaded "${starter.title}" starter.`);
                    }}
                    className="min-h-[28px] rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--highlight)] hover:text-[var(--highlight-ink)]"
                  >
                    {starter.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode 1: Direct LaTeX Code Editor */}
            {inputMode === "latex" && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
                    Insert Snippet
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {LATEX_SNIPPETS.map((snip) => (
                      <button
                        key={snip.label}
                        type="button"
                        onClick={() => handleInsertSnippet(snip.insert)}
                        className="min-h-[28px] rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] px-2.5 py-1 font-mono text-[10.5px] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
                      >
                        {snip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="sr-only">LaTeX Formula Source</span>
                  <textarea
                    ref={editorRef}
                    rows={5}
                    value={config.latex}
                    onChange={(e) => patchConfig({ latex: e.target.value })}
                    placeholder={String.raw`Paste LaTeX here, e.g. x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`}
                    spellCheck={false}
                    className="w-full rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)] focus:border-[var(--highlight)]"
                  />
                </label>

                {!liveRender.ok && (
                  <div
                    role="status"
                    className="rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-3 py-2 font-mono text-[11px] text-[var(--highlight)]"
                  >
                    Syntax check: {liveRender.error}
                  </div>
                )}
              </div>
            )}

            {/* Mode 2: Plain Math / AsciiMath -> LaTeX Reverse Converter */}
            {inputMode === "plain" && (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    Type plain math or AsciiMath
                  </span>
                  <textarea
                    rows={3}
                    value={plainInput}
                    onChange={(e) => setPlainInput(e.target.value)}
                    placeholder="e.g. x = (-b +- sqrt(b^2 - 4ac)) / (2a) or sum_(i=1)^n x_i^2 / n"
                    spellCheck={false}
                    className="w-full rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)] focus:border-[var(--highlight)]"
                  />
                </label>
                <div className="space-y-1.5 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--op-blue)]">
                      Generated LaTeX
                    </span>
                    <button
                      type="button"
                      disabled={!plainConvertedLatex}
                      onClick={() => {
                        patchConfig({ latex: plainConvertedLatex });
                        setInputMode("latex");
                        setStatusMessage("Converted plain math into live LaTeX stage.");
                      }}
                      className="dittoh-btn border border-[var(--highlight)] bg-[var(--highlight)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--pure-white)] hover:opacity-90 disabled:opacity-50"
                    >
                      Load to Stage -&gt;
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs text-[var(--ink)]">
                    {plainConvertedLatex || "Type an expression above..."}
                  </pre>
                </div>
              </div>
            )}

            {/* Mode 3: Batch Extract from Markdown / AI Response */}
            {inputMode === "markdown-batch" && (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    Paste Markdown, notes, or AI response (or drop .md / .tex)
                  </span>
                  <textarea
                    rows={4}
                    value={batchText}
                    onChange={(e) => setBatchText(e.target.value)}
                    placeholder="Paste text with $...$, $$...$$, \(...\), or \[...\] formulas..."
                    className="w-full rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] p-2.5 font-mono text-[11.5px] leading-relaxed text-[var(--ink)] focus:border-[var(--highlight)]"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    Detected Formulas ({extractedBlocks.length})
                  </span>
                  {extractedBlocks.length === 0 ? (
                    <p className="font-mono text-xs text-[var(--muted-ink)]">
                      No delimited math blocks found yet. Wrap equations in $...$, $$...$$, or \[...\].
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {extractedBlocks.map((block, index) => (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() => {
                            patchConfig({
                              latex: block.latex,
                              displayMode: block.display,
                              equationNumber: `(${index + 1})`,
                            });
                            setStatusMessage(
                              `Loaded extracted formula #${index + 1} (${block.delimiter}).`
                            );
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-left transition-colors hover:border-[var(--highlight)]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-sans text-sm font-medium text-[var(--ink)]">
                              {latexToUnicode(block.latex) || block.latex}
                            </div>
                            <div className="truncate font-mono text-[10px] text-[var(--muted-ink)]">
                              {block.latex}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--op-blue)]">
                            {block.delimiter}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Visual Card Themes */}
          <VisualPresetRail
            title="Card Visual Themes"
            presets={railPresets}
            selectedId={config.theme}
            onSelect={(id) => patchConfig({ theme: id as FormulaThemeId })}
            columns={2}
          />

          {/* 4 OP-1 Hardware Dials */}
          <Op1EncoderStrip
            heading="Formula Stage Encoders"
            dials={[
              {
                label: "SCALE",
                channel: "orange",
                value: config.scalePct,
                min: 60,
                max: 180,
                step: 5,
                defaultValue: DEFAULT_FORMULA_CONFIG.scalePct,
                unit: "%",
                onChange: (next) => patchConfig({ scalePct: next }),
              },
              {
                label: "PAD",
                channel: "blue",
                value: config.paddingPx,
                min: 16,
                max: 128,
                step: 4,
                defaultValue: DEFAULT_FORMULA_CONFIG.paddingPx,
                unit: "px",
                onChange: (next) => patchConfig({ paddingPx: next }),
              },
              {
                label: "RAD",
                channel: "green",
                value: config.borderRadiusPx,
                min: 0,
                max: 16,
                step: 2,
                defaultValue: DEFAULT_FORMULA_CONFIG.borderRadiusPx,
                unit: "px",
                onChange: (next) => patchConfig({ borderRadiusPx: next }),
              },
              {
                label: "WEIGHT",
                channel: "ochre",
                value: config.strokeBoostPct,
                min: 0,
                max: 40,
                step: 5,
                defaultValue: DEFAULT_FORMULA_CONFIG.strokeBoostPct,
                unit: "%",
                onChange: (next) => patchConfig({ strokeBoostPct: next }),
              },
            ]}
          />

          {/* Card Metadata & Layout Controls */}
          <section className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-3.5">
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Card Frame &amp; Labels
            </span>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="space-y-1 sm:col-span-2">
                <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  Card Title
                </span>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => patchConfig({ title: e.target.value })}
                  placeholder="Optional equation title"
                  className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink)]"
                />
              </label>

              <label className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                  Eq. Number
                </span>
                <input
                  type="text"
                  value={config.equationNumber}
                  onChange={(e) => patchConfig({ equationNumber: e.target.value })}
                  placeholder="(1)"
                  className="w-full rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(["auto", "16:9", "4:3", "1:1"] as readonly FormulaAspect[]).map(
                  (asp) => (
                    <button
                      key={asp}
                      type="button"
                      aria-pressed={config.aspect === asp}
                      onClick={() => patchConfig({ aspect: asp })}
                      className={`rounded-[2px] border px-2 py-1 font-mono text-[10.5px] font-semibold uppercase transition-colors ${
                        config.aspect === asp
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {asp}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--ink)]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={config.displayMode}
                    onChange={(e) => patchConfig({ displayMode: e.target.checked })}
                    className="accent-[var(--highlight)]"
                  />
                  <span>Display</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={config.accentBar}
                    onChange={(e) => patchConfig({ accentBar: e.target.checked })}
                    className="accent-[var(--highlight)]"
                  />
                  <span>Accent</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={config.showGrid}
                    onChange={(e) => patchConfig({ showGrid: e.target.checked })}
                    className="accent-[var(--highlight)]"
                  />
                  <span>Grid</span>
                </label>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Live Vector Stage + Readable Converters + Symbol Anatomy */}
        <div className="space-y-4 lg:col-span-7">
          <StudioPlateFrame
            plateCode="CH 02 · PLATE TX"
            title="Live Vector Formula Stage"
            channel="blue"
            hint="Pure SVG path vector output · Zero external font downloads"
            readout={
              composedCard
                ? `${composedCard.width}x${composedCard.height} SVG · ${currentTheme.label.toUpperCase()}`
                : "READY"
            }
            topActions={
              <>
                <SpecSheetExportControl
                  label="Formula Spec PDF"
                  busy={isPressingPdf}
                  onExport={handleExportSpecPdf}
                />
                <RecipeShareControl
                  studioId="docs-latex"
                  label={config.title || "latex-formula"}
                  payload={config}
                  onImportPayload={(incoming) => {
                    setConfig(
                      sanitizeFormulaConfig(incoming, DEFAULT_FORMULA_CONFIG)
                    );
                  }}
                  onNotice={setStatusMessage}
                />
              </>
            }
            footer={
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <BottomExportDock
                    primaryLabel={`Download ${exportQuality} PNG`}
                    onDownload={handleDownloadPng}
                    downloading={isExporting}
                    downloadDisabled={!composedCard}
                    onCopy={handleCopyPng}
                    copyLabel="Copy PNG"
                    copied={copiedPng}
                    quality={exportQuality}
                    onQualityChange={setExportQuality}
                    onPrepareHandoff={handlePrepareHandoff}
                    sourceToolId="docs-latex"
                    handoffTargets={handoffTargets}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    disabled={!composedCard}
                    onClick={handleDownloadSvg}
                    className="dittoh-btn rounded-[2px] border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
                  >
                    Download Vector SVG
                  </button>
                  <button
                    type="button"
                    disabled={!composedCard}
                    onClick={() => void handleCopySvg()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
                  >
                    {copiedSvg ? "Copied SVG" : "Copy SVG"}
                  </button>
                  <button
                    type="button"
                    disabled={!activeRender?.mathml}
                    onClick={() => void handleCopyMathMl()}
                    className="dittoh-btn rounded-[2px] border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
                  >
                    {copiedMml ? "Copied Word MathML" : "Copy MathML (Word)"}
                  </button>
                </div>

                <p className="text-center font-mono text-[11px] text-[var(--muted-ink)]">
                  {statusMessage}
                </p>
              </div>
            }
          >
            <div
              data-theme-preserve="true"
              className="flex min-h-[240px] w-full items-center justify-center overflow-auto rounded-[4px] border border-[var(--rule)] p-4 sm:p-6"
              style={
                currentTheme.isTransparent
                  ? {
                      backgroundImage:
                        "linear-gradient(45deg, rgba(24,25,27,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(24,25,27,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(24,25,27,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(24,25,27,0.06) 75%)",
                      backgroundSize: "16px 16px",
                      backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                      backgroundColor: "#f4f3ee",
                    }
                  : {
                      backgroundColor: "var(--subtle)",
                    }
              }
            >
              {composedCard && previewSvgDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewSvgDataUrl}
                  alt={englishText || config.title || "Typeset LaTeX formula"}
                  width={composedCard.width}
                  height={composedCard.height}
                  className="h-auto max-h-[460px] w-auto max-w-full object-contain"
                />
              ) : (
                <span className="font-mono text-xs text-[var(--muted-ink)]">
                  Enter a LaTeX formula to preview.
                </span>
              )}
            </div>
          </StudioPlateFrame>

          <LatexReadableOutputs
            cleanedLatex={cleanedLatex}
            prettyLatex={prettyLatex}
            unicodeText={unicodeText}
            englishText={englishText}
            mathmlText={activeRender?.mathml ?? ""}
            codeOutput={codeOutput}
            symbols={symbols}
            onCopyNotice={setStatusMessage}
          />
        </div>
      </div>
    </StudioShell>
  );
}
