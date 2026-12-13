import Link from "next/link";
import { IconSendPipe } from "@/components/BrandMark";
import { TemplateCardPreview } from "@/components/templates/TemplateCardPreview";
import { OP1_CHANNELS } from "@/lib/design/tokens-v4";
import {
  buildTemplateLaunchHref,
  type TemplateRecipe,
} from "@/lib/templates/template-types";

export function TemplateRecipeCard({ recipe }: { recipe: TemplateRecipe }) {
  const launchHref = buildTemplateLaunchHref(recipe);
  const channelSpec = OP1_CHANNELS[recipe.channel];

  return (
    <Link
      href={launchHref}
      className="group flex flex-col justify-between rounded-[14px] border border-[var(--rule)] bg-[var(--card)] p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--ink)] hover:shadow-[0_12px_28px_-8px_rgba(31,26,20,0.12)]"
    >
      <div className="space-y-3">
        <TemplateCardPreview recipe={recipe} />

        <div className="space-y-1.5 px-0.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: `var(${channelSpec.cssVar})` }}
              />
              <span>{recipe.studioLabel}</span>
            </span>
            <span className="rounded-full border border-[var(--rule)] bg-[var(--panel)] px-2 py-0.5 font-mono text-[9.5px] font-medium text-[var(--quiet-ink)]">
              {recipe.aspectBadge}
            </span>
          </div>

          <h2 className="font-sans text-[15px] font-semibold leading-snug text-[var(--ink)] group-hover:text-[var(--highlight)]">
            {recipe.title}
          </h2>

          <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
            {recipe.summary}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--rule)] pt-2.5 px-0.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--op-green)]">
          {recipe.zeroUpload ? "Zero-upload · Ready" : "Local Studio"}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--highlight)]">
          <span>Use Recipe</span>
          <IconSendPipe className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}
