"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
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
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-7">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--highlight)]">
              <span
                className="h-2 w-2 rounded-full bg-[var(--highlight)]"
                aria-hidden="true"
              />
              <span>{TEMPLATE_CATALOG.length} Zero-Upload Starter Recipes</span>
            </span>
            <h1 className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)] sm:text-5xl">
              Pick a recipe. Ship straight from your browser.
            </h1>
            <p className="text-sm leading-relaxed text-[var(--muted-ink)] sm:text-base">
              Every card opens its Dittoh studio preloaded with typography, colour tokens, and sample artwork. Edit copy or drop your photo, then export 4K PNG, SVG, or WebM locally.
            </p>
          </div>

          <Link
            href="/tools"
            className="whitespace-nowrap rounded-full border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2 font-mono text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            All Studios
          </Link>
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
          <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--panel)] p-10 text-center space-y-3">
            <p className="font-editorial text-2xl text-[var(--ink)]">
              No recipes match &ldquo;{query}&rdquo;
            </p>
            <p className="text-sm text-[var(--muted-ink)]">
              Clear your search filter or switch back to all {TEMPLATE_CATALOG.length} studio starters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setQuery("");
                setOnlyAnimated(false);
              }}
              className="rounded-full bg-[var(--highlight)] px-4 py-2 font-mono text-xs font-semibold text-[#fbf8f3]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
