"use client";

import { useState } from "react";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { ManifestoEnginePlate } from "@/components/home/ManifestoEnginePlate";

const MANIFESTO_POINTS = [
  {
    n: "01",
    title: "Your files stay yours.",
    body: "Uploading personal photos, drafts, or contracts to a random server just to resize or convert them should never be the default.",
  },
  {
    n: "02",
    title: "4K shouldn't cost $29/mo.",
    body: "Your laptop and phone already have fast CPUs and GPUs. Every core studio renders HD, 2K, 4K, and Vector SVG locally with zero paywalls.",
  },
  {
    n: "03",
    title: "Open and start immediately.",
    body: "Every studio opens straight onto a live canvas with sensible starter defaults. Drop a file, turn a dial, and download your result.",
  },
  {
    n: "04",
    title: "Zero server round-trips.",
    body: "Every local studio (PDF, Whisper, AI Cutout, Markdown, Stickers, Charts, Isometric, ASCII) executes straight inside browser memory.",
  },
] as const;

export function LocalManifestoSection() {
  const [exploded, setExploded] = useState(true);
  const [activeLayerIndex, setActiveLayerIndex] = useState<number | null>(null);

  const handleSelectLayer = (index: number | null) => {
    setActiveLayerIndex(index);
    if (index !== null && !exploded) {
      setExploded(true);
    }
  };

  return (
    <section
      id="manifesto"
      className="border-t border-[var(--rule)] pt-12"
    >
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-4">
            <StickerRibbon channel="orange" size="md" tiltDeg={-1.4}>
              The local manifesto
            </StickerRibbon>
            <blockquote className="dittoh-hang-quote max-w-xl font-display text-xl font-normal leading-snug text-[var(--muted-ink)] md:text-2xl">
              &ldquo;A creative instrument should answer to your hands, not a monthly paywall.&rdquo;
            </blockquote>
          </div>
          <span className="hidden whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted-ink)] sm:inline">
            Local-first rules / Hover to inspect
          </span>
        </div>

        <ManifestoEnginePlate
          exploded={exploded}
          activeLayerIndex={activeLayerIndex}
          onToggleExplode={() => setExploded((prev) => !prev)}
          onSelectLayer={handleSelectLayer}
        />

        <div className="grid gap-4 md:grid-cols-2">
          {MANIFESTO_POINTS.map((point, idx) => {
            const active = activeLayerIndex === idx;
            return (
              <button
                key={point.n}
                type="button"
                aria-pressed={active}
                onMouseEnter={() => handleSelectLayer(idx)}
                onMouseLeave={() => setActiveLayerIndex(null)}
                onFocus={() => handleSelectLayer(idx)}
                onClick={() => handleSelectLayer(active ? null : idx)}
                className={`dittoh-shadow-sm group rounded-[4px] border p-6 text-left transition-colors md:p-8 ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--card)]"
                    : "border-[var(--rule)] bg-[var(--card)] hover:border-[var(--highlight)]"
                }`}
              >
                <span
                  className={`font-mono text-xs font-semibold uppercase tracking-[0.2em] ${
                    active
                      ? "dittoh-highlight-bleed"
                      : "text-[var(--highlight)]"
                  }`}
                >
                  {point.n}
                </span>
                <h3 className="mt-4 font-sticker text-2xl font-normal leading-tight text-[var(--highlight)] md:text-3xl">
                  {point.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-ink)]">
                  {point.body}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
