"use client";

import Link from "next/link";
import { useEffect } from "react";

interface AppErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppErrorPage({ error, reset }: AppErrorPageProps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Unhandled route error:", error);
    }
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[60svh] max-w-2xl flex-col justify-center px-4 py-16 sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--highlight-ink)]">
        Error
      </p>
      <h1 className="mt-2 font-display text-4xl tracking-tight text-[var(--ink)] sm:text-5xl">
        Something went wrong
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[var(--muted-ink)]">
        An unexpected problem interrupted this page. Try loading it again, or
        return to the home page.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-7 py-3.5 text-sm text-[var(--pure-white)] hover:opacity-90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-6 py-3.5 text-sm text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
        >
          Go home
        </Link>
      </div>
    </section>
  );
}
