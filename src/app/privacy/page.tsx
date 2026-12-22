import Link from "next/link";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { buildRouteMetadata } from "@/lib/seo-meta";
import { getContactEmail } from "@/lib/site-config";

export const metadata = buildRouteMetadata({
  title: "Privacy Policy",
  description:
    "How Dittoh processes files locally on your device and follows Indonesia personal data protection law (UU No. 27 Tahun 2022).",
  path: "/privacy",
});

const DATA_SUMMARY = [
  {
    area: "Creative Studios & Files",
    where: "Your Device",
    details:
      "Photos, videos, PDFs, camera RAW files, Markdown conversions, stickers, charts, and saved styles stay in your browser. They are never transmitted to Dittoh servers.",
    retention:
      "Saved styles and optional history stay in browser localStorage until you clear them.",
  },
  {
    area: "Basic Service Metrics",
    where: "Server",
    details:
      "Anonymous event counts (like file format type, timing, and error code) plus hashed request rate-limit tokens.",
    retention:
      "Kept briefly without file names, file bytes, or personal names.",
  },
  {
    area: "Admin Sign-In (/admin)",
    where: "Server",
    details:
      "Authorized admin GitHub IDs, login sessions, and AuditLog records for site settings changes.",
    retention: "Used only by site admins, never for public visitors.",
  },
] as const;

export default function PrivacyPage() {
  const contactEmail = getContactEmail();

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
        <div className="border-b border-[var(--rule)] pb-8">
          <p className="font-mono text-xs font-medium text-[var(--muted-ink)]">
            UU No. 27 Tahun 2022 (UU PDP) / Effective 2026-11-15 / Last updated: 2026-12-14
          </p>
          <h1 className="mt-3 font-editorial text-4xl font-light tracking-tight text-[var(--ink)] sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--muted-ink)]">
            Your files stay on your own device. Everything runs inside your
            browser without sending files to our servers, in line with Indonesia
            Law No. 27 of 2022 on Personal Data Protection (UU No. 27 Tahun
            2022).
          </p>
        </div>

        <section className="border-b border-[var(--rule)] py-8">
          <h2 className="font-sans text-lg font-medium text-[var(--ink)]">
            What runs on your device vs. our server
          </h2>

          <div className="mt-5 overflow-x-auto rounded-[4px] border border-[var(--rule-strong)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--rule-strong)] bg-[var(--panel)] font-mono text-[var(--ink)]">
                  <th className="p-3.5 font-semibold">Part</th>
                  <th className="p-3.5 font-semibold">Where</th>
                  <th className="p-3.5 font-semibold">Details</th>
                  <th className="p-3.5 font-semibold">Storage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)]">
                {DATA_SUMMARY.map((row) => (
                  <tr key={row.area} className="align-top">
                    <td className="p-3.5 font-medium text-[var(--ink)]">
                      {row.area}
                    </td>
                    <td className="whitespace-nowrap p-3.5 font-mono font-medium text-[var(--ink)]">
                      {row.where}
                    </td>
                    <td className="p-3.5 leading-relaxed">{row.details}</td>
                    <td className="p-3.5 leading-relaxed">{row.retention}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          <section className="py-7">
            <h2 className="font-sans text-base font-medium text-[var(--ink)]">
              1. Who runs Dittoh
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-ink)]">
              Dittoh operates under Indonesian law. If you have questions or data
              requests under UU No. 27 Tahun 2022, write to{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--highlight)] hover:decoration-[var(--highlight)]"
              >
                {contactEmail}
              </a>
              .
            </p>
          </section>

          <section className="py-7">
            <h2 className="font-sans text-base font-medium text-[var(--ink)]">
              2. Files stay on your device
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-ink)]">
              Opening photos, cutting out backgrounds, transcribing Whisper
              captions, converting documents, and exporting 4K work run locally
              inside your browser. File bytes, EXIF photo details, and filenames
              are never transmitted to Dittoh servers. Saved styles and optional
              history stay in your own browser localStorage and can be cleared
              anytime.
            </p>
          </section>

          <section className="py-7">
            <h2 className="font-sans text-base font-medium text-[var(--ink)]">
              3. Limited service data (UU PDP Article 20)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-ink)]">
              We only process minimal server data needed to keep the site fast
              and safe: anonymous conversion counts without personal info,
              temporary rate-limit hashes to stop abuse, and admin AuditLog
              entries when an allowlisted administrator updates settings.
            </p>
          </section>

          <section className="py-7">
            <h2 className="font-sans text-base font-medium text-[var(--ink)]">
              4. Your rights under UU PDP
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-ink)]">
              Under UU No. 27 Tahun 2022, you have the right to ask what data is
              stored, request corrections or removal of any administrative
              record, opt out of optional local history saving, or contact us
              with a privacy concern.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-6 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted-ink)]">
              Privacy Contact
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
