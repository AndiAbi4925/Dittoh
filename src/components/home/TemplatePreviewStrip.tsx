import Link from "next/link";
import { IconSendPipe } from "@/components/BrandMark";
import { TemplateRecipeCard } from "@/components/templates/TemplateRecipeCard";
import { getFeaturedTemplates } from "@/lib/templates/catalog";

export function TemplatePreviewStrip() {
  const featured = getFeaturedTemplates(6);

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--panel)]">
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="block font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--highlight)]">
              24 Creator Recipes · Zero Uploads
            </span>
            <h2 className="font-editorial text-3xl font-light tracking-tight text-[var(--ink)] sm:text-4xl">
              Start with a working recipe, not a blank canvas
            </h2>
            <p className="text-sm leading-relaxed text-[var(--muted-ink)]">
              Click any visual starter below to open its studio with colours,
              layout, and sample artwork already loaded.
            </p>
          </div>

          <Link
            href="/templates"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--ink)] px-4 py-2.5 font-mono text-xs font-semibold text-[var(--paper)] transition-colors hover:bg-[var(--highlight)] hover:text-[#fbf8f3]"
          >
            <span>Open All 24 Templates</span>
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
