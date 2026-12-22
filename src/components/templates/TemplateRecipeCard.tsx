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
      className="dittoh-fade-group dittoh-shadow-sm group flex flex-col justify-between rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-4 transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-[var(--highlight)] hover:shadow-[var(--shadow-paper-md)]"
    >
      <div className="space-y-3.5">
        <TemplateCardPreview recipe={recipe} />

        <div className="space-y-1.5 px-0.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: channelSpec.inkCssVar }}
            >
              {recipe.studioLabel}
            </span>
            <span className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--muted-ink)]">
              {recipe.aspectBadge}
            </span>
          </div>

          <h2 className="font-sticker text-xl font-normal leading-snug text-[var(--highlight-ink)] sm:text-[22px]">
            {recipe.title}
          </h2>

          <p className="text-xs leading-relaxed text-[var(--muted-ink)]">
            {recipe.summary}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--rule)] pt-2.5 px-0.5">
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--op-green-ink)]">
          {recipe.zeroUpload ? "Zero-upload / Ready" : "Local Studio"}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] px-2.5 py-1 font-sans text-[11px] font-semibold text-[var(--ink)] transition-colors group-hover:border-[var(--highlight-fill)] group-hover:bg-[var(--highlight-fill)] group-hover:text-[var(--pure-white)]">
          <span>Use Template</span>
          <IconSendPipe className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}
