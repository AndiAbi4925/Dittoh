"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { IconCloseCross } from "@/components/BrandMark";
import { PixelLoader } from "@/components/PixelLoader";
import { useConverterSession } from "@/components/studio/ConverterSessionContext";

interface StepItem {
  number: number;
  label: string;
  href: string;
}

const STEPS: readonly StepItem[] = [
  { number: 1, label: "Photo", href: "/convert/photo" },
  { number: 2, label: "Background", href: "/convert/background" },
  { number: 3, label: "Style", href: "/convert/style" },
  { number: 4, label: "Save", href: "/convert/export" },
];

export function StepProgressHeader() {
  const pathname = usePathname();
  const { decoded, cutout, useCutout } = useConverterSession();

  if (pathname === "/convert") {
    return null;
  }

  const activeIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.href === pathname)
  );

  return (
    <nav aria-label="Converter steps" className="border-b border-[var(--rule)] bg-[var(--card)]">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-4">
        <ol className="grid grid-cols-4 gap-1.5 sm:gap-3">
          {STEPS.map((step, index) => {
            const isCurrent = index === activeIndex;
            const isUnlocked = index === 0 || Boolean(decoded);
            const isDone =
              (index === 0 && Boolean(decoded) && activeIndex > 0) ||
              (index === 1 && (Boolean(cutout && useCutout) || activeIndex > 1)) ||
              (index === 2 && Boolean(decoded) && activeIndex > 2);

            const content = (
              <div
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[2px] border px-1.5 py-2 text-center transition-colors sm:flex-row sm:justify-start sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-left ${
                  isCurrent
                    ? "border-[var(--highlight)] bg-[var(--highlight-soft)] text-[var(--ink)]"
                    : isUnlocked
                      ? "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                      : "border-[var(--rule)] bg-[var(--panel)] text-[var(--muted-ink)]"
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold ${
                    isCurrent
                      ? "bg-[var(--highlight-fill)] text-[var(--pure-white)]"
                      : isDone
                        ? "bg-[var(--ink)] text-[var(--paper)]"
                        : "bg-[var(--subtle)] text-[var(--muted-ink)]"
                  }`}
                >
                  {step.number}
                </span>
                <span className="max-w-full truncate font-sans text-[11px] font-medium leading-tight sm:text-sm">
                  {step.label}
                </span>
                {isCurrent && (
                  <motion.span
                    layoutId="step-active-indicator"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-[var(--highlight)]"
                    aria-hidden="true"
                  />
                )}
              </div>
            );

            if (!isUnlocked) {
              return (
                <li key={step.href}>
                  <span aria-disabled="true" className="block cursor-not-allowed">
                    {content}
                  </span>
                </li>
              );
            }

            return (
              <li key={step.href}>
                <Link
                  href={step.href}
                  aria-current={isCurrent ? "step" : undefined}
                  className="block"
                >
                  {content}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

export function StepStatusBanners() {
  const {
    isBusy,
    progress,
    progressLabel,
    errorMessage,
    dismissError,
    handleCancel,
  } = useConverterSession();

  return (
    <div className="space-y-4">
      {isBusy && (
        <div
          className="rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-4"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-[var(--ink)]">
              <PixelLoader size="sm" />
              <span className="font-medium">{progressLabel}</span>
              <span className="font-mono text-xs text-[var(--muted-ink)]">
                {Math.min(100, Math.max(0, Math.round(progress.progress)))}%
              </span>
            </div>

            <button
              type="button"
              onClick={handleCancel}
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:border-[var(--highlight)] hover:text-[var(--highlight-ink)]"
            >
              Cancel
            </button>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--panel)]">
            <div
              className="h-full origin-left bg-[var(--highlight)] transition-transform duration-150"
              style={{
                transform: `scaleX(${Math.max(0.04, Math.min(1, progress.progress / 100))})`,
              }}
            />
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-[4px] border border-[var(--highlight)] bg-[var(--card)] p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-[var(--ink)]">{errorMessage}</p>

          <button
            type="button"
            onClick={dismissError}
            className="dittoh-btn shrink-0 border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-[var(--ink)] hover:border-[var(--ink)]"
          >
            <IconCloseCross className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function MissingPhotoCard() {
  const { handleSampleSelected, isBusy } = useConverterSession();

  return (
    <div className="mx-auto max-w-xl rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-8 text-center">
      <h2 className="font-display text-2xl text-[var(--ink)]">
        Pick a photo first
      </h2>
      <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-ink)]">
        Choose an image from your device or start with a sample before moving to
        this step.
      </p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="/convert/photo"
          className="dittoh-btn dittoh-shadow-accent w-full border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-7 py-3.5 text-sm text-[var(--pure-white)] hover:opacity-90 sm:w-auto"
        >
          Choose a Photo
        </Link>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleSampleSelected("sphere")}
          className="dittoh-btn w-full border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50 sm:w-auto"
        >
          Load Sample Sphere
        </button>
      </div>
    </div>
  );
}
