import Link from "next/link";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { VideoAsciiWorkspace } from "@/components/studio/VideoAsciiWorkspace";
import { getPublicAppConfig } from "@/lib/app-config";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const dynamic = "force-dynamic";

export const metadata = buildRouteMetadata({
  title: "Video & GIF to ASCII",
  description:
    "Turn MP4, MOV, and animated GIF clips into ASCII animations right in your browser.",
  path: "/video",
});

export default async function VideoPage() {
  const appConfig = await getPublicAppConfig();

  return (
    <div className="min-h-[calc(100svh-140px)] bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 sm:flex-row sm:items-end">
          <div className="space-y-3">
            <StickerRibbon as="h1" channel="orange" size="sm" tiltDeg={-1.2}>
              Video &amp; GIF to ASCII
            </StickerRibbon>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--muted-ink)]">
              Drop an MP4, MOV, or animated GIF, tune the look frame by frame, and export straight from your browser.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/convert"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2.5 text-xs text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
            >
              Switch Mode
            </Link>
            <Link
              href="/convert/photo"
              className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-4 py-2.5 text-xs text-[var(--pure-white)] hover:opacity-90"
            >
              Convert Photo
            </Link>
          </div>
        </div>

        <VideoAsciiWorkspace
          enableVideoConverter={appConfig.enableVideoConverter}
          maxVideoSizeMb={appConfig.maxVideoSizeMb}
          maxVideoDurationSec={appConfig.maxVideoDurationSec}
        />
      </div>
    </div>
  );
}
