import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { TextBannerWorkspace } from "@/components/studio/TextBannerWorkspace";
import { getContactEmail } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Text to ASCII Banner Studio",
  description:
    "Create bold ASCII text banners, GitHub README headers, and animated looping ASCII titles right in your browser with 8 bundled fonts.",
};

export default function TextBannerPage() {
  const contactEmail = getContactEmail();

  return (
    <div className="flex min-h-screen flex-col bg-[#ffffff] text-[#000000]">
      <SiteHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
      >
        <TextBannerWorkspace />
      </main>
      <SiteFooter contactEmail={contactEmail} />
    </div>
  );
}
