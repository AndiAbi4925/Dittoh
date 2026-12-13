const MANIFESTO_POINTS = [
  {
    n: "01",
    title: "Your files stay yours.",
    body: "Uploading personal photos, drafts, or contracts to a random server just to resize or convert them should never be the default.",
  },
  {
    n: "02",
    title: "4K shouldn't cost $29/mo.",
    body: "Your laptop and phone already have fast CPUs and GPUs. Every core studio renders HD, 2K, and 4K locally with zero paywalls.",
  },
  {
    n: "03",
    title: "Open and start immediately.",
    body: "Every studio opens straight onto a live canvas with sensible starter defaults. Drop a file, turn a dial, and download your result.",
  },
  {
    n: "04",
    title: "Works on a plane.",
    body: "Install Dittoh as a PWA and every local studio (PDF, Whisper, AI Cutout, Markdown, Colour, Zine, ASCII) runs completely offline.",
  },
] as const;

export function LocalManifestoSection() {
  return (
    <section
      id="manifesto"
      className="border-b border-[var(--rule)] bg-[var(--paper)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-3">
            <h2 className="font-editorial text-4xl font-light tracking-tight text-[var(--ink)] md:text-6xl">
              The manifesto
            </h2>
            <blockquote className="dittoh-hang-quote max-w-xl font-editorial text-xl font-normal italic leading-snug text-[var(--muted-ink)] md:text-2xl">
              &ldquo;A creative instrument should answer to your hands, not a monthly paywall.&rdquo;
            </blockquote>
          </div>
          <span className="hidden whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted-ink)] sm:inline">
            Local-first rules
          </span>
        </div>

        <div className="grid gap-px overflow-hidden rounded-[8px] border border-[var(--rule)] bg-[var(--rule)] md:grid-cols-2">
          {MANIFESTO_POINTS.map((point) => (
            <div
              key={point.n}
              className="group bg-[var(--paper)] p-8 transition-colors hover:bg-[var(--card)] md:p-11"
            >
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--highlight)]">
                {point.n}
              </span>
              <h3 className="mt-5 font-editorial text-2xl font-normal leading-tight text-[var(--ink)] md:text-4xl md:font-light">
                {point.title}
              </h3>
              <p className="mt-3.5 text-base leading-relaxed text-[var(--muted-ink)]">
                {point.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
