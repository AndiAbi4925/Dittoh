"use client";

import {
  TEMPLATE_CATEGORIES,
  type TemplateCategoryId,
} from "@/lib/templates/template-types";

interface TemplateFilterBarProps {
  selectedCategory: TemplateCategoryId;
  onSelectCategory: (cat: TemplateCategoryId) => void;
  counts: Record<TemplateCategoryId, number>;
  query: string;
  onChangeQuery: (next: string) => void;
  onlyAnimated: boolean;
  onToggleAnimated: () => void;
  resultCount: number;
}

export function TemplateFilterBar({
  selectedCategory,
  onSelectCategory,
  counts,
  query,
  onChangeQuery,
  onlyAnimated,
  onToggleAnimated,
  resultCount,
}: TemplateFilterBarProps) {
  return (
    <div className="space-y-4 rounded-[14px] border border-[var(--rule)] bg-[var(--panel)] p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <input
            type="search"
            aria-label="Search creator templates"
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            placeholder="Filter by format, tool, or style (e.g. postage, 9:16, blueprint, widget)..."
            className="w-full rounded-full border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--quiet-ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={onlyAnimated}
            onClick={onToggleAnimated}
            className={`rounded-full border px-3.5 py-2 font-mono text-[11px] font-semibold transition-colors ${
              onlyAnimated
                ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
            }`}
          >
            Motion / WebM Only
          </button>
          <span className="font-mono text-[11px] text-[var(--muted-ink)]">
            {resultCount} shown
          </span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Template categories"
        className="flex flex-wrap gap-1.5"
      >
        {TEMPLATE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                  : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`font-mono text-[10px] ${
                  active ? "text-[var(--paper)]/75" : "text-[var(--quiet-ink)]"
                }`}
              >
                {counts[cat.id]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
