import type { Op1ChannelId } from "@/lib/design/tokens-v4";

export type TemplateCategoryId =
  | "all"
  | "social"
  | "stickers"
  | "charts"
  | "mockups"
  | "print";

export type TemplatePreviewKind =
  | "widget"
  | "thread"
  | "bubble"
  | "pill"
  | "toast"
  | "chat"
  | "diecut"
  | "stamp"
  | "bars"
  | "area"
  | "donut"
  | "kpi"
  | "mockup"
  | "halftone"
  | "qr"
  | "banner"
  | "isometric"
  | "vector"
  | "audiogram";

export interface TemplateRecipe {
  id: string;
  title: string;
  summary: string;
  category: Exclude<TemplateCategoryId, "all">;
  studioId: string;
  studioLabel: string;
  baseHref: string;
  presetId: string;
  channel: Op1ChannelId;
  previewKind: TemplatePreviewKind;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  glyph: string;
  aspectBadge: string;
  zeroUpload: boolean;
  animated?: boolean;
  featured?: boolean;
  tags: readonly string[];
}

export interface TemplateCategoryMeta {
  id: TemplateCategoryId;
  label: string;
  description: string;
}

export const TEMPLATE_CATEGORIES: readonly TemplateCategoryMeta[] = [
  {
    id: "all",
    label: "All Recipes",
    description: "Every one-click studio starter across Dittoh",
  },
  {
    id: "social",
    label: "Social & Chat",
    description: "iOS widgets, post cards, overlays, and animated 9:16 chats",
  },
  {
    id: "stickers",
    label: "Stickers & Stamps",
    description: "Die-cut vinyl borders, perforated postage teeth, and holo seals",
  },
  {
    id: "charts",
    label: "Motion Charts",
    description: "Animated bars, area curves, donuts, and headline KPI cards",
  },
  {
    id: "mockups",
    label: "Mockups & CamLab",
    description: "Browser windows, digicam bezels, Polaroid frames, and folders",
  },
  {
    id: "print",
    label: "Print, QR & ASCII",
    description: "Risograph halftones, stylized scannable QRs, and text banners",
  },
];

export function buildTemplateLaunchHref(recipe: TemplateRecipe): string {
  const sep = recipe.baseHref.includes("?") ? "&" : "?";
  return `${recipe.baseHref}${sep}preset=${encodeURIComponent(recipe.presetId)}`;
}

export function filterTemplateRecipes(
  recipes: readonly TemplateRecipe[],
  options: {
    category: TemplateCategoryId;
    query: string;
    onlyZeroUpload?: boolean;
    onlyAnimated?: boolean;
  }
): TemplateRecipe[] {
  const q = options.query.trim().toLowerCase();
  return recipes.filter((item) => {
    if (options.category !== "all" && item.category !== options.category) {
      return false;
    }
    if (options.onlyZeroUpload && !item.zeroUpload) {
      return false;
    }
    if (options.onlyAnimated && !item.animated) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      item.title,
      item.summary,
      item.studioLabel,
      item.aspectBadge,
      ...item.tags,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function countRecipesByCategory(
  recipes: readonly TemplateRecipe[]
): Record<TemplateCategoryId, number> {
  const counts: Record<TemplateCategoryId, number> = {
    all: recipes.length,
    social: 0,
    stickers: 0,
    charts: 0,
    mockups: 0,
    print: 0,
  };
  for (const r of recipes) {
    counts[r.category] += 1;
  }
  return counts;
}
