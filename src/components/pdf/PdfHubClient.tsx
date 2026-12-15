"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import { detectToolsForDroppedFiles } from "@/lib/tools/omni-detect";
import { getPdfTools, type ToolDefinition } from "@/lib/tools/registry";

export function PdfHubClient() {
  const router = useRouter();
  const pdfTools = getPdfTools();
  const [staged, setStaged] = useState<File[]>([]);

  const matchedTools = detectToolsForDroppedFiles(staged).filter(
    (t) => t.category === "pdf"
  );

  const launchWithFiles = (tool: ToolDefinition) => {
    stageHandoffFiles(staged, {
      sourceToolId: "pdf-hub",
      targetToolId: tool.id,
    });
    router.push(tool.href);
  };

  return (
    <StudioShell
      toolId="pdf-hub"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF & Document Studio"
      description="Complete PDF utilities running 100% locally in your browser with zero file uploads."
    >
      <div className="space-y-8">
        <PdfDropzone
          accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,image/avif"
          multiple
          label="Drop PDF files or images to jump straight into a tool"
          hint="PDF, PNG, JPG, WebP, or AVIF - stays strictly on your device"
          buttonLabel="Select PDF or Images"
          onFiles={setStaged}
        />

        {staged.length > 0 && (
          <div className="space-y-3 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--panel)] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-[var(--ink)]">
                Ready ({staged.length} file{staged.length > 1 ? "s" : ""}):{" "}
                <span className="text-[var(--muted-ink)]">
                  {staged
                    .slice(0, 3)
                    .map((f) => f.name)
                    .join(", ")}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setStaged([])}
                className="font-mono text-[11px] text-[var(--muted-ink)] underline hover:text-[var(--ink)]"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {matchedTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => launchWithFiles(tool)}
                  className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-2 font-mono text-xs text-[var(--ink)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[var(--pure-white)]"
                >
                  Open in {tool.shortTitle} -&gt;
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pdfTools.map((tool, index) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="dittoh-shadow-sm group flex flex-col justify-between gap-4 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[var(--highlight)]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[var(--highlight)]">
                    0{index + 1}
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase text-[var(--op-green)]">
                    Local / 0 KB
                  </span>
                </div>
                <h2 className="font-sticker text-xl font-normal text-[var(--highlight)]">
                  {tool.title}
                </h2>
                <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
                  {tool.description}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--highlight)]">
                Open tool -&gt;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </StudioShell>
  );
}
