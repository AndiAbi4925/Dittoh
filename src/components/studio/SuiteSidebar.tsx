"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  DittohOpMark,
  IconCloseCross,
  IconSidebarToggle,
} from "@/components/BrandMark";
import { OP1_CHANNELS } from "@/lib/design/tokens-v4";
import {
  getStudioChannelGroups,
  readRailCollapsedPreference,
  recordRecentStudio,
  writeRailCollapsedPreference,
} from "@/lib/tools/studio-channels";

interface SuiteSidebarProps {
  activeToolId: string;
  activeTitle: string;
}

const RAIL_CHANGE_EVENT = "dittoh-rail-collapsed-change";

function subscribeRailCollapsed(onChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(RAIL_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(RAIL_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function SuiteSidebar({ activeToolId, activeTitle }: SuiteSidebarProps) {
  const groups = useMemo(() => getStudioChannelGroups(), []);
  const collapsed = useSyncExternalStore(
    subscribeRailCollapsed,
    readRailCollapsedPreference,
    () => false
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    recordRecentStudio(activeToolId);
  }, [activeToolId]);

  const toggleCollapsed = () => {
    writeRailCollapsedPreference(!collapsed);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(RAIL_CHANGE_EVENT));
    }
  };

  return (
    <>
      {/* Mobile Studio Switcher Bar (< xl, sharp 4px non-pill) */}
      <div className="mb-3 flex items-center justify-between gap-2 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 xl:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          className="inline-flex min-w-0 items-center gap-2 text-left"
        >
          <IconSidebarToggle className="h-4 w-4 shrink-0 text-[var(--ink)]" />
          <span className="truncate font-display text-sm font-semibold text-[var(--ink)]">
            {activeTitle}
          </span>
          <span className="rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-ink)]">
            Switch
          </span>
        </button>

        <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--op-green-ink)]">
          LOCAL / 0 KB
        </span>
      </div>

      {/* Mobile Slide-Over Studio Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#18191b]/50 backdrop-blur-[2px] xl:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            aria-label="Switch Dittoh studio"
            className="flex h-full w-72 max-w-[85vw] flex-col justify-between overflow-y-auto border-r border-[var(--rule)] bg-[var(--panel)] p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 text-[var(--ink)]"
                >
                  <DittohOpMark className="h-5 w-5" />
                  <span className="font-display text-lg font-bold tracking-tight">
                    dittoh
                  </span>
                </Link>
                <button
                  type="button"
                  aria-label="Close studio switcher"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                >
                  <IconCloseCross className="h-3.5 w-3.5" />
                </button>
              </div>

              {groups.map((group) => (
                <div key={group.channel} className="space-y-1.5">
                  <div
                    className="px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: OP1_CHANNELS[group.channel].inkCssVar }}
                  >
                    {group.code} / {group.heading}
                  </div>
                  <div className="space-y-0.5">
                    {group.tools.map((tool) => {
                      const active = tool.id === activeToolId;
                      return (
                        <Link
                          key={tool.id}
                          href={tool.href}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-2.5 rounded-[2px] border px-2 py-1.5 text-xs transition-colors ${
                            active
                              ? "border-[var(--highlight)] bg-[var(--highlight-soft)] font-semibold text-[var(--highlight-ink)]"
                              : "border-transparent text-[var(--muted-ink)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span
                            className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-[2px] font-mono text-[9.5px] font-bold ${
                              active
                                ? "bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                                : "bg-[var(--subtle)] text-[var(--muted-ink)]"
                            }`}
                          >
                            {tool.glyph}
                          </span>
                          <span className="truncate">{tool.shortTitle}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Left Suite Sidebar (62px <-> 224px, sharp 4px panel) */}
      <aside
        aria-label="Dittoh studio switcher"
        className={`hidden shrink-0 flex-col justify-between rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-2.5 transition-[width] duration-200 xl:sticky xl:top-20 xl:flex xl:max-h-[calc(100svh-96px)] ${
          collapsed ? "w-[62px] items-center" : "w-[224px]"
        }`}
      >
        <div className="flex w-full min-h-0 flex-1 flex-col gap-3">
          <div
            className={`flex items-center border-b border-[var(--rule)] pb-2.5 ${
              collapsed ? "justify-center" : "justify-between px-1"
            }`}
          >
            {!collapsed && (
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                Studios
              </span>
            )}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand studio sidebar" : "Collapse studio sidebar"}
              title={collapsed ? "Expand studio sidebar" : "Collapse studio sidebar"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              <IconSidebarToggle className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
            {groups.map((group) => (
              <div key={group.channel} className="space-y-1">
                {!collapsed && (
                  <div
                    className="px-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: OP1_CHANNELS[group.channel].inkCssVar }}
                  >
                    {group.code} / {group.heading}
                  </div>
                )}

                <div
                  className={
                    collapsed ? "flex flex-col items-center gap-1.5" : "space-y-0.5"
                  }
                >
                  {group.tools.map((tool) => {
                    const active = tool.id === activeToolId;
                    if (collapsed) {
                      return (
                        <Link
                          key={tool.id}
                          href={tool.href}
                          title={tool.title}
                          aria-label={tool.title}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border font-mono text-[10px] font-bold transition-colors ${
                            active
                              ? "border-[var(--highlight-fill)] bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                              : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                          }`}
                        >
                          {tool.glyph}
                        </Link>
                      );
                    }

                    return (
                      <Link
                        key={tool.id}
                        href={tool.href}
                        className={`flex items-center gap-2 rounded-[2px] border px-2 py-1.5 text-xs transition-colors ${
                          active
                            ? "border-[var(--highlight)] bg-[var(--highlight-soft)] font-semibold text-[var(--highlight-ink)]"
                            : "border-transparent text-[var(--muted-ink)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-[2px] font-mono text-[9px] font-bold ${
                            active
                              ? "bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                              : "bg-[var(--subtle)] text-[var(--muted-ink)]"
                          }`}
                        >
                          {tool.glyph}
                        </span>
                        <span className="truncate">{tool.shortTitle}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`mt-2.5 flex w-full items-center justify-center rounded-[2px] border border-[var(--rule)] bg-[var(--card)] py-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--op-green-ink)] ${
            collapsed ? "px-1" : "px-2.5"
          }`}
        >
          <span>{collapsed ? "0KB" : "LOCAL ENGINE / 0 KB"}</span>
        </div>
      </aside>
    </>
  );
}
