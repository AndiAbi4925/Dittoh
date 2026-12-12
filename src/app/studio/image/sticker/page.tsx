import type { Metadata } from "next";
import { Suspense } from "react";
import { StickerCutterStudio } from "@/components/image/StickerCutterStudio";

export const metadata: Metadata = {
  title: "Sticker & Stamp Cutter Lab",
  description:
    "Cut die-cut vinyl borders, perforated postage stamps, holographic foil seals, and peel-lift transparent PNG stickers locally in your browser.",
};

export default function StickerCutterPage() {
  return (
    <Suspense fallback={null}>
      <StickerCutterStudio />
    </Suspense>
  );
}
