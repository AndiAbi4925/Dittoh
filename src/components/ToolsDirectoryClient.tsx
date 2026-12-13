"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getChannelSpecForCategory } from "@/lib/design/tokens-v4";
import {
  TOOL_CATEGORIES,
  searchTools,
  type ToolCategoryId,
} from "@/lib/tools/registry";

export function ToolsDirectoryClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategoryId | "all">("all");

  const liveMatches = useMemo(
    () =>
      searchTools(query, { includeUpcoming: false, category }).filter(
        (tool) => tool.id !== "pdf-hub"
      ),
    [query, category]
  );

  const upcomingMatches = useMemo(
    () =>
      searchTools(query, { includeUpcoming: true, category }).filter(
        (tool) => tool.status === "coming-soon"
      ),
    [query, category]
  );

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <div className="space-y-5 border-b border-[var(--rule)] pb-8">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted-ink)]">
            <span
              className="inline-block h-2 w-2 rounded-full bg-[var(--highlight)]"
              aria-hidden="true"
            />
            <span>Creative Production &amp; Documents · All Local Studios</span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-2">
              <h1 className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)] sm:text-5xl">
                Studio Directory
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted-ink)] sm:text-base">
                Local-first creative studios running directly in your browser with offline PWA support. Network-assisted tools are clearly labeled.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:max-w-lg">
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter studios (sticker, chart, chat, pdf, markdown)..."
                aria-label="Filter tools directory"
                className="w-full flex-1 rounded-[8px] border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--quiet-ink)] focus:border-[var(--ink)]"
              />
              <Link
                href="/templates"
                className="dittoh-shadow-accent inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] bg-[var(--highlight)] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#fbf8f3] transition-opacity hover:opacity-90"
              >
                24 Templates -&gt;
              </Link>
              <Link
                href="/guide"
                className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-2.5 font-mono text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
              >
                How It Works
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === "all"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                  : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              }`}
            >
              All Categories
            </button>
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat.id
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Studios (gap-px architectural grid) */}
        <section className="mt-8 space-y-5">
          {liveMatches.length === 0 ? (
            <div className="rounded-[8px] border border-[var(--rule)] bg-[var(--card)] p-8 text-center font-mono text-xs text-[var(--muted-ink)]">
              No live studios match this filter yet.
            </div>
          ) : (
            <div className="grid gap-px overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--rule)] sm:grid-cols-2 lg:grid-cols-3">
              {liveMatches.map((tool, index) => {
                const channel = getChannelSpecForCategory(tool.category);
                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className="group flex flex-col justify-between gap-4 bg-[var(--paper)] p-6 transition-colors hover:bg-[var(--card)]"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: channel.cssVar }}
                            aria-hidden="true"
                          />
                          <span>
                            {String(index + 1).padStart(2, "0")} ·{" "}
                            {TOOL_CATEGORIES.find((c) => c.id === tool.category)
                              ?.shortLabel ?? tool.category}
                          </span>
                        </span>

                        {tool.execution === "network-assist" ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--highlight)]">
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--highlight)]"
                              aria-hidden="true"
                            />
                            <span>Network</span>
                          </span>
                        ) : (
                          <span className="font-mono text-[10.5px] text-[var(--highlight)] transition-transform group-hover:translate-x-0.5">
                            Open -&gt;
                          </span>
                        )}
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
        </section>

        {upcomingMatches.length > 0 && (
          <section
            id="roadmap"
            className="mt-14 space-y-5 border-t border-[var(--rule)] pt-10"
          >
            <div className="space-y-1">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                On the Roadmap ({upcomingMatches.length})
              </h2>
              <p className="text-sm text-[var(--muted-ink)]">
                Planned creator labs built on Dittoh&apos;s local WASM and WebGPU foundation.
              </p>
            </div>

            <div className="grid gap-px overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--rule)] sm:grid-cols-2 lg:grid-cols-3">
              {upcomingMatches.map((tool) => (
                <div
                  key={tool.id}
                  className="flex flex-col justify-between gap-4 bg-[var(--panel)] p-5"
                >
                  <div className="space-y-2">
                    <span className="inline-block rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                      Phase {tool.phase}
                    </span>
                    <h3 className="font-editorial text-xl font-normal text-[var(--ink)]">
                      {tool.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
                      {tool.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
