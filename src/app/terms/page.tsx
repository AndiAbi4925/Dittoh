import Link from "next/link";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { DEFAULT_MAX_IMAGE_SIZE_MB } from "@/lib/constants";
import { buildRouteMetadata } from "@/lib/seo-meta";
import { getContactEmail } from "@/lib/site-config";

export const metadata = buildRouteMetadata({
  title: "Terms & Conditions",
  description:
    "Simple terms explaining how you can use Dittoh and that you keep full ownership of every file.",
  path: "/terms",
});

interface LegalSection {
  title: string;
  body: string;
}

export default function TermsPage() {
  const contactEmail = getContactEmail();

  const sections: LegalSection[] = [
    {
      title: "1. What Dittoh does",
      body: "Dittoh is a free local-first browser creative suite for video captions, PDFs, Markdown conversion, stickers, mockups, motion charts, chat stories, audio, and ASCII art. No account or sign-up is needed.",
    },
    {
      title: "2. Your files remain yours",
      body: "You retain full ownership of every file you open and every export you download or copy. Since everything runs on your device, Dittoh never claims rights over your work. Make sure you have permission to use any file you convert.",
    },
    {
      title: "3. File limits and device speed",
      body: `To keep your browser responsive, photos are capped at ${DEFAULT_MAX_IMAGE_SIZE_MB} MB by default. Speed depends on your phone or computer hardware.`,
    },
    {
      title: "4. Fair use",
      body: "Please do not overload the service, bypass rate limits, or attempt unauthorized access to /admin or /api/admin/*.",
    },
    {
      title: "5. As-is service",
      body: "Dittoh uses open-source engines inside your browser and is provided as-is. Support for camera RAW files can vary between camera models.",
    },
    {
      title: "6. Governing law",
      body: "These terms are governed by the laws of the Republic of Indonesia.",
    },
  ];

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
        <div className="border-b border-[var(--rule)] pb-8">
          <p className="font-mono text-xs font-medium text-[var(--muted-ink)]">
            Effective 2026-11-15 / Last updated: 2026-12-14
          </p>
          <h1 className="mt-3 font-editorial text-4xl font-light tracking-tight text-[var(--ink)] sm:text-5xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted-ink)]">
            Plain rules for using Dittoh.
          </p>
        </div>

        <div className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {sections.map((section) => (
            <section key={section.title} className="py-7">
              <h2 className="font-sans text-base font-medium text-[var(--ink)]">
                {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted-ink)]">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-6 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted-ink)]">
              Questions
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${contactEmail}`}
                className="inline-block text-sm font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--highlight)] hover:decoration-[var(--highlight)]"
              >
                {contactEmail}
              </a>
              <CopyEmailButton email={contactEmail} />
            </div>
          </div>
          <Link
            href="/tools"
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-5 py-2.5 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            Open Studios
          </Link>
        </div>
      </div>
    </div>
  );
}
