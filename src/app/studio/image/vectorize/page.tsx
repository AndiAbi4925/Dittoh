import { Suspense } from "react";
import { SvgVectorizerStudio } from "@/components/image/SvgVectorizerStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Image-to-SVG Vectorizer & Path Tracer",
  description:
    "Trace photos, logos, and sketches into editable multi-color Vector SVG paths locally in your browser with zero uploads.",
  path: "/studio/image/vectorize",
});

export default function SvgVectorizerPage() {
  return (
    <Suspense fallback={null}>
      <SvgVectorizerStudio />
    </Suspense>
  );
}
