import { ToolsDirectoryClient } from "@/components/ToolsDirectoryClient";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "All Creative Tools",
  description:
    "Browse all local-first Dittoh studios: PDF suite, Whisper captions, AI cutouts, stickers, motion charts, chat stories, Markdown, and ASCII.",
  path: "/tools",
});

export default function ToolsDirectoryPage() {
  return <ToolsDirectoryClient />;
}
