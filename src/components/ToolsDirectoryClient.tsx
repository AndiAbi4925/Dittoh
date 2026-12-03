"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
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
    <div className="min-h-[calc(100vh-140px)] bg-[#ffffff] text-[#000000]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="space-y-4 border-b border-[#e5e5e5] pb-8">
          <div className="inline-flex items-center gap-2 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#000000]">
            <span className="inline-block h-2 w-2 bg-[#000000]" aria-hidden="true" />
            <span>Creative Production &amp; Documents</span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-2">
              <h1 className="font-display text-4xl tracking-tight text-[#000000] sm:text-5xl">
                Dittoh Tools Directory
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#525252] sm:text-base">
                Local-first creative studios running right in your browser with
                offline PWA support. Network-assisted tools are explicitly
                badged.
              </p>
            </div>

            <div className="w-full md:max-w-sm">
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter tools (merge pdf, sign, ascii, captions)..."
                aria-label="Filter tools directory"
                className="w-full rounded-[2px] border border-[#000000] bg-[#f4f4f4] px-3.5 py-2.5 font-mono text-xs text-[#000000] placeholder:text-[#737373] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
                category === "all"
                  ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                  : "border-[#d4d4d4] bg-[#ffffff] text-[#525252] hover:border-[#000000] hover:text-[#000000]"
              }`}
            >
              All Categories
            </button>
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-[2px] border px-3 py-1.5 font-mono text-xs transition-colors ${
                  category === cat.id
                    ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                    : "border-[#d4d4d4] bg-[#ffffff] text-[#525252] hover:border-[#000000] hover:text-[#000000]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Studios */}
        <section className="mt-10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#000000]">
              Live Now ({liveMatches.length})
            </h2>
            <Link
              href="/studio/pdf"
              className="font-mono text-xs text-[#d71921] underline"
            >
              Open PDF Studio Hub -&gt;
            </Link>
          </div>

          {liveMatches.length === 0 ? (
            <div className="rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-8 text-center font-mono text-xs text-[#525252]">
              No live tools in this filter yet. Check the roadmap section below.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {liveMatches.map((tool) => (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="group flex flex-col justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 transition-colors hover:border-[#000000] hover:bg-[#f4f4f4]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                        {TOOL_CATEGORIES.find((c) => c.id === tool.category)
                          ?.shortLabel ?? tool.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase ${
                          tool.execution === "network-assist"
                            ? "text-[#d71921]"
                            : "text-[#000000]"
                        }`}
                      >
                        <span
                          className={`inline-block h-1.5 w-1.5 ${
                            tool.execution === "network-assist"
                              ? "bg-[#d71921]"
                              : "bg-[#000000] group-hover:bg-[#d71921]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {tool.execution === "network-assist"
                            ? "Network Assist"
                            : "Local / Offline"}
                        </span>
                      </span>
                    </div>
                    <h3 className="font-sans text-base font-medium text-[#000000]">
                      {tool.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#525252]">
                      {tool.description}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#000000] group-hover:text-[#d71921]">
                    Launch -&gt;
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Roadmap Studios */}
        {upcomingMatches.length > 0 && (
          <section id="roadmap" className="mt-14 space-y-5 border-t border-[#e5e5e5] pt-10">
            <div className="space-y-1">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#525252]">
                On the Roadmap ({upcomingMatches.length})
              </h2>
              <p className="text-xs text-[#525252]">
                Planned Phase 2-3 studios built on Dittoh&apos;s local WASM and
                WebGPU foundation.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingMatches.map((tool) => (
                <div
                  key={tool.id}
                  className="flex flex-col justify-between gap-4 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="border border-[#d4d4d4] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#525252]">
                        Phase {tool.phase}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#525252]">
                        <span
                          className={`inline-block h-1.5 w-1.5 ${
                            tool.execution === "local-offline"
                              ? "bg-[#000000]"
                              : "bg-[#d71921]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {tool.execution === "local-offline"
                            ? "Local / Offline"
                            : "Network Assist"}
                        </span>
                      </span>
                    </div>
                    <h3 className="font-sans text-base font-medium text-[#000000]">
                      {tool.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#525252]">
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
