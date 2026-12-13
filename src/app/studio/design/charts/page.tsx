import { Suspense } from "react";
import { MotionChartsStudio } from "@/components/design/MotionChartsStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Motion Chart & Data Card Lab",
  description:
    "Create animated trend bars, highlight bars, stacked charts, smooth area curves, multi-line plots, donut rings, progress gauges, and KPI cards with 4K PNG, SVG, and WebM export locally.",
  path: "/studio/design/charts",
});

export default function MotionChartsPage() {
  return (
    <Suspense fallback={null}>
      <MotionChartsStudio />
    </Suspense>
  );
}
