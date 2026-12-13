import type { Metadata } from "next";
import { Suspense } from "react";
import { MotionChartsStudio } from "@/components/design/MotionChartsStudio";

export const metadata: Metadata = {
  title: "Motion Chart & Data Card Lab",
  description:
    "Create animated trend bars, highlight bars, stacked charts, smooth area curves, multi-line plots, donut rings, progress gauges, and KPI cards with 4K PNG, SVG, and WebM export locally.",
};

export default function MotionChartsPage() {
  return (
    <Suspense fallback={null}>
      <MotionChartsStudio />
    </Suspense>
  );
}
