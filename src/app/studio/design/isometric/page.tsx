import { Suspense } from "react";
import { IsometricDiagramStudio } from "@/components/design/IsometricDiagramStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Isometric Diagram & Exploded Plate Lab",
  description:
    "Create Anatomy-style isometric hardware diagrams, exploded architecture stacks, and framed editorial plates with Vector SVG, 4K PNG, and WebM explode export locally.",
  path: "/studio/design/isometric",
});

export default function IsometricDiagramPage() {
  return (
    <Suspense fallback={null}>
      <IsometricDiagramStudio />
    </Suspense>
  );
}
