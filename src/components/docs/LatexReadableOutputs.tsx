"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "@/components/BrandMark";
import {
  wrapLatexForTarget,
  type FormulaCodeOutput,
  type LatexSymbolBreakdown,
} from "@/lib/docs/latex-readable";

type OutputTabId = "unicode" | "english" | "latex" | "mathml" | "code";

interface LatexReadableOutputsProps {
  cleanedLatex: string;
  prettyLatex: string;
  unicodeText: string;
  englishText: string;
  mathmlText: string;
  codeOutput: FormulaCodeOutput;
  symbols: readonly LatexSymbolBreakdown[];
  onCopyNotice: (msg: string) => void;
}

const OUTPUT_TABS: readonly { id: OutputTabId; label: string }[] = [
  { id: "unicode", label: "Clean Unicode" },
  { id: "english", label: "Plain English" },
  { id: "latex", label: "Clean LaTeX" },
  { id: "mathml", label: "Word / MathML" },
  { id: "code", label: "Code (JS / Py)" },
];

export function LatexReadableOutputs({
  cleanedLatex,
  prettyLatex,
  unicodeText,
  englishText,
  mathmlText,
  codeOutput,
  symbols,
  onCopyNotice,
}: LatexReadableOutputsProps) {
  const [activeTab, setActiveTab] = useState<OutputTabId>("unicode");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [latexWrap, setLatexWrap] = useState<
    "markdown-block" | "markdown-inline" | "notion" | "overleaf"
  >("markdown-block");

  const copyText = async (key: string, text: string, label: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      onCopyNotice(`Copied ${label} to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      onCopyNotice("Clipboard access was blocked by the browser.");
    }
  };

  const formattedLatexOutput = cleanedLatex
    ? wrapLatexForTarget(cleanedLatex, latexWrap)
    : "";

  return (
    <div className="space-y-4">
      {/* Readable Conversions Tabs */}
      <section className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
          <div className="space-y-0.5">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
              Readable Formula Outputs
            </h2>
            <p className="text-xs text-[var(--muted-ink)]">
              Copy this formula as readable Unicode, spoken English, formatted LaTeX, Word MathML, or code.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Readable formula output formats"
          className="mb-3.5 flex flex-wrap gap-1.5"
        >
          {OUTPUT_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--subtle)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "unicode" && (
          <div className="space-y-2.5">
            <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-4">
              <pre className="overflow-x-auto whitespace-pre-wrap break-words font-sans text-lg font-medium leading-relaxed text-[var(--ink)] sm:text-xl">
                {unicodeText || "Enter a formula to generate clean Unicode."}
              </pre>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
                Ready for Slack, WhatsApp, email, READMEs, and code comments.
              </span>
              <button
                type="button"
                onClick={() => void copyText("unicode", unicodeText, "Unicode formula")}
                className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90"
              >
                {copiedKey === "unicode" ? (
                  <IconCheck className="h-3.5 w-3.5" />
                ) : (
                  <IconCopy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === "unicode" ? "Copied" : "Copy Unicode"}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "english" && (
          <div className="space-y-2.5">
            <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-4">
              <p className="font-sans text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                {englishText || "Enter a formula to generate a plain-English reading."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
                Great for understanding unfamiliar math, study notes, and image alt text.
              </span>
              <button
                type="button"
                onClick={() => void copyText("english", englishText, "Plain English reading")}
                className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90"
              >
                {copiedKey === "english" ? (
                  <IconCheck className="h-3.5 w-3.5" />
                ) : (
                  <IconCopy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === "english" ? "Copied" : "Copy Reading"}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "latex" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "markdown-block", label: "Markdown $$" },
                  { id: "markdown-inline", label: "Inline $" },
                  { id: "notion", label: "Notion" },
                  { id: "overleaf", label: "Overleaf" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={latexWrap === opt.id}
                  onClick={() => setLatexWrap(opt.id)}
                  className={`whitespace-nowrap rounded-[2px] border px-2 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                    latexWrap === opt.id
                      ? "border-[var(--highlight)] bg-[var(--highlight-soft)] text-[var(--highlight)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-3.5 font-mono text-xs leading-relaxed text-[var(--ink)]">
              {formattedLatexOutput || prettyLatex || "No LaTeX loaded."}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
                Cleaned and indented source ready for GitHub, Obsidian, Notion, or Overleaf.
              </span>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "latex",
                    formattedLatexOutput || prettyLatex,
                    "formatted LaTeX"
                  )
                }
                className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90"
              >
                {copiedKey === "latex" ? (
                  <IconCheck className="h-3.5 w-3.5" />
                ) : (
                  <IconCopy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === "latex" ? "Copied" : "Copy LaTeX"}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "mathml" && (
          <div className="space-y-2.5">
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-3.5 font-mono text-[11px] leading-relaxed text-[var(--ink)]">
              {mathmlText || "Enter valid LaTeX to generate native MathML."}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
                Paste directly into Microsoft Word or Apple Pages as an editable native equation.
              </span>
              <button
                type="button"
                disabled={!mathmlText}
                onClick={() => void copyText("mathml", mathmlText, "Word MathML")}
                className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
              >
                {copiedKey === "mathml" ? (
                  <IconCheck className="h-3.5 w-3.5" />
                ) : (
                  <IconCopy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === "mathml" ? "Copied" : "Copy MathML"}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "code" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2 rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--op-ochre)]">
                  JavaScript / TS
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText("code-js", codeOutput.javascript, "JavaScript expression")
                  }
                  className="rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  {copiedKey === "code-js" ? "Copied" : "Copy JS"}
                </button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--ink)]">
                {codeOutput.javascript || "No expression"}
              </pre>
            </div>

            <div className="space-y-2 rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--op-blue)]">
                  Python / Math
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText("code-py", codeOutput.python, "Python expression")
                  }
                  className="rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  {copiedKey === "code-py" ? "Copied" : "Copy Python"}
                </button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--ink)]">
                {codeOutput.python || "No expression"}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* Formula Symbol Anatomy Glossary */}
      <section className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
            Symbol &amp; Macro Breakdown
          </h2>
          <span className="font-mono text-[10.5px] text-[var(--muted-ink)]">
            {symbols.length} {symbols.length === 1 ? "symbol" : "symbols"} detected
          </span>
        </div>

        {symbols.length === 0 ? (
          <p className="font-mono text-xs text-[var(--muted-ink)]">
            Standard arithmetic expression. Add Greek letters, fractions, sums, or integrals to inspect symbol meanings.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {symbols.map((sym) => (
              <div
                key={sym.command}
                className="flex items-start gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-[var(--rule)] bg-[var(--card)] font-sans text-base font-semibold text-[var(--highlight)]">
                  {sym.unicode}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-xs font-bold text-[var(--ink)]">
                      {sym.command}
                    </code>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--muted-ink)]">
                      {sym.category}
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-snug text-[var(--muted-ink)]">
                    {sym.meaning}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
