import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";

const PUBLIC_PATHS: ReadonlyArray<{
  path: string;
  changeFrequency: NonNullable<
    MetadataRoute.Sitemap[number]["changeFrequency"]
  >;
  priority: number;
}> = [
  { path: "", changeFrequency: "weekly", priority: 1.0 },
  { path: "/tools", changeFrequency: "weekly", priority: 0.95 },
  { path: "/templates", changeFrequency: "weekly", priority: 0.92 },
  { path: "/studio/pdf", changeFrequency: "weekly", priority: 0.9 },
  { path: "/studio/pdf/from-image", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/to-image", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/organize", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/compress", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/annotate", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/sign", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/security", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/pdf/ocr", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/docs/to-markdown", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/docs/latex", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/background", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/sticker", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/vectorize", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/compress", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/exif", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/video/captions", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/video/compress", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/video/trim", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/audio/studio", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/audio/audiogram", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/design/colour", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/design/mockup", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/social/mockups", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/social/chat", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/design/charts", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/design/isometric", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/design/assets", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/print/zine", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/image/halftone", changeFrequency: "weekly", priority: 0.85 },
  { path: "/studio/media/fetch", changeFrequency: "weekly", priority: 0.8 },
  { path: "/convert", changeFrequency: "weekly", priority: 0.9 },
  { path: "/convert/photo", changeFrequency: "weekly", priority: 0.85 },
  { path: "/video", changeFrequency: "weekly", priority: 0.85 },
  { path: "/text", changeFrequency: "weekly", priority: 0.85 },
  { path: "/guide", changeFrequency: "monthly", priority: 0.7 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.4 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.4 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  return PUBLIC_PATHS.map((entry) => ({
    url: `${baseUrl}${entry.path}`,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
