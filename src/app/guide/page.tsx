import Link from "next/link";
import { GuideFaq } from "@/components/GuideFaq";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { AnatomyGuidePlates } from "@/components/guide/AnatomyGuidePlates";
import { GuideAnchorBar } from "@/components/guide/GuideAnchorBar";
import { OfflineProofStrip } from "@/components/guide/OfflineProofStrip";
import { SupportedFormatsGrid } from "@/components/guide/SupportedFormatsGrid";
import { LocalManifestoSection } from "@/components/home/LocalManifestoSection";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Interactive Guide & Architecture",
  description:
    "Explore interactive isometric plates showing how Dittoh runs Whisper captions, U-2-Net cutouts, PDFs, Markdown, stickers, and 4K exports locally inside your browser.",
  path: "/guide",
});

export default function GuidePage() {
  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl space-y-12 px-6 py-12 sm:py-16">
        <header className="space-y-5 border-b border-[var(--rule)] pb-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight)]">
              INTERACTIVE VISUAL GUIDE / ANATOMY PLATES
            </span>
            <p className="font-mono text-xs font-medium text-[var(--muted-ink)]">
              Last updated: 2026-12-15
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="space-y-4 lg:col-span-8">
              <StickerRibbon as="h1" channel="orange" size="lg" tiltDeg={-1.3}>
                How Dittoh works without a server
              </StickerRibbon>
              <p className="max-w-2xl text-base leading-relaxed text-[var(--muted-ink)]">
                Touch, drag, or step through the mechanical plates below to
                inspect how files stay inside browser memory, route across all
                four OP-1 channels, and export at full 4K or Vector SVG.
              </p>
            </div>

            <blockquote className="dittoh-hang-quote border-l-2 border-[var(--highlight)] pl-4 font-display text-lg font-medium leading-snug text-[var(--muted-ink)] lg:col-span-4">
              &ldquo;Flip the air-gap switch, drop a real file, and watch zero bytes leave your machine.&rdquo;
            </blockquote>
          </div>

          <GuideAnchorBar />
        </header>

        <OfflineProofStrip />

        <AnatomyGuidePlates />

        <LocalManifestoSection />

        <SupportedFormatsGrid />

        <section
          id="faq"
          className="border-t border-[var(--rule)] pt-12"
          aria-labelledby="guide-faq-heading"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <div className="space-y-2">
              <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight)]">
                Quick Answers
              </span>
              <h2
                id="guide-faq-heading"
                className="font-sticker text-3xl font-normal tracking-normal text-[var(--highlight)]"
              >
                Frequently asked questions
              </h2>
            </div>
            <span className="font-mono text-xs font-medium text-[var(--muted-ink)]">
              Select any question to expand
            </span>
          </div>

          <GuideFaq />
        </section>

        <div className="dittoh-shadow-sm flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-6">
          <div className="space-y-1">
            <h2 className="font-sticker text-2xl font-normal text-[var(--highlight)]">
              Ready to build locally?
            </h2>
            <p className="text-sm text-[var(--muted-ink)]">
              Launch any studio or start from one of 32 zero-upload recipes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/tools"
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-5 py-2.5 text-xs text-[var(--pure-white)] hover:opacity-90"
            >
              Open All Studios
            </Link>
            <Link
              href="/studio/design/isometric"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-4 py-2.5 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
            >
              Isometric Lab
            </Link>
            <Link
              href="/templates"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-4 py-2.5 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
            >
              Browse 32 Recipes
            </Link>
            <Link
              href="/studio/video/captions"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-4 py-2.5 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
            >
              Whisper Captions
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
