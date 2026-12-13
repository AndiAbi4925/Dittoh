import Link from "next/link";
import { IconSendPipe } from "@/components/BrandMark";

interface SpotlightItem {
  channel: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  kind: "whisper" | "cutout" | "docs" | "design" | "isometric";
  flip?: boolean;
}

const SPOTLIGHTS: readonly SpotlightItem[] = [
  {
    channel: "CH 04 · WHISPER CAPTIONS",
    title: "Auto-caption video with local Whisper",
    body: "Upload a clip and local Whisper ONNX transcribes speech directly on your CPU or GPU. Edit timed cues, pick a caption preset, and burn MP4 or copy SRT.",
    href: "/studio/video/captions",
    cta: "Open Whisper Captions",
    kind: "whisper",
  },
  {
    channel: "CH 01 · STICKER CUTTER & AI CUTOUT",
    title: "Cut die-cut vinyl stickers, postage stamps, and halftones",
    body: "Lift subjects locally with U-2-Net ONNX, wrap smooth Euclidean vinyl borders, punch postage stamp perforations, or apply holographic foil and 2-ink Risograph plates.",
    href: "/studio/image/sticker",
    cta: "Open Sticker & Stamp Lab",
    kind: "cutout",
    flip: true,
  },
  {
    channel: "CH 02 · PDF SUITE & FILE TO MARKDOWN",
    title: "Convert 13 document formats to clean Markdown",
    body: "Merge, split, compress, sign, and lock PDFs offline, or drop PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, JSON, SRT, RTF, or EML files for structured GFM Markdown.",
    href: "/studio/docs/to-markdown",
    cta: "Open File to Markdown",
    kind: "docs",
  },
  {
    channel: "CH 03 · MOTION CHARTS, SOCIAL & CAMLAB",
    title: "Build animated charts, iOS widgets, and chat stories",
    body: "Turn CSV or JSON rows into 60fps SVG and WebM motion charts, create 4K transparent iOS widgets and macOS toasts, script 9:16 chat reels, or frame screenshots in CamLab bezels.",
    href: "/studio/design/charts",
    cta: "Open Motion Charts Lab",
    kind: "design",
    flip: true,
  },
  {
    channel: "CH 03 · ISOMETRIC DIAGRAM & EXPLODED PLATE LAB",
    title: "Draft exploded isometric hardware and architecture plates",
    body: "Compose 4-tone shaded slabs, knurled encoders, dial gauges, and live connecting buses in your browser. Orbit with OP-1 dials and export crisp Vector SVG, 4K PNG, or WebM loops.",
    href: "/studio/design/isometric",
    cta: "Open Isometric Lab",
    kind: "isometric",
  },
] as const;

function SpotlightSpecimen({ kind }: { kind: SpotlightItem["kind"] }) {
  if (kind === "whisper") {
    return (
      <div
        data-theme-preserve="true"
        className="flex min-h-[260px] flex-col items-center justify-between gap-6 rounded-[12px] border border-[var(--rule-strong)] bg-[#1b1815] p-6 text-center text-[#f5f1e8]"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[#3f3830] bg-[#27231e] px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#f5f1e8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e86b42]" aria-hidden="true" />
          <span>Whisper Tiny ONNX · Local</span>
        </div>

        <div className="space-y-1">
          <p className="font-editorial text-2xl font-normal text-[#f5f1e8] sm:text-3xl sm:font-light">
            Drop your clip. Whisper
          </p>
          <p className="font-editorial text-2xl font-normal italic text-[#e86b42] sm:text-3xl sm:font-light">
            times every word locally.
          </p>
        </div>

        <div className="flex h-10 items-center justify-center gap-1.5" aria-hidden="true">
          {[14, 24, 36, 18, 40, 28, 16, 38, 30, 20, 36, 26, 16, 30, 22, 12].map(
            (height, idx) => (
              <span
                key={`${height}-${idx}`}
                className="w-2 rounded-full"
                style={{
                  height: `${height}px`,
                  backgroundColor: idx < 9 ? "#e86b42" : "#3f3830",
                }}
              />
            )
          )}
        </div>
      </div>
    );
  }

  if (kind === "cutout") {
    return (
      <div className="flex min-h-[260px] flex-wrap items-center justify-center gap-5 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--panel)] p-6">
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-[8px] border-2 border-dashed border-[var(--rule-strong)] bg-[var(--card)] px-6 py-7 text-center">
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--highlight)]">
            Par Avion · Local
          </span>
          <span className="font-dot text-3xl text-[var(--ink)]">DITTOH</span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
            U-2-Net Alpha Matte
          </span>
        </div>

        <div
          data-theme-preserve="true"
          className="dittoh-shadow-md flex flex-col items-center justify-center gap-1 rounded-[12px] border-4 border-[#fbf8f3] bg-[#1f1a14] px-6 py-5 text-center"
        >
          <span className="font-mono text-sm font-bold tracking-[0.14em] text-[#fbf8f3]">
            ZERO CLOUD
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#e86b42]">
            Transparent 4K PNG
          </span>
        </div>
      </div>
    );
  }

  if (kind === "docs") {
    return (
      <div className="grid min-h-[260px] gap-3 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--panel)] p-5 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-[8px] border border-[var(--rule)] bg-[var(--card)] p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--op-blue)]">
            13 Local Formats
          </span>
          <div className="mt-3 space-y-1.5 font-mono text-xs text-[var(--ink)]">
            <p>Q4_Deck.pptx</p>
            <p>Report.pdf</p>
            <p>Metrics.xlsx</p>
            <p>Contract.docx</p>
          </div>
          <span className="mt-3 font-mono text-[10px] text-[var(--quiet-ink)]">
            0 KB uploaded
          </span>
        </div>

        <div
          data-theme-preserve="true"
          className="flex flex-col justify-between rounded-[8px] bg-[#1b1815] p-4 text-[#f5f1e8]"
        >
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#52b77d]">
            Clean .MD · ~1.4K Tokens
          </span>
          <pre className="mt-3 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#f5f1e8]">
            {`# Q4 Architecture\n- Parsed 100% locally\n- Tables intact\n- Ready for LLMs`}
          </pre>
        </div>
      </div>
    );
  }

  if (kind === "isometric") {
    return (
      <div className="dittoh-fade-group flex min-h-[260px] flex-col justify-between gap-4 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--card)] p-6">
        <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-[var(--ink)]">Fig 01</span>
          <span className="text-[var(--muted-ink)]">EXPLODED SYSTEM STACK</span>
        </div>

        <svg
          viewBox="0 0 280 132"
          className="mx-auto h-36 w-full max-w-[260px] overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points="140,74 224,102 140,126 56,102"
            fill="var(--panel)"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
          />
          <polygon
            points="140,48 210,72 140,94 70,72"
            fill="var(--card)"
            stroke="var(--ink)"
            strokeWidth="1.2"
          />
          <polygon
            points="140,18 198,38 140,58 82,38"
            fill="var(--highlight-soft)"
            stroke="var(--highlight)"
            strokeWidth="1.5"
          />
          <line
            x1="140"
            y1="58"
            x2="140"
            y2="74"
            stroke="var(--highlight)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
        </svg>

        <div className="flex items-center justify-between border-t border-[var(--rule)] pt-2.5 font-mono text-[10.5px] font-medium text-[var(--muted-ink)]">
          <span>6 STARTER ASSEMBLIES</span>
          <span className="text-[var(--ink)]">SVG · 4K PNG · WEBM</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[260px] flex-col justify-between gap-5 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--panel)] p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--op-green)]">
          OP-1 Colour &amp; Output Deck
        </span>
        <span className="font-mono text-[10.5px] font-bold text-[var(--highlight)]">
          OKLCH · WCAG AAA
        </span>
      </div>

      <div className="flex h-32 items-end justify-between gap-2.5 pt-2" aria-hidden="true">
        {[
          { h: 36, color: "var(--rule-strong)" },
          { h: 56, color: "var(--rule-strong)" },
          { h: 48, color: "var(--op-blue)" },
          { h: 80, color: "var(--op-green)" },
          { h: 112, color: "var(--op-orange)" },
          { h: 72, color: "var(--op-ochre)" },
        ].map((bar, idx) => (
          <div
            key={`${bar.h}-${idx}`}
            className="flex-1 rounded-[6px]"
            style={{ height: `${bar.h}px`, backgroundColor: bar.color }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--rule)] pt-3 font-mono text-[10.5px] text-[var(--muted-ink)]">
        <span>Browser · Phone · Zine · QR</span>
        <span>PNG / SVG / PDF</span>
      </div>
    </div>
  );
}

export function FlagshipSpotlightsSection() {
  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="mx-auto max-w-6xl space-y-16 px-6 py-20 md:space-y-24 md:py-28">
        {SPOTLIGHTS.map((item) => (
          <div
            key={item.title}
            className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div
              className={`space-y-4 lg:col-span-5 ${
                item.flip ? "lg:order-2" : ""
              }`}
            >
              <span className="block font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--highlight)]">
                {item.channel}
              </span>
              <h2 className="font-editorial text-3xl font-light tracking-tight text-[var(--ink)] sm:text-5xl">
                {item.title}
              </h2>
              <p className="text-base leading-relaxed text-[var(--muted-ink)]">
                {item.body}
              </p>
              <div className="pt-1">
                <Link
                  href={item.href}
                  className="dittoh-shadow-accent inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[8px] bg-[var(--highlight)] px-4 py-2.5 text-sm font-semibold text-[#fbf8f3] transition-opacity hover:opacity-90"
                >
                  <span>{item.cta}</span>
                  <IconSendPipe className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className={`lg:col-span-7 ${item.flip ? "lg:order-1" : ""}`}>
              <SpotlightSpecimen kind={item.kind} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
