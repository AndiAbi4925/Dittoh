"use client";

import { AirGappedWorkbenchPlate } from "@/components/guide/figures/AirGappedWorkbenchPlate";
import { ExportPressPlate } from "@/components/guide/figures/ExportPressPlate";
import { OmniRouterPlate } from "@/components/guide/figures/OmniRouterPlate";

export function AnatomyGuidePlates() {
  return (
    <div className="space-y-14">
      <section aria-labelledby="guide-fig-01" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight-ink)]">
              01 · Zero-Upload Architecture
            </span>
            <h2
              id="guide-fig-01"
              className="mt-1 font-editorial text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
            >
              Everything stays inside your browser sandbox
            </h2>
          </div>
          <span className="font-mono text-[11px] font-medium text-[var(--muted-ink)]">
            Interactive · Space / Click
          </span>
        </div>
        <AirGappedWorkbenchPlate />
      </section>

      <section aria-labelledby="guide-fig-02" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--op-blue-ink)]">
              02 · Four OP-1 Studio Channels
            </span>
            <h2
              id="guide-fig-02"
              className="mt-1 font-editorial text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
            >
              One drop surface routes 34 studios locally
            </h2>
          </div>
          <span className="font-mono text-[11px] font-medium text-[var(--muted-ink)]">
            Interactive · Hover / Arrows
          </span>
        </div>
        <OmniRouterPlate />
      </section>

      <section aria-labelledby="guide-fig-03" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--op-green-ink)]">
              03 · Unlocked Export Fidelity
            </span>
            <h2
              id="guide-fig-03"
              className="mt-1 font-editorial text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
            >
              Full HD, 2K, 4K, and Vector SVG with zero paywalls
            </h2>
          </div>
          <span className="font-mono text-[11px] font-medium text-[var(--muted-ink)]">
            Interactive · Click / Arrows
          </span>
        </div>
        <ExportPressPlate />
      </section>
    </div>
  );
}
