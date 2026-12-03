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
      description="Seven complete PDF utilities running 100% locally in your browser with zero file uploads and full offline support."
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
          <div className="space-y-3 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-[#000000]">
                Ready ({staged.length} file{staged.length > 1 ? "s" : ""}):{" "}
                <span className="text-[#525252]">
                  {staged
                    .slice(0, 3)
                    .map((f) => f.name)
                    .join(", ")}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setStaged([])}
                className="font-mono text-[11px] text-[#525252] underline hover:text-[#000000]"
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
                  className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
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
              className="group flex flex-col justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 transition-colors hover:border-[#000000] hover:bg-[#f4f4f4]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[#d71921]">
                    0{index + 1}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#525252]">
                    Offline Ready
                  </span>
                </div>
                <h2 className="font-sans text-base font-medium text-[#000000]">
                  {tool.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#525252]">
                  {tool.description}
                </p>
              </div>
              <span className="font-mono text-xs text-[#000000] group-hover:text-[#d71921]">
                Open tool -&gt;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </StudioShell>
  );
}
