import { TemplatesGalleryClient } from "@/components/templates/TemplatesGalleryClient";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Creator Templates Gallery",
  description:
    "Launch 28 one-click zero-upload visual starter recipes for isometric diagrams, iOS widgets, animated chat stories, die-cut stickers, motion charts, mockups, halftones, and QR codes.",
  path: "/templates",
});

export default function TemplatesPage() {
  return <TemplatesGalleryClient />;
}
