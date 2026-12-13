import { Suspense } from "react";
import { TextBannerWorkspace } from "@/components/studio/TextBannerWorkspace";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Text to ASCII Banner Studio",
  description:
    "Create bold ASCII text banners, GitHub README headers, and animated looping ASCII titles right in your browser with 8 bundled fonts.",
  path: "/text",
});

export default function TextBannerPage() {
  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto w-full max-w-6xl px-6 py-8 sm:py-10">
        <Suspense fallback={null}>
          <TextBannerWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
