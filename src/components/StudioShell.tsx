"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconSendPipe } from "@/components/BrandMark";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { SuiteSidebar } from "@/components/studio/SuiteSidebar";
import { getChannelSpecForCategory } from "@/lib/design/tokens-v4";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import {
  getPdfTools,
  getToolById,
  type ToolDefinition,
} from "@/lib/tools/registry";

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
  const toolMeta = getToolById(toolId);
  const channelSpec = getChannelSpecForCategory(toolMeta?.category ?? "image");

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-5 py-5 sm:px-6 sm:py-7 xl:flex-row xl:items-start">
        <SuiteSidebar activeToolId={toolId} activeTitle={title} />

        <div className="min-w-0 flex-1">
          <div className="mb-6 space-y-4 border-b border-[var(--rule)] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <nav
                aria-label="Breadcrumb"
                className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]"
              >
                <span className="whitespace-nowrap" style={{ color: channelSpec.inkCssVar }}>
                  {channelSpec.code}
                </span>
                <span aria-hidden="true">/</span>
                <Link
                  href="/tools"
                  className="inline-flex min-h-[24px] items-center whitespace-nowrap hover:text-[var(--ink)]"
                >
                  Studios
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                  href={sectionHref}
                  className="inline-flex min-h-[24px] items-center whitespace-nowrap hover:text-[var(--ink)]"
                >
                  {sectionLabel}
                </Link>
              </nav>

              {isNetworkAssist && (
                <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--highlight-ink)]">
                  Network Assist
                </span>
              )}
            </div>

            <div className="space-y-3 pt-1">
              <StickerRibbon
                as="h1"
                channel={channelSpec.id}
                size="sm"
                tiltDeg={-1.2}
              >
                {title}
              </StickerRibbon>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted-ink)]">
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
                      className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-[var(--highlight-fill)] bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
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
    </div>
  );
}

export function HandoffBar({
  files,
  sourceToolId,
  targets,
  label = "Continue with this output in another Dittoh studio",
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
    <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <span className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
            Zero-upload handoff
          </span>
          <p className="text-xs text-[var(--ink)]">{label}</p>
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
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--highlight-fill)] hover:bg-[var(--highlight-fill)] hover:text-[var(--pure-white)]"
            >
              <span>{target.shortTitle}</span>
              <IconSendPipe className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
