import { Suspense } from "react";
import { AudiogramStudio } from "@/components/audio/AudiogramStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Podcast Audiogram & Waveform Maker",
  description:
    "Convert voice notes and podcast audio clips into animated 9:16, 1:1, and 16:9 waveform videos and 4K episode covers locally in your browser.",
  path: "/studio/audio/audiogram",
});

export default function AudiogramPage() {
  return (
    <Suspense fallback={null}>
      <AudiogramStudio />
    </Suspense>
  );
}
