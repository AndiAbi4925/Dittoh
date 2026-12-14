import { CHART_TEMPLATE_RECIPES } from "@/lib/templates/chart-recipes";
import { ISOMETRIC_TEMPLATE_RECIPES } from "@/lib/templates/isometric-recipes";
import { MOCKUP_TEMPLATE_RECIPES } from "@/lib/templates/mockup-recipes";
import { PRINT_TEMPLATE_RECIPES } from "@/lib/templates/print-recipes";
import { SOCIAL_TEMPLATE_RECIPES } from "@/lib/templates/social-recipes";
import { STICKER_TEMPLATE_RECIPES } from "@/lib/templates/sticker-recipes";
import type { TemplateRecipe } from "@/lib/templates/template-types";
import { V5_TEMPLATE_RECIPES } from "@/lib/templates/v5-recipes";

export const TEMPLATE_CATALOG: readonly TemplateRecipe[] = [
  ...SOCIAL_TEMPLATE_RECIPES,
  ...STICKER_TEMPLATE_RECIPES,
  ...CHART_TEMPLATE_RECIPES,
  ...MOCKUP_TEMPLATE_RECIPES,
  ...ISOMETRIC_TEMPLATE_RECIPES,
  ...PRINT_TEMPLATE_RECIPES,
  ...V5_TEMPLATE_RECIPES,
];

export function getTemplateById(id: string): TemplateRecipe | undefined {
  return TEMPLATE_CATALOG.find((item) => item.id === id);
}

export function getFeaturedTemplates(limit = 6): TemplateRecipe[] {
  const featured = TEMPLATE_CATALOG.filter((item) => item.featured);
  return featured.slice(0, limit);
}
