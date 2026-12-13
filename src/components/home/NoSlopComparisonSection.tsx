import Link from "next/link";

interface ComparisonPair {
  id: string;
  label: string;
  dont: readonly string[];
  doLines: readonly string[];
}

const COMPARISON_PAIRS: readonly ComparisonPair[] = [
  {
    id: "captions",
    label: "Video captions",
    dont: [
      "Upload a 400 MB raw clip to a cloud caption site, wait 6 minutes in a queue, then hit a $29/mo paywall just to remove a corner watermark.",
    ],
    doLines: [
      "Drop your clip into Dittoh Whisper Captions. Local ONNX transcribes speech on your device, lets you tweak timing, and burns crisp MP4 free.",
    ],
  },
  {
    id: "cutout",
    label: "Cutouts & print fx",
    dont: [
      "Launch a 3 GB desktop suite and click through six panels just to remove a background, strip GPS EXIF, or run a clean Risograph halftone.",
    ],
    doLines: [
      "Lift subjects locally with U-2-Net AI, scrub EXIF metadata losslessly, or apply live halftone presets and copy transparent PNG in seconds.",
    ],
  },
  {
    id: "docs",
    label: "PDFs & LLM docs",
    dont: [
      "Upload private contracts to ad-filled PDF websites or paste broken multi-column PDF text straight into an AI prompt.",
    ],
    doLines: [
      "Merge, split, sign, compress, or convert 13 document formats (PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, JSON) to clean Markdown offline.",
    ],
  },
] as const;

export function NoSlopComparisonSection() {
  return (
    <section
      id="compare"
      className="border-b border-[var(--rule)] bg-[var(--card)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <h2 className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)] md:text-6xl">
          Don&apos;t do this.
          <br />
          <span className="italic text-[var(--highlight)]">Do this instead.</span>
        </h2>
        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--muted-ink)] md:text-lg">
            Same creative task. One fights logins, paywalls, and slow uploads. One finishes locally in seconds.
          </p>
          <Link
            href="/guide#fig-workbench"
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-4 py-2 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
          >
            Inspect Air-Gap Bench -&gt;
          </Link>
        </div>

        <div className="overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--rule)]">
          <div className="space-y-px">
            {COMPARISON_PAIRS.map((pair, index) => (
              <article key={pair.id} data-comparison-pair="true">
                <div className="flex items-center justify-between gap-3 bg-[var(--paper)] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--muted-ink)] md:px-8">
                  <span>{pair.label}</span>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </div>

                <div className="grid gap-px bg-[var(--rule)] md:grid-cols-2">
                  <div className="bg-[var(--surface-dont)] p-6 md:p-8">
                    <div className="mb-4">
                      <span className="dittoh-highlight-bleed inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em]">
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--highlight)]"
                          aria-hidden="true"
                        />
                        <span>Don&apos;t</span>
                      </span>
                    </div>
                    <div className="space-y-2.5 font-mono text-xs leading-relaxed text-[var(--muted-ink)] sm:text-sm">
                      {pair.dont.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[var(--surface-do)] p-6 md:p-8">
                    <div className="mb-4">
                      <span className="-mx-[0.26em] inline-flex items-center gap-2 rounded-[4px] bg-[var(--op-green)]/12 px-[0.26em] py-[0.04em] font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--op-green)]">
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--op-green)]"
                          aria-hidden="true"
                        />
                        <span>Do</span>
                      </span>
                    </div>
                    <div className="space-y-2.5 font-mono text-xs leading-relaxed text-[var(--ink)] sm:text-sm">
                      {pair.doLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
