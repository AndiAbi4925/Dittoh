"use client";

import JSZip from "jszip";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  CONVERTIBLE_FORMATS,
  FILE_TO_MD_ACCEPT_STRING,
  computeMarkdownStats,
  convertFileToMarkdown,
  type MarkdownConversionResult,
  type ToMarkdownOptions,
} from "@/lib/docs/to-markdown-engine";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { extractPdfTextPages } from "@/lib/pdf/pdf-renderer";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";

type PreviewMode = "raw" | "preview" | "split";

interface SafeMarkdownBlock {
  kind: "h1" | "h2" | "h3" | "p" | "ul" | "ol" | "quote" | "code" | "hr" | "table";
  content?: string;
  items?: string[];
  rows?: string[][];
}

function parseSafeMarkdownBlocks(md: string): SafeMarkdownBlock[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: SafeMarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push({ kind: "code", content: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule or YAML frontmatter fence
    if (/^---+$/.test(trimmed)) {
      blocks.push({ kind: "hr" });
      i += 1;
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push({ kind: "h3", content: trimmed.slice(4) });
      i += 1;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push({ kind: "h2", content: trimmed.slice(3) });
      i += 1;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push({ kind: "h1", content: trimmed.slice(2) });
      i += 1;
      continue;
    }

    // GFM Table
    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      (lines[i + 1] ?? "").trim().startsWith("|") &&
      /^\|[\s:|-]+\|$/.test((lines[i + 1] ?? "").trim())
    ) {
      const rows: string[][] = [];
      const parseRow = (line: string) =>
        line
          .trim()
          .slice(1, -1)
          .split("|")
          .map((cell) => cell.replace(/\\\|/g, "|").trim());
      rows.push(parseRow(trimmed));
      i += 2; // Skip separator line
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        rows.push(parseRow(lines[i] ?? ""));
        i += 1;
      }
      blocks.push({ kind: "table", rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const qLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        qLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ kind: "quote", content: qLines.join(" ") });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ kind: "ol", items });
      continue;
    }

    // Paragraph
    const pLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !/^(#{1,6}\s|```|---+$|\||>\s|[-*]\s|\d+\.\s)/.test((lines[i] ?? "").trim())
    ) {
      pLines.push((lines[i] ?? "").trim());
      i += 1;
    }
    blocks.push({ kind: "p", content: pLines.join(" ") });
  }

  return blocks;
}

function SafeMarkdownPreview({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parseSafeMarkdownBlocks(markdown), [markdown]);

  if (blocks.length === 0) {
    return (
      <p className="font-mono text-xs text-[#525252]">
        Nothing to preview yet.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed text-[#000000]">
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case "h1":
            return (
              <h2
                key={idx}
                className="border-b border-[#e5e5e5] pb-1 font-display text-xl tracking-tight text-[#000000]"
              >
                {block.content}
              </h2>
            );
          case "h2":
            return (
              <h3
                key={idx}
                className="pt-1 font-sans text-base font-semibold text-[#000000]"
              >
                {block.content}
              </h3>
            );
          case "h3":
            return (
              <h4
                key={idx}
                className="font-sans text-sm font-semibold text-[#000000]"
              >
                {block.content}
              </h4>
            );
          case "hr":
            return <hr key={idx} className="border-[#d4d4d4]" />;
          case "code":
            return (
              <pre
                key={idx}
                className="overflow-x-auto rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-3 font-mono text-xs text-[#000000]"
              >
                <code>{block.content}</code>
              </pre>
            );
          case "quote":
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-[#d71921] bg-[#f4f4f4] px-3 py-2 text-xs text-[#525252]"
              >
                {block.content}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={idx} className="list-disc space-y-1 pl-5 text-xs">
                {(block.items ?? []).map((item, li) => (
                  <li key={li}>{item}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={idx} className="list-decimal space-y-1 pl-5 text-xs">
                {(block.items ?? []).map((item, li) => (
                  <li key={li}>{item}</li>
                ))}
              </ol>
            );
          case "table": {
            const rows = block.rows ?? [];
            const header = rows[0] ?? [];
            const body = rows.slice(1);
            return (
              <div
                key={idx}
                className="overflow-x-auto rounded-[2px] border border-[#d4d4d4]"
              >
                <table className="w-full border-collapse text-left font-mono text-[11px]">
                  <thead className="bg-[#f4f4f4]">
                    <tr>
                      {header.map((cell, ci) => (
                        <th
                          key={ci}
                          className="border-b border-[#d4d4d4] px-2.5 py-1.5 font-medium text-[#000000]"
                        >
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e5e5]">
                    {body.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className="px-2.5 py-1.5 text-[#525252]"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          default:
            return (
              <p key={idx} className="text-xs leading-relaxed text-[#000000]">
                {block.content}
              </p>
            );
        }
      })}
    </div>
  );
}

export function FileToMarkdownStudio() {
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [results, setResults] = useState<MarkdownConversionResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [editedMap, setEditedMap] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<PreviewMode>("split");

  const [options, setOptions] = useState<ToMarkdownOptions>({
    includeFrontmatter: false,
    includePageBreaks: true,
    includeSubtitleTimestamps: true,
    jsonMode: "structured",
  });

  const [isConverting, setIsConverting] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runConversion = useCallback(
    async (filesToConvert: File[], opts: ToMarkdownOptions) => {
      if (filesToConvert.length === 0) return;
      setIsConverting(true);
      setError(null);
      setStatusText(
        `Converting ${filesToConvert.length} file${filesToConvert.length > 1 ? "s" : ""} locally...`
      );

      const converted: MarkdownConversionResult[] = [];
      const failedNames: string[] = [];

      for (let i = 0; i < filesToConvert.length; i++) {
        const file = filesToConvert[i];
        if (!file) continue;
        try {
          const res = await convertFileToMarkdown(file, opts, {
            extractPdfPages: (bytes) => extractPdfTextPages(bytes),
          });
          converted.push(res);
        } catch (err) {
          failedNames.push(
            `${file.name}: ${err instanceof Error ? err.message : "Conversion failed"}`
          );
        }
      }

      setResults(converted);
      setEditedMap({});
      setActiveIndex(0);
      setIsConverting(false);

      if (failedNames.length > 0) {
        setError(failedNames.join(" | "));
      }
      if (converted.length > 0) {
        setStatusText(
          `Converted ${converted.length} file${converted.length > 1 ? "s" : ""} to Markdown locally.`
        );
      } else {
        setStatusText(null);
      }
    },
    []
  );

  const handleFilesAdded = useCallback(
    (incoming: File[]) => {
      if (incoming.length === 0) return;
      setSourceFiles(incoming);
      void runConversion(incoming, options);
    },
    [options, runConversion]
  );

  useEffect(() => {
    const staged = consumeHandoffFiles("docs-to-markdown");
    if (staged.length > 0) {
      const timer = window.setTimeout(() => {
        handleFilesAdded(staged);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateOptions = (patch: Partial<ToMarkdownOptions>) => {
    const next = { ...options, ...patch };
    setOptions(next);
    if (sourceFiles.length > 0) {
      void runConversion(sourceFiles, next);
    }
  };

  const activeResult = results[activeIndex] ?? null;
  const activeKey = activeResult ? `${activeIndex}:${activeResult.fileName}` : "";
  const activeMarkdown = activeResult
    ? (editedMap[activeKey] ?? activeResult.markdown)
    : "";

  const liveStats = useMemo(
    () => computeMarkdownStats(activeMarkdown),
    [activeMarkdown]
  );

  const handleCopy = async () => {
    if (!activeMarkdown) return;
    await navigator.clipboard?.writeText(activeMarkdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadActive = () => {
    if (!activeResult) return;
    const blob = new Blob([activeMarkdown], {
      type: "text/markdown;charset=utf-8",
    });
    triggerBlobDownload(blob, activeResult.outputFileName);
  };

  const handleDownloadZip = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    results.forEach((res, idx) => {
      const key = `${idx}:${res.fileName}`;
      const content = editedMap[key] ?? res.markdown;
      zip.file(res.outputFileName, content);
    });
    const zipBlob = await zip.generateAsync({ type: "blob" });
    triggerBlobDownload(zipBlob, "dittoh-markdown-bundle.zip");
  };

  const handleLoadSample = (kind: "html" | "csv" | "json") => {
    const samples: Record<
      "html" | "csv" | "json",
      { name: string; type: string; body: string }
    > = {
      html: {
        name: "release-notes.html",
        type: "text/html",
        body: `<h1>Dittoh Creative Suite</h1><p>Convert <strong>14 file formats</strong> into clean <em>Markdown</em> right in your browser.</p><ul><li>Zero server uploads</li><li>Full offline support</li></ul><table><tr><th>Format</th><th>Output</th></tr><tr><td>DOCX / PDF</td><td>Headings + Tables</td></tr><tr><td>CSV / XLSX</td><td>GFM Tables</td></tr></table>`,
      },
      csv: {
        name: "project-roadmap.csv",
        type: "text/csv",
        body: `Milestone,Studio,Status,Offline Ready\nPhase 1,PDF Suite (7 tools),Live,Yes\nPhase 2,Video Captions & Audio,Live,Yes\nPhase 3,Colour Atlas & Zines,Live,Yes\nPhase 4,File to Markdown,Live,Yes`,
      },
      json: {
        name: "design-tokens.json",
        type: "application/json",
        body: JSON.stringify(
          {
            brand: "Dittoh",
            version: "3.2",
            palette: [
              { token: "ink", hex: "#000000", role: "Primary text" },
              { token: "paper", hex: "#ffffff", role: "Canvas background" },
              { token: "accent", hex: "#d71921", role: "Swiss signal red" },
            ],
          },
          null,
          2
        ),
      },
    };
    const s = samples[kind];
    const file = new File([s.body], s.name, { type: s.type });
    handleFilesAdded([file]);
  };

  return (
    <StudioShell
      toolId="docs-to-markdown"
      sectionLabel="PDF & Documents"
      sectionHref="/tools"
      title="File to Markdown Studio"
      description="Convert PDF, Word (DOCX), PowerPoint (PPTX), Excel (XLSX), EPUB, HTML, CSV, TSV, JSON, SRT/VTT, RTF, EML, XML, or TXT into clean GitHub-Flavored Markdown locally."
    >
      <div className="space-y-6">
        {/* Dropzone + Sample Quick Loaders */}
        <div className="space-y-3">
          <PdfDropzone
            accept={FILE_TO_MD_ACCEPT_STRING}
            multiple
            label={
              sourceFiles.length > 0
                ? `Loaded ${sourceFiles.length} file${sourceFiles.length > 1 ? "s" : ""}: ${sourceFiles
                    .slice(0, 3)
                    .map((f) => f.name)
                    .join(", ")}${sourceFiles.length > 3 ? ` +${sourceFiles.length - 3} more` : ""}`
                : "Drop PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, JSON, SRT, RTF, or EML files"
            }
            hint="Single or batch conversion - stays strictly on your device and works offline"
            buttonLabel={sourceFiles.length > 0 ? "Choose New Files" : "Choose Files"}
            onFiles={handleFilesAdded}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] px-4 py-2.5">
            <span className="font-mono text-[11px] text-[#525252]">
              Want to test right away? Load a sample file:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["html", "csv", "json"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => handleLoadSample(kind)}
                  className="border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1 font-mono text-[11px] uppercase text-[#000000] hover:border-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  Sample .{kind}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Conversion Options Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4">
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#000000]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={options.includeFrontmatter}
                onChange={(e) =>
                  updateOptions({ includeFrontmatter: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-[#000000]"
              />
              <span>YAML Frontmatter</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={options.includePageBreaks}
                onChange={(e) =>
                  updateOptions({ includePageBreaks: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-[#000000]"
              />
              <span>PDF Page Dividers</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={options.includeSubtitleTimestamps}
                onChange={(e) =>
                  updateOptions({
                    includeSubtitleTimestamps: e.target.checked,
                  })
                }
                className="h-3.5 w-3.5 accent-[#000000]"
              />
              <span>SRT/VTT Timestamps</span>
            </label>
          </div>

          <label className="flex items-center gap-2 font-mono text-xs text-[#525252]">
            <span>JSON Mode:</span>
            <select
              value={options.jsonMode}
              onChange={(e) =>
                updateOptions({
                  jsonMode:
                    e.target.value === "codeblock" ? "codeblock" : "structured",
                })
              }
              className="rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-1.5 font-mono text-xs text-[#000000] focus:border-[#000000] focus:outline-none"
            >
              <option value="structured">Tables &amp; Sections</option>
              <option value="codeblock">Fenced JSON Block</option>
            </select>
          </label>
        </div>

        {statusText && (
          <p className="rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-4 py-2.5 font-mono text-xs text-[#000000]">
            {isConverting ? "Working... " : ""}
            {statusText}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-[2px] border border-[#d71921] bg-[#f4f4f4] px-4 py-2.5 font-mono text-xs text-[#d71921]"
          >
            {error}
          </p>
        )}

        {/* Converted Markdown Output Workspace */}
        {activeResult && (
          <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#ffffff] p-4 sm:p-5">
            {/* Multi-file Selector Strip */}
            {results.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {results.map((res, idx) => (
                    <button
                      key={`${res.fileName}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        idx === activeIndex
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#f4f4f4] text-[#000000] hover:border-[#000000]"
                      }`}
                    >
                      {res.outputFileName}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadZip()}
                  className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-1.5 font-mono text-[11px] text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  Download All ({results.length}) .ZIP
                </button>
              </div>
            )}

            {/* Output Toolbar & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="border border-[#000000] bg-[#000000] px-2 py-0.5 uppercase text-[#ffffff]">
                  {activeResult.format}
                </span>
                <span className="text-[#000000]">{activeResult.outputFileName}</span>
                <span className="text-[#525252]">
                  {liveStats.wordCount.toLocaleString()} words ·{" "}
                  {liveStats.charCount.toLocaleString()} chars · ~
                  {liveStats.estimatedTokens.toLocaleString()} tokens
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-[#d4d4d4]">
                  {(
                    [
                      { id: "raw", label: "Raw .md" },
                      { id: "split", label: "Split" },
                      { id: "preview", label: "Preview" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className={`px-2.5 py-1.5 font-mono text-[11px] ${
                        viewMode === mode.id
                          ? "bg-[#000000] text-[#ffffff]"
                          : "bg-[#ffffff] text-[#525252] hover:text-[#000000]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-1.5 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  {copied ? "Copied" : "Copy .md"}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadActive}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-3.5 py-1.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                >
                  Download .md
                </button>
              </div>
            </div>

            {activeResult.warnings.length > 0 && (
              <div className="rounded-[2px] border border-[#d71921] bg-[#f4f4f4] p-3 font-mono text-xs text-[#d71921]">
                {activeResult.warnings.join(" ")}
              </div>
            )}

            {/* Editor & Safe Preview Panes */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                viewMode === "split" ? "lg:grid-cols-2" : ""
              }`}
            >
              {(viewMode === "raw" || viewMode === "split") && (
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                    Markdown Source (Editable)
                  </span>
                  <textarea
                    aria-label="Converted Markdown source"
                    value={activeMarkdown}
                    onChange={(e) =>
                      setEditedMap((prev) => ({
                        ...prev,
                        [activeKey]: e.target.value,
                      }))
                    }
                    rows={18}
                    className="h-[460px] w-full resize-y rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-3.5 font-mono text-xs leading-relaxed text-[#000000] focus:border-[#000000] focus:bg-[#ffffff] focus:outline-none"
                  />
                </div>
              )}

              {(viewMode === "preview" || viewMode === "split") && (
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                    Rendered Preview
                  </span>
                  <div className="h-[460px] overflow-y-auto rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4">
                    <SafeMarkdownPreview markdown={activeMarkdown} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Supported Formats Reference Grid */}
        <div className="space-y-3 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#000000]">
              Supported Formats ({CONVERTIBLE_FORMATS.length} Families · 100% Local)
            </h2>
            <span className="font-mono text-[11px] text-[#525252]">
              Ready for Obsidian, Notion, GitHub, and LLM prompts
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {CONVERTIBLE_FORMATS.map((fmt) => (
              <div
                key={fmt.id}
                className="space-y-1 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-medium text-[#000000]">
                    {fmt.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#d71921]">
                    {fmt.extensions.join(" ")}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#525252]">
                  {fmt.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
