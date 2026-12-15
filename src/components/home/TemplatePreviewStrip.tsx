import Link from "next/link";
import { IconSendPipe } from "@/components/BrandMark";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { TemplateRecipeCard } from "@/components/templates/TemplateRecipeCard";
import { getFeaturedTemplates } from "@/lib/templates/catalog";

export function TemplatePreviewStrip() {
  const featured = getFeaturedTemplates(6);

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--panel)]">
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight)]">
              32 Creator Recipes / Zero Uploads
            </span>
            <StickerRibbon channel="orange" size="md" tiltDeg={-1.3}>
              Start with a working recipe
            </StickerRibbon>
            <p className="text-sm leading-relaxed text-[var(--muted-ink)]">
              Click any visual starter below to open its studio with colours,
              layout, and sample artwork already loaded.
            </p>
          </div>

          <Link
            href="/templates"
            className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 font-mono text-xs font-semibold text-[var(--paper)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[var(--pure-white)]"
          >
            <span>Open All 32 Templates</span>
            <IconSendPipe className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((recipe) => (
            <TemplateRecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </div>
    </section>
  );
}
