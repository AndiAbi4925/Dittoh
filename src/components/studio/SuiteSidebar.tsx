"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  DittohOpMark,
  IconCloseCross,
  IconSidebarToggle,
} from "@/components/BrandMark";
import { useOfflineStatus } from "@/components/OfflineProvider";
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
  const offline = useOfflineStatus();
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
      {/* Mobile Studio Switcher Pill (< xl) */}
      <div className="mb-4 flex items-center justify-between gap-2 rounded-full border border-[var(--rule)] bg-[var(--pill)] px-3.5 py-2 backdrop-blur-md xl:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          className="inline-flex min-w-0 items-center gap-2 text-left"
        >
          <IconSidebarToggle className="h-4 w-4 shrink-0 text-[var(--ink)]" />
          <span className="truncate font-editorial text-sm text-[var(--ink)]">
            {activeTitle}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            Switch
          </span>
        </button>

        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--op-green)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--op-green)]" aria-hidden="true" />
          <span>{offline.isOnline ? "Local" : "Offline"}</span>
        </span>
      </div>

      {/* Mobile Slide-Over Studio Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/45 backdrop-blur-xs xl:hidden"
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
                  <span className="font-editorial text-lg">dittoh</span>
                </Link>
                <button
                  type="button"
                  aria-label="Close studio switcher"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                >
                  <IconCloseCross className="h-3.5 w-3.5" />
                </button>
              </div>

              {groups.map((group) => (
                <div key={group.channel} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: OP1_CHANNELS[group.channel].cssVar }}
                      aria-hidden="true"
                    />
                    <span>
                      {group.code} · {group.heading}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {group.tools.map((tool) => {
                      const active = tool.id === activeToolId;
                      return (
                        <Link
                          key={tool.id}
                          href={tool.href}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-2.5 rounded-[6px] border px-2 py-1.5 text-xs transition-colors ${
                            active
                              ? "border-[var(--highlight)] bg-[var(--card)] font-semibold text-[var(--ink)]"
                              : "border-transparent text-[var(--muted-ink)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span
                            className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-[4px] font-mono text-[9.5px] font-bold ${
                              active
                                ? "bg-[var(--highlight)] text-[#fbf8f3]"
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

      {/* Desktop Collapsible Left Suite Sidebar (62px <-> 224px) */}
      <aside
        aria-label="Dittoh studio switcher"
        className={`hidden shrink-0 flex-col justify-between rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-2.5 transition-[width] duration-200 xl:sticky xl:top-20 xl:flex xl:max-h-[calc(100svh-96px)] ${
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
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                Studios
              </span>
            )}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand studio sidebar" : "Collapse studio sidebar"}
              title={collapsed ? "Expand studio sidebar" : "Collapse studio sidebar"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              <IconSidebarToggle className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
            {groups.map((group) => (
              <div key={group.channel} className="space-y-1">
                {!collapsed && (
                  <div className="flex items-center gap-1.5 px-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: OP1_CHANNELS[group.channel].cssVar }}
                      aria-hidden="true"
                    />
                    <span>
                      {group.code} · {group.heading}
                    </span>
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
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-[6px] border font-mono text-[10px] font-bold transition-colors ${
                            active
                              ? "border-[var(--highlight)] bg-[var(--highlight)] text-[#fbf8f3]"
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
                        className={`flex items-center gap-2 rounded-[6px] border px-2 py-1.5 text-xs transition-colors ${
                          active
                            ? "border-[var(--highlight)] bg-[var(--card)] font-semibold text-[var(--ink)]"
                            : "border-transparent text-[var(--muted-ink)] hover:bg-[var(--card)] hover:text-[var(--ink)]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-[4px] font-mono text-[9px] font-bold ${
                            active
                              ? "bg-[var(--highlight)] text-[#fbf8f3]"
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
          className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-[var(--rule)] bg-[var(--card)] py-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--op-green)] ${
            collapsed ? "px-1" : "px-2.5"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--op-green)]" aria-hidden="true" />
          {!collapsed && <span>{offline.isOnline ? "Offline Ready" : "Offline Active"}</span>}
        </div>
      </aside>
    </>
  );
}
