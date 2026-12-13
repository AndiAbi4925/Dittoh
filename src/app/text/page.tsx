import type { Metadata } from "next";
import { Suspense } from "react";
import { TextBannerWorkspace } from "@/components/studio/TextBannerWorkspace";

export const metadata: Metadata = {
  title: "Text to ASCII Banner Studio",
  description:
    "Create bold ASCII text banners, GitHub README headers, and animated looping ASCII titles right in your browser with 8 bundled fonts.",
};

export default function TextBannerPage() {
  return (
    <div className="min-h-[calc(100vh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={null}>
          <TextBannerWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
