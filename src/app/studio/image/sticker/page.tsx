import { Suspense } from "react";
import { StickerCutterStudio } from "@/components/image/StickerCutterStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Sticker & Stamp Cutter Lab",
  description:
    "Cut die-cut vinyl borders, perforated postage stamps, holographic foil seals, and peel-lift transparent PNG stickers locally in your browser.",
  path: "/studio/image/sticker",
});

export default function StickerCutterPage() {
  return (
    <Suspense fallback={null}>
      <StickerCutterStudio />
    </Suspense>
  );
}
