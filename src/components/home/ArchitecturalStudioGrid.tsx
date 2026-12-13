"use client";

import Link from "next/link";
import { getChannelSpecForCategory } from "@/lib/design/tokens-v4";
import type { ToolDefinition } from "@/lib/tools/registry";

export type HomeFilter = "all" | "pdf" | "image" | "media" | "design" | "ascii";

interface ArchitecturalStudioGridProps {
  tools: readonly ToolDefinition[];
  allCount: number;
  activeTab: HomeFilter;
  onTabChange: (tab: HomeFilter) => void;
  counts: Record<HomeFilter, number>;
  onResetSearch?: () => void;
  hasActiveSearch?: boolean;
}

const FILTER_TABS: readonly { id: HomeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pdf", label: "PDF & Docs" },
  { id: "image", label: "Photo & FX" },
  { id: "media", label: "Video & Audio" },
  { id: "design", label: "Design & Print" },
  { id: "ascii", label: "ASCII" },
] as const;

export function ArchitecturalStudioGrid({
  tools,
  allCount,
  activeTab,
  onTabChange,
  counts,
  onResetSearch,
  hasActiveSearch = false,
}: ArchitecturalStudioGridProps) {
  return (
    <section
      id="studios"
      className="border-b border-[var(--rule)] bg-[var(--card)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--highlight)]">
                {allCount} Local Studios
              </span>
              <Link
                href="/studio/design/isometric"
                className="whitespace-nowrap font-mono text-[11px] font-medium text-[var(--muted-ink)] underline underline-offset-4 hover:text-[var(--ink)]"
              >
                Isometric Lab -&gt;
              </Link>
              <Link
                href="/guide"
                className="whitespace-nowrap font-mono text-[11px] font-medium text-[var(--muted-ink)] underline underline-offset-4 hover:text-[var(--ink)]"
              >
                Interactive Guide -&gt;
              </Link>
            </div>
            <h2 className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)] md:text-5xl">
              More studios. Same tactile flow.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter studios by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange(tab.id)}
                  className={`whitespace-nowrap rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  {tab.label} ({counts[tab.id]})
                </button>
              );
            })}
          </div>
        </div>

        {tools.length === 0 ? (
          <div className="rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] p-10 text-center">
            <p className="font-editorial text-2xl font-normal text-[var(--ink)]">
              No studios match that query.
            </p>
            {hasActiveSearch && onResetSearch && (
              <button
                type="button"
                onClick={onResetSearch}
                className="dittoh-btn mt-4 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[var(--paper)]"
              >
                Show All Studios
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-px overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--rule)] sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool, index) => {
              const channel = getChannelSpecForCategory(tool.category);
              const isNet = tool.execution === "network-assist";
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="group flex flex-col justify-between gap-4 bg-[var(--paper)] p-6 transition-colors hover:bg-[var(--card)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: channel.cssVar }}
                          aria-hidden="true"
                        />
                        <span>
                          {String(index + 1).padStart(2, "0")} · {tool.category}
                        </span>
                      </span>

                      <span className="font-mono text-[10.5px] font-medium text-[var(--highlight)] transition-transform group-hover:translate-x-0.5">
                        {isNet ? "Network" : "Open ->"}
                      </span>
                    </div>

                    <h3 className="font-editorial text-2xl font-normal leading-snug text-[var(--ink)]">
                      {tool.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-[var(--muted-ink)]">
                      {tool.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
