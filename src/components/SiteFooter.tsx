import Link from "next/link";
import { FooterBrushStroke } from "@/components/design/StickerRibbon";
import { APP_NAME } from "@/lib/constants";

interface FooterColumn {
  heading: string;
  links: readonly { label: string; href: string; externalMail?: boolean }[];
}

export function SiteFooter({ contactEmail }: { contactEmail: string }) {
  const year = new Date().getFullYear();

  const columns: readonly FooterColumn[] = [
    {
      heading: "Create & Social",
      links: [
        { label: "Creator Templates", href: "/templates" },
        { label: "Social Mockups", href: "/studio/social/mockups" },
        { label: "Animated Chat Story", href: "/studio/social/chat" },
        { label: "Motion Charts", href: "/studio/design/charts" },
      ],
    },
    {
      heading: "Photo & Video",
      links: [
        { label: "Whisper Auto-Captions", href: "/studio/video/captions" },
        { label: "Sticker & Stamp Cutter", href: "/studio/image/sticker" },
        { label: "AI BG Remover", href: "/studio/image/background" },
        { label: "Halftone & ASCII", href: "/studio/image/halftone" },
      ],
    },
    {
      heading: "PDF & Docs",
      links: [
        { label: "LaTeX Formula Studio", href: "/studio/docs/latex" },
        { label: "File to Markdown", href: "/studio/docs/to-markdown" },
        { label: "Merge & Split PDF", href: "/studio/pdf" },
        { label: "Sign & Annotate", href: "/studio/pdf/sign" },
      ],
    },
    {
      heading: "Local & Privacy",
      links: [
        { label: "Zero-Upload Engine", href: "/guide" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Use", href: "/terms" },
        { label: contactEmail, href: `mailto:${contactEmail}`, externalMail: true },
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-6 pt-12 pb-10 sm:pt-14 sm:pb-12">
        <nav
          aria-label="Footer links"
          className="grid grid-cols-2 gap-8 sm:grid-cols-4"
        >
          {columns.map((col) => (
            <div key={col.heading} className="space-y-3">
              <h2 className="font-sans text-xs font-semibold text-[var(--ink)]">
                {col.heading}
              </h2>
              <ul className="space-y-0.5 text-xs text-[var(--muted-ink)]">
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.externalMail ? (
                      <a
                        href={item.href}
                        className="inline-flex min-h-[28px] items-center py-0.5 transition-colors hover:text-[var(--highlight-ink)]"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="inline-flex min-h-[28px] items-center py-0.5 transition-colors hover:text-[var(--highlight-ink)]"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative mt-14 flex flex-col justify-between gap-6 pt-4 md:mt-16 md:flex-row md:items-end">
          <div className="relative z-10 space-y-2">
            <div className="font-display text-6xl font-bold leading-[0.9] tracking-[-0.045em] text-[var(--ink)] sm:text-7xl md:text-[84px]">
              {APP_NAME.toLowerCase()}
            </div>
            <p className="text-xs text-[var(--muted-ink)]">
              Your all in one creative tool in one place
            </p>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--quiet-ink)]">
              &copy; {year} {APP_NAME} / Zero uploads / Free
            </p>
          </div>

          <FooterBrushStroke className="-mb-12 -mr-10 h-32 w-[360px] shrink-0 sm:h-40 sm:w-[480px] md:-mb-14 md:-mr-16 md:h-44 md:w-[560px]" />
        </div>
      </div>
    </footer>
  );
}
