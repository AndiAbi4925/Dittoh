"use client";

import Link from "next/link";
import { StickerRibbon } from "@/components/design/StickerRibbon";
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
  { id: "image", label: "Photo & FX" },
  { id: "media", label: "Video & Audio" },
  { id: "pdf", label: "PDF & Docs" },
  { id: "design", label: "Design" },
  { id: "ascii", label: "ASCII" },
] as const;

const CATEGORY_DISPLAY: Record<ToolDefinition["category"], string> = {
  pdf: "PDF & DOCS",
  image: "PHOTO & FX",
  video: "VIDEO",
  audio: "AUDIO",
  design: "DESIGN",
  ascii: "ASCII LAB",
};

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
    <section id="studios" className="bg-[var(--paper)]">
      <div className="mx-auto max-w-6xl px-6 pt-12 pb-20 sm:pt-16 sm:pb-28">
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="shrink-0 space-y-3">
            <StickerRibbon
              channel="orange"
              size="md"
              tiltDeg={-1.4}
              className="sm:whitespace-nowrap"
            >
              Browse every creative tool
            </StickerRibbon>
          </div>

          <div
            role="tablist"
            aria-label="Filter studios by category"
            className="flex flex-wrap items-center gap-1.5 lg:justify-end"
          >
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const labelText =
                tab.id === "all" ? `All (${allCount})` : `${tab.label} (${counts[tab.id]})`;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange(tab.id)}
                  className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-sans text-[11.5px] font-semibold transition-colors ${
                    active
                      ? "border-[var(--highlight-fill)] bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                      : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  {labelText}
                </button>
              );
            })}
          </div>
        </div>

        {tools.length === 0 ? (
          <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-10 text-center">
            <p className="font-sticker text-2xl text-[var(--highlight-ink)]">
              No studios match that query.
            </p>
            {hasActiveSearch && onResetSearch && (
              <button
                type="button"
                onClick={onResetSearch}
                className="dittoh-btn mt-4 border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[var(--pure-white)]"
              >
                Show All Studios
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {tools.map((tool) => {
              const isNet = tool.execution === "network-assist";
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="dittoh-shadow-sm group flex flex-col justify-between gap-2.5 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-6 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[var(--highlight)]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--highlight-ink)]">
                        {CATEGORY_DISPLAY[tool.category]}
                      </span>

                      <span className="font-mono text-[10.5px] font-semibold text-[var(--muted-ink)] transition-colors group-hover:text-[var(--highlight-ink)]">
                        {isNet ? "Network Assist" : "Open ->"}
                      </span>
                    </div>

                    <h3 className="font-sticker text-2xl font-normal leading-snug text-[var(--highlight-ink)] sm:text-[26px]">
                      {tool.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-[var(--muted-ink)] sm:text-[13px]">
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
