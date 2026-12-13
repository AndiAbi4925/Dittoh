import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export function SiteFooter({ contactEmail }: { contactEmail: string }) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-12 md:flex-row md:items-end">
        <div className="flex-1 space-y-2.5">
          <div className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)]">
            {APP_NAME.toLowerCase()}
            <span className="italic text-[var(--highlight)]">.local</span>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--muted-ink)]">
            Built for creators tired of uploading private files and paying monthly just to export clean 4K work.
          </p>
          <p className="pt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--op-green)]">
            0 KB uploaded · runs offline on your device
          </p>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted-ink)]"
          >
            <Link
              href="/tools"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Studios
            </Link>
            <Link
              href="/templates"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Templates
            </Link>
            <Link
              href="/studio/design/isometric"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Isometric
            </Link>
            <Link
              href="/studio/pdf"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              PDF Studio
            </Link>
            <Link
              href="/studio/docs/to-markdown"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              File to MD
            </Link>
            <Link
              href="/convert"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              ASCII
            </Link>
            <Link
              href="/guide"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Guide
            </Link>
            <Link
              href="/privacy"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="whitespace-nowrap underline decoration-[var(--rule-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--highlight)]"
            >
              Terms
            </Link>
            <a
              href={`mailto:${contactEmail}`}
              className="whitespace-nowrap underline decoration-[var(--highlight)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--ink)]"
            >
              {contactEmail}
            </a>
          </nav>

          <div className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted-ink)]">
            &copy; {year} {APP_NAME}
          </div>
        </div>
      </div>
    </footer>
  );
}
