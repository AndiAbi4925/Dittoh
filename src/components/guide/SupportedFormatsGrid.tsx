import Link from "next/link";
import { OP1_CHANNELS, type Op1ChannelId } from "@/lib/design/tokens-v4";

interface FormatGroup {
  channel: Op1ChannelId;
  title: string;
  formats: string;
  summary: string;
  href: string;
  cta: string;
}

const FORMAT_GROUPS: readonly FormatGroup[] = [
  {
    channel: "orange",
    title: "Photos, Stickers & Camera RAW",
    formats: "PNG · JPG · WebP · HEIC · DNG · CR2/CR3 · ARW · RAF · NEF",
    summary:
      "Cut die-cut vinyl stickers, lift backgrounds with local U-2-Net AI, print Risograph halftones, scrub EXIF metadata, or render ASCII art.",
    href: "/studio/image/sticker",
    cta: "Open Sticker Lab",
  },
  {
    channel: "blue",
    title: "PDFs & 13-Format Markdown Docs",
    formats: "PDF · DOCX · PPTX · XLSX · EPUB · HTML · CSV · JSON · SRT · RTF · EML",
    summary:
      "Merge, split, compress, sign, watermark, lock, or convert 13 document formats into clean LLM-ready Markdown offline.",
    href: "/studio/docs/to-markdown",
    cta: "Open File to MD",
  },
  {
    channel: "green",
    title: "Data, Social Cards & Vector Design",
    formats: "CSV · JSON · HEX · SVG · PNG 4K · WebM",
    summary:
      "Build animated motion charts, iOS widgets, chat stories, CamLab mockups, WCAG colour atlases, zines, and stylized QR codes.",
    href: "/studio/design/charts",
    cta: "Open Motion Charts",
  },
  {
    channel: "ochre",
    title: "Video, Audio & Local Whisper Captions",
    formats: "MP4 · MOV · WebM · GIF · MP3 · WAV · FLAC · SRT · VTT",
    summary:
      "Transcribe speech on-device with Whisper ONNX, burn kinetic subtitles, trim clips, compress videos, normalize LUFS loudness, and render video ASCII.",
    href: "/studio/video/captions",
    cta: "Open Whisper Captions",
  },
] as const;

export function SupportedFormatsGrid() {
  return (
    <section
      id="formats"
      className="border-t border-[var(--rule)] pt-12"
      aria-labelledby="guide-formats-heading"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--highlight)]">
            Supported Media &amp; Docs
          </span>
          <h2
            id="guide-formats-heading"
            className="mt-1 font-editorial text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
          >
            What you can drop into Dittoh
          </h2>
        </div>
        <Link
          href="/tools"
          className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
        >
          Browse All Studios
        </Link>
      </div>

      <div className="grid gap-px overflow-hidden rounded-[10px] border border-[var(--rule)] bg-[var(--rule)] md:grid-cols-2">
        {FORMAT_GROUPS.map((group) => {
          const spec = OP1_CHANNELS[group.channel];
          return (
            <div
              key={group.title}
              className="flex flex-col justify-between gap-4 bg-[var(--card)] p-6"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: spec.cssVar }}
                    aria-hidden="true"
                  />
                  <span>{spec.code}</span>
                </div>
                <h3 className="font-sans text-base font-semibold text-[var(--ink)]">
                  {group.title}
                </h3>
                <p className="rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-[11px] font-medium leading-relaxed text-[var(--ink)]">
                  {group.formats}
                </p>
                <p className="text-sm leading-relaxed text-[var(--muted-ink)]">
                  {group.summary}
                </p>
              </div>
              <div>
                <Link
                  href={group.href}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-xs font-semibold text-[var(--highlight)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-[var(--highlight)]"
                >
                  <span>{group.cta} -&gt;</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
