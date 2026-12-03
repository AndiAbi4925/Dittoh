"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getPdfTools, type ToolDefinition } from "@/lib/tools/registry";

interface StudioShellProps {
  toolId: string;
  sectionLabel: string;
  sectionHref: string;
  title: string;
  description: string;
  showPdfNav?: boolean;
  executionMode?: "local-offline" | "network-assist";
  children: React.ReactNode;
}

export function StudioShell({
  toolId,
  sectionLabel,
  sectionHref,
  title,
  description,
  showPdfNav = false,
  executionMode = "local-offline",
  children,
}: StudioShellProps) {
  const pdfTools = showPdfNav ? getPdfTools() : [];
  const isNetworkAssist = executionMode === "network-assist";

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#ffffff] text-[#000000]">
      <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-4 border-b border-[#e5e5e5] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 font-mono text-xs text-[#525252]"
            >
              <Link href="/tools" className="hover:text-[#000000]">
                Tools
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={sectionHref} className="hover:text-[#000000]">
                {sectionLabel}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#000000]">{title}</span>
            </nav>

            <span
              className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider ${
                isNetworkAssist
                  ? "border-[#d71921] bg-[#f4f4f4] text-[#d71921]"
                  : "border-[#d4d4d4] bg-[#f4f4f4] text-[#000000]"
              }`}
            >
              <span
                className={`inline-block h-2 w-2 ${
                  isNetworkAssist ? "bg-[#d71921]" : "bg-[#000000]"
                }`}
                aria-hidden="true"
              />
              <span>{isNetworkAssist ? "Network Assist" : "Local / Offline"}</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl tracking-tight text-[#000000] sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#525252]">
              {description}
            </p>
          </div>

          {showPdfNav && (
            <div
              aria-label="PDF Studio tools"
              className="flex flex-wrap items-center gap-1.5 pt-1"
            >
              {pdfTools.map((tool) => {
                const active = tool.id === toolId;
                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className={`rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                      active
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#525252] hover:border-[#000000] hover:text-[#000000]"
                    }`}
                  >
                    {tool.shortTitle}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}

export function HandoffBar({
  files,
  sourceToolId,
  targets,
  label = "Continue with output in another Dittoh tool",
}: {
  files: File[];
  sourceToolId: string;
  targets: ToolDefinition[];
  label?: string;
}) {
  const router = useRouter();

  if (files.length === 0 || targets.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <span className="block font-mono text-[11px] uppercase tracking-wider text-[#525252]">
            Zero-upload handoff
          </span>
          <p className="text-xs text-[#000000]">{label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {targets.map((target) => (
            <button
              key={target.id}
              type="button"
              onClick={() => {
                stageHandoffFiles(files, {
                  sourceToolId,
                  targetToolId: target.id,
                });
                router.push(target.href);
              }}
              className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-1.5 font-mono text-[11px] text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
            >
              <span>{target.shortTitle}</span>
              <span aria-hidden="true">-&gt;</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
