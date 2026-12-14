"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  DittohOpMark,
  IconCloseCross,
  IconDownloadBox,
  IconMenuGrid,
} from "@/components/BrandMark";
import { useOfflineStatus } from "@/components/OfflineProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OFFLINE_PACK_APPROX_MB } from "@/lib/pwa/offline-config";
import { SITE_MENU_ITEMS, SITE_NAV_ITEMS } from "@/lib/site-constants";

export function SiteHeader() {
  const pathname = usePathname();
  const [openAtPath, setOpenAtPath] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const offline = useOfflineStatus();

  const menuOpen = openAtPath === pathname;

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenAtPath(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenAtPath(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const isNavItemActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    if (href === "/tools") {
      return (
        pathname === "/tools" ||
        pathname.startsWith("/tools/") ||
        pathname === "/studio" ||
        pathname.startsWith("/studio/") ||
        pathname === "/convert" ||
        pathname.startsWith("/convert/") ||
        pathname === "/video" ||
        pathname.startsWith("/video/") ||
        pathname === "/text" ||
        pathname.startsWith("/text/")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="dittoh-scrim-top sticky top-0 z-40 px-4 pt-3.5 pb-2 sm:px-6">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:whitespace-nowrap focus:rounded-[6px] focus:bg-[var(--ink)] focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:text-[var(--paper)]"
      >
        Skip to content
      </a>

      <div ref={containerRef} className="relative mx-auto max-w-2xl">
        <div className="dittoh-shadow-sm flex h-12 items-center justify-between gap-2 rounded-full border border-[var(--rule)] bg-[var(--pill)] px-3 backdrop-blur-md sm:px-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full py-1 pr-1.5 text-[var(--ink)]"
            onClick={() => setOpenAtPath(null)}
          >
            <DittohOpMark className="h-[18px] w-[18px] shrink-0" />
            <span className="font-editorial text-[17px] tracking-tight text-[var(--ink)]">
              dittoh
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
            {SITE_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenAtPath(null)}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "text-[var(--ink)]"
                      : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute -inset-x-0.5 inset-y-0 -z-10 rounded-full bg-[var(--subtle)]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />

            <button
              type="button"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--rule)] bg-[var(--card)] px-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--subtle)]"
              aria-expanded={menuOpen}
              aria-controls="site-nav-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() =>
                setOpenAtPath((prev) => (prev === pathname ? null : pathname))
              }
            >
              {menuOpen ? (
                <IconCloseCross className="h-3.5 w-3.5" />
              ) : (
                <IconMenuGrid className="h-3.5 w-3.5" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              id="site-nav-menu"
              aria-label="Site menu"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="dittoh-fade-group dittoh-shadow-md absolute right-0 mt-2 w-full max-w-sm rounded-[12px] border border-[var(--rule-strong)] bg-[var(--card)] p-2"
            >
              <div className="flex flex-col divide-y divide-[var(--rule)]">
                {SITE_MENU_ITEMS.map((item) => {
                  const active = item.href.includes("?")
                    ? false
                    : pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenAtPath(null)}
                      className="flex items-start justify-between gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors hover:bg-[var(--panel)]"
                    >
                      <div className="space-y-0.5">
                        <span className="block font-sans text-sm font-medium text-[var(--ink)]">
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="block text-xs text-[var(--muted-ink)]">
                            {item.description}
                          </span>
                        )}
                      </div>
                      {active && (
                        <span
                          className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--highlight)]"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>

              {offline.swSupported && (
                <div className="mt-2 space-y-2.5 border-t border-[var(--rule)] px-3 pt-3 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                      Offline Engine
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--ink)]">
                      <span
                        className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                          !offline.isOnline
                            ? "bg-[var(--highlight)]"
                            : offline.fullOfflineReady || offline.shellReady
                              ? "bg-[var(--op-green)]"
                              : "bg-[var(--rule-strong)]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {!offline.isOnline
                          ? "Offline active"
                          : offline.fullOfflineReady
                            ? "Full offline ready"
                            : offline.shellReady
                              ? "Core offline ready"
                              : "Caching shell..."}
                      </span>
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed text-[var(--muted-ink)]">
                    {offline.fullOfflineReady
                      ? "All pages, AI cutout, RAW decoder, and FFmpeg video engines are stored on this device."
                      : "Photo, PDF, and doc tools work offline automatically. Save the AI cutout, RAW, and video engines for 100% offline use."}
                  </p>

                  {offline.isDownloadingPack && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--muted-ink)]">
                        <span>Downloading local engines...</span>
                        <span>
                          {offline.packCompleted}/{offline.packTotal}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle)]">
                        <div
                          className="h-full bg-[var(--highlight)] transition-[width] duration-200"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (offline.packCompleted /
                                  Math.max(1, offline.packTotal)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {!offline.fullOfflineReady && (
                      <button
                        type="button"
                        disabled={
                          offline.isDownloadingPack ||
                          !offline.isOnline ||
                          !offline.swReady
                        }
                        onClick={() => void offline.downloadOfflinePack()}
                        className="dittoh-btn flex-1 border border-[var(--ink)] bg-[var(--ink)] px-2.5 py-2 font-mono text-[11px] text-[var(--paper)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[#fbf8f3] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <IconDownloadBox className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {offline.isDownloadingPack
                            ? "Caching..."
                            : `Save AI & Video (~${OFFLINE_PACK_APPROX_MB} MB)`}
                        </span>
                      </button>
                    )}

                    {offline.canInstall && !offline.isInstalled && (
                      <button
                        type="button"
                        onClick={() => void offline.promptInstall()}
                        className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        Install App
                      </button>
                    )}

                    <Link
                      href="/guide#offline-storage"
                      onClick={() => setOpenAtPath(null)}
                      className="dittoh-btn border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 font-mono text-[11px] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    >
                      Manage Cache -&gt;
                    </Link>
                  </div>
                </div>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
