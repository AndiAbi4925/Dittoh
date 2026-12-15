"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { TemplateFilterBar } from "@/components/templates/TemplateFilterBar";
import { TemplateRecipeCard } from "@/components/templates/TemplateRecipeCard";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";
import {
  countRecipesByCategory,
  filterTemplateRecipes,
  type TemplateCategoryId,
} from "@/lib/templates/template-types";

export function TemplatesGalleryClient() {
  const [selectedCategory, setSelectedCategory] =
    useState<TemplateCategoryId>("all");
  const [query, setQuery] = useState<string>("");
  const [onlyAnimated, setOnlyAnimated] = useState<boolean>(false);

  const counts = useMemo(() => countRecipesByCategory(TEMPLATE_CATALOG), []);

  const visibleRecipes = useMemo(
    () =>
      filterTemplateRecipes(TEMPLATE_CATALOG, {
        category: selectedCategory,
        query,
        onlyAnimated,
      }),
    [onlyAnimated, query, selectedCategory]
  );

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-10 sm:py-14">
        <div className="flex flex-col items-center space-y-4 text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight)]">
            NEW LAB / C5 / STARTER RECIPES
          </span>
          <StickerRibbon as="h1" channel="orange" size="lg" tiltDeg={-1.2}>
            Open a pre-configured studio template
          </StickerRibbon>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--muted-ink)] sm:text-base">
            Pick a starting aspect ratio, caption preset, or document parser so
            you can drop your files in without tuning controls from scratch.
          </p>
          <div className="pt-1">
            <Link
              href="/tools"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
            >
              Browse All Studios -&gt;
            </Link>
          </div>
        </div>

        <TemplateFilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          counts={counts}
          query={query}
          onChangeQuery={setQuery}
          onlyAnimated={onlyAnimated}
          onToggleAnimated={() => setOnlyAnimated((prev) => !prev)}
          resultCount={visibleRecipes.length}
        />

        {visibleRecipes.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRecipes.map((recipe) => (
              <TemplateRecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        ) : (
          <div className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-10 text-center">
            <p className="font-sticker text-2xl text-[var(--highlight)]">
              No recipes match &ldquo;{query}&rdquo;
            </p>
            <p className="text-sm text-[var(--muted-ink)]">
              Clear your search filter or switch back to all{" "}
              {TEMPLATE_CATALOG.length} studio starters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setQuery("");
                setOnlyAnimated(false);
              }}
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-4 py-2 font-mono text-xs font-semibold text-[var(--pure-white)]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
