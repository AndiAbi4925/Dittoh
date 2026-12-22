import Link from "next/link";
import { IconSendPipe } from "@/components/BrandMark";
import { StickerRibbon } from "@/components/design/StickerRibbon";

function FileCutoutBadge({
  label,
  variant = "solid-orange",
  tiltDeg = 0,
  size = "sm",
}: {
  label: string;
  variant?: "solid-orange" | "outline-orange" | "solid-green";
  tiltDeg?: number;
  size?: "sm" | "lg";
}) {
  const isLg = size === "lg";
  const fillColor =
    variant === "solid-orange"
      ? "var(--op-orange)"
      : variant === "solid-green"
        ? "var(--op-green)"
        : "var(--pure-white)";
  const textColor =
    variant === "outline-orange" ? "var(--op-orange)" : "var(--pure-white)";
  const borderColor =
    variant === "outline-orange" ? "var(--op-orange)" : "var(--pure-white)";

  return (
    <div
      data-theme-preserve="true"
      className="relative inline-flex items-center justify-center select-none"
      style={{
        transform: `rotate(${tiltDeg}deg)`,
        filter: "drop-shadow(0 8px 14px rgba(24, 25, 27, 0.16))",
      }}
    >
      <svg
        viewBox="0 0 112 128"
        className={isLg ? "h-32 w-28 sm:h-36 sm:w-32" : "h-20 w-[72px] sm:h-24 sm:w-[86px]"}
        aria-hidden="true"
      >
        <path
          d="M8 8 L78 8 L104 34 L104 120 L8 120 Z"
          fill={fillColor}
          stroke={borderColor}
          strokeWidth={isLg ? "7" : "5"}
          strokeLinejoin="miter"
        />
        <path
          d="M76 9 L76 36 L103 36"
          fill="none"
          stroke={borderColor}
          strokeWidth={isLg ? "4" : "3"}
          strokeLinejoin="miter"
          opacity={variant === "outline-orange" ? "0.75" : "0.55"}
        />
      </svg>
      <span
        className={`font-sticker pointer-events-none absolute inset-0 flex items-center justify-center pt-2 font-normal ${
          isLg ? "text-4xl sm:text-[44px]" : "text-xl sm:text-2xl"
        }`}
        style={{ color: textColor }}
      >
        {label}
      </span>
    </div>
  );
}

function PdfSpotlightShowcase() {
  return (
    <div className="dittoh-shadow-sm relative flex min-h-[268px] items-center justify-between overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-6 sm:min-h-[290px] sm:px-9 sm:py-8">
      {/* Curved background sweep matching Figma 75:75 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-8 h-[135%] w-[64%] rounded-bl-[160px] bg-[var(--card)] opacity-90"
      />

      <div className="relative z-10 flex w-full items-center justify-around gap-4 sm:gap-8">
        <FileCutoutBadge
          label="PDF"
          variant="solid-orange"
          tiltDeg={-2.5}
          size="lg"
        />

        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <FileCutoutBadge label=".md" variant="outline-orange" tiltDeg={-5} />
          <FileCutoutBadge label="PNG" variant="outline-orange" tiltDeg={6} />
          <FileCutoutBadge label="JPEG" variant="outline-orange" tiltDeg={-8} />
          <FileCutoutBadge label="WEBP" variant="outline-orange" tiltDeg={7} />
        </div>
      </div>
    </div>
  );
}

function MarkdownSpotlightShowcase() {
  return (
    <div className="dittoh-shadow-sm relative flex min-h-[268px] items-center justify-between overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-6 sm:min-h-[290px] sm:px-9 sm:py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-8 h-[135%] w-[66%] rounded-bl-[160px] bg-[var(--card)] opacity-90"
      />

      <div className="relative z-10 flex w-full flex-col items-center justify-around gap-6 sm:flex-row">
        <FileCutoutBadge
          label=".md"
          variant="solid-green"
          tiltDeg={-2}
          size="lg"
        />

        <div className="relative flex flex-col items-start text-left">
          <span className="font-sans text-xs font-medium text-[var(--ink)] sm:text-sm">
            You&apos;ll save around
          </span>
          <span className="mt-1 font-display text-4xl font-bold leading-[0.95] tracking-tight text-[var(--op-green)] sm:text-5xl">
            50% -
            <br />
            80%
          </span>
          <span className="mt-2 font-sans text-xs font-medium leading-snug text-[var(--muted-ink)] sm:text-sm">
            of tokens for your
            <br />
            fav LLMs
          </span>

          {/* Crisp geometric LLM emblems */}
          <div className="mt-3 flex items-center gap-3" aria-hidden="true">
            <svg viewBox="0 0 28 28" className="h-7 w-7 text-[var(--ink)]">
              <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M14 5 L21 9 L21 19 L14 23 L7 19 L7 9 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="14" cy="14" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>

            <svg viewBox="0 0 28 28" className="h-7 w-7">
              {Array.from({ length: 12 }).map((_, i) => (
                <line
                  key={i}
                  x1="14"
                  y1="14"
                  x2="14"
                  y2="3.5"
                  stroke="#d97757"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  transform={`rotate(${i * 30} 14 14)`}
                />
              ))}
            </svg>

            <svg viewBox="0 0 28 28" className="h-7 w-7">
              <path
                d="M14 2 C15.2 9.8 18.2 12.8 26 14 C18.2 15.2 15.2 18.2 14 26 C12.8 18.2 9.8 15.2 2 14 C9.8 12.8 12.8 9.8 14 2 Z"
                fill="var(--op-blue)"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatStorySpotlightShowcase() {
  return (
    <div className="dittoh-shadow-sm relative flex min-h-[268px] flex-col justify-center gap-4 overflow-hidden rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-6 sm:min-h-[290px] sm:p-8">
      <div className="max-w-[85%] self-start rounded-[16px] rounded-bl-[2px] bg-[var(--quiet-ink)] px-4 py-2.5 font-sans text-xs font-medium text-[var(--pure-white)] sm:text-[13px]">
        Hey, what to create text bubble animation such as these?
      </div>

      <div
        data-theme-preserve="true"
        className="dittoh-shadow-ochre max-w-[82%] self-end rounded-[16px] rounded-br-[2px] bg-[var(--op-ochre)] px-4 py-2.5 font-sans text-xs font-semibold text-[var(--pure-white)] sm:text-[13px]"
      >
        Do i need to learn those motion graphic stuff?
      </div>

      <div className="self-start rounded-[16px] rounded-bl-[2px] bg-[var(--quiet-ink)] px-4 py-2.5 font-sans text-xs font-bold tracking-wide text-[var(--pure-white)] sm:text-[13px]">
        NO SKILLS NEEDED!!!
      </div>
    </div>
  );
}

export function FlagshipSpotlightsSection() {
  return (
    <section aria-label="Featured local creative tools" className="bg-[var(--paper)]">
      <div className="mx-auto max-w-6xl space-y-16 px-6 py-12 sm:space-y-24 sm:py-16 md:py-20">
        {/* 1. PDF Suite (Orange) */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-6">
            <StickerRibbon channel="orange" size="md" tiltDeg={-1.5}>
              Modify and convert
              <br />
              your PDF file freely
            </StickerRibbon>
            <p className="max-w-md text-sm leading-relaxed text-[var(--muted-ink)] sm:text-[15px]">
              Drop any PDF file you have and you could merge, split, rotate, and
              also convert it to PNG, JPEG, WebP, AND MANY MORE!
            </p>
            <div>
              <Link
                href="/studio/pdf"
                className="dittoh-shadow-accent inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[2px] border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-4 py-2.5 font-sans text-xs font-semibold text-[var(--pure-white)] transition-opacity hover:opacity-90"
              >
                <span>Open tool</span>
                <IconSendPipe className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <PdfSpotlightShowcase />
          </div>
        </div>

        {/* 2. File to Markdown (Green, flipped) */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:order-2 lg:col-span-6">
            <StickerRibbon channel="green" size="md" tiltDeg={-1.3}>
              Convert 13 document
              <br />
              formats to clean Markdown
            </StickerRibbon>
            <p className="max-w-lg text-sm leading-relaxed text-[var(--muted-ink)] sm:text-[15px]">
              Drop PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, JSON, SRT, RTF, or
              EML files to keep headings and tables for saving your tokens in
              using LLMs like Claude, ChatGPT, Gemini, etc.
            </p>
            <div>
              <Link
                href="/studio/docs/to-markdown"
                className="dittoh-shadow-green inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[2px] border border-[var(--op-green-fill)] bg-[var(--op-green-fill)] px-4 py-2.5 font-sans text-xs font-semibold text-[var(--pure-white)] transition-opacity hover:opacity-90"
              >
                <span>Open tool</span>
                <IconSendPipe className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:order-1 lg:col-span-6">
            <MarkdownSpotlightShowcase />
          </div>
        </div>

        {/* 3. Chat Stories, Social Cards & Motion Charts (Ochre) */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-6">
            <StickerRibbon channel="ochre" size="md" tiltDeg={-1.4}>
              Build chat stories, social
              <br />
              cards, and motion charts
            </StickerRibbon>
            <p className="max-w-md text-sm leading-relaxed text-[var(--muted-ink)] sm:text-[15px]">
              Compose multi-turn iMessage or WhatsApp threads, review cards,
              follow cards, and CSV-backed bar or ring charts. Preview playback
              at 60fps and export PNG, SVG, or 9:16 MP4.
            </p>
            <div>
              <Link
                href="/studio/social/chat"
                className="dittoh-shadow-ochre inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[2px] border border-[var(--op-ochre-fill)] bg-[var(--op-ochre-fill)] px-4 py-2.5 font-sans text-xs font-semibold text-[var(--pure-white)] transition-opacity hover:opacity-90"
              >
                <span>Open tool</span>
                <IconSendPipe className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ChatStorySpotlightShowcase />
          </div>
        </div>
      </div>
    </section>
  );
}
