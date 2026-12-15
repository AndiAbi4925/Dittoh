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
    <header className="dittoh-scrim-top sticky top-0 z-40 px-4 pt-3.5 pb-2.5 sm:px-6">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:whitespace-nowrap focus:rounded-[2px] focus:bg-[var(--ink)] focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:text-[var(--paper)]"
      >
        Skip to content
      </a>

      <div ref={containerRef} className="relative mx-auto max-w-6xl">
        {/* Open free-style top bar (zero pill capsule) */}
        <div className="flex h-11 items-center justify-between gap-3 sm:justify-center sm:gap-7">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap py-1 text-[var(--ink)] transition-opacity hover:opacity-80"
            onClick={() => setOpenAtPath(null)}
          >
            <DittohOpMark className="h-[18px] w-[18px] shrink-0" />
            <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[var(--ink)]">
              dittoh
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1.5 sm:flex">
            {SITE_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenAtPath(null)}
                  className={`relative whitespace-nowrap rounded-[2px] px-3 py-1.5 text-[13px] transition-colors ${
                    active
                      ? "font-semibold text-[var(--ink)]"
                      : "font-medium text-[var(--muted-ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-block"
                      transition={{ type: "spring", stiffness: 480, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-[2px] bg-[var(--subtle)]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--card)]"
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

            <ThemeToggle />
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
              className="dittoh-fade-group dittoh-shadow-md absolute right-0 mt-2 w-full max-w-sm rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-2 sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
            >
              <div className="mb-1.5 flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5 sm:hidden">
                <div className="flex flex-wrap gap-1">
                  {SITE_NAV_ITEMS.map((item) => {
                    const active = isNavItemActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpenAtPath(null)}
                        className={`rounded-[2px] px-2.5 py-1 text-xs font-medium ${
                          active
                            ? "bg-[var(--highlight)] text-[var(--pure-white)]"
                            : "bg-[var(--panel)] text-[var(--ink)]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="max-h-[55svh] overflow-y-auto divide-y divide-[var(--rule)]">
                {SITE_MENU_ITEMS.map((item) => {
                  const active = item.href.includes("?")
                    ? false
                    : pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenAtPath(null)}
                      className={`flex items-start justify-between gap-3 rounded-[2px] px-3 py-2.5 text-left transition-colors hover:bg-[var(--panel)] ${
                        active ? "bg-[var(--panel)]" : ""
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span
                          className={`block font-sans text-sm font-medium ${
                            active
                              ? "text-[var(--highlight)]"
                              : "text-[var(--ink)]"
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="block text-xs text-[var(--muted-ink)]">
                            {item.description}
                          </span>
                        )}
                      </div>
                      {active && (
                        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--highlight)]">
                          Active
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              {offline.swSupported && (
                <div className="mt-2 space-y-2.5 border-t border-[var(--rule)] px-3 pt-3 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                      Local Engine / 0 KB
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[var(--op-green)]">
                      {offline.fullOfflineReady
                        ? "All runtimes cached"
                        : offline.shellReady
                          ? "Local engine ready"
                          : "Warming cache"}
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed text-[var(--muted-ink)]">
                    {offline.fullOfflineReady
                      ? "All pages, AI cutout, RAW decoder, and FFmpeg video runtimes are stored on this device."
                      : "Photo, PDF, and doc studios run locally immediately. Save the AI cutout, RAW, and video runtimes on-device for instant reloads."}
                  </p>

                  {offline.isDownloadingPack && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--muted-ink)]">
                        <span>Downloading local runtimes...</span>
                        <span>
                          {offline.packCompleted}/{offline.packTotal}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--subtle)]">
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
                        className="dittoh-btn flex-1 border border-[var(--ink)] bg-[var(--ink)] px-2.5 py-2 font-mono text-[11px] text-[var(--paper)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[var(--pure-white)] disabled:cursor-not-allowed disabled:opacity-50"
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
